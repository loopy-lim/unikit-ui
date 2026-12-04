"""Measure a brush edge in an Android screenrecord, not application or display FPS."""
import argparse
import json
import subprocess


def analyze(times, rows, duration, max_gap):
    baseline = rows[0]
    width = len(baseline)
    if width < 40 or max(baseline) - min(baseline) > 12:
        raise ValueError('첫 프레임에서 막대 위의 단색 배경 한 줄(최소 40px)을 골라 주세요.')
    progress = []
    previous = 0
    cleared = False
    for stamp, row in zip(times, rows, strict=True):
        edge = 2
        while edge < width and abs(row[edge] - baseline[edge]) >= 16:
            edge += 1
        if edge >= 4 and edge > previous:
            progress.append((stamp, edge))
            previous = edge
        if previous >= .9 * width and edge == 2:
            cleared = True
            break
    if len(progress) < 5 or progress[0][1] > .12 * width or previous < .90 * width or not cleared:
        raise ValueError('터치 시작·이동·해제 뒤 선택 영역 소거를 모두 관측하지 못했어요.')
    gaps = [b[0] - a[0] for a, b in zip(progress, progress[1:])]
    span = (progress[-1][0] - progress[0][0]) * 1000
    worst = max(gaps) * 1000
    return dict(moving_samples=len(progress), moving_span_ms=round(span, 1), longest_edge_gap_ms=round(worst, 1),
                passed=.75 * duration <= span <= 1.25 * duration and worst < max_gap)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('video')
    parser.add_argument('--from-x', required=True, type=int)
    parser.add_argument('--to-x', required=True, type=int)
    parser.add_argument('--sample-y', required=True, type=int)
    parser.add_argument('--duration-ms', required=True, type=float)
    parser.add_argument('--max-gap-ms', type=float, default=250)
    args = parser.parse_args()
    width = abs(args.to_x - args.from_x) + 1
    times = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_frames',
        '-show_entries', 'frame=best_effort_timestamp_time', '-of', 'json', args.video]))['frames']
    crop = f'format=gray,crop={width}:1:{min(args.from_x, args.to_x)}:{args.sample_y}'
    buf = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', args.video, '-map', '0:v:0', '-vf', crop,
        '-fps_mode', 'passthrough', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'])
    if len(buf) != width * len(times) or not times:
        parser.error('영상 타임스탬프와 샘플 수가 일치하지 않아요.')
    rows = [buf[i:i + width] for i in range(0, len(buf), width)]
    if args.from_x > args.to_x:
        rows = [row[::-1] for row in rows]
    result = analyze([float(f['best_effort_timestamp_time']) for f in times], rows, args.duration_ms, args.max_gap_ms)
    print(json.dumps(result))
    return 0 if result['passed'] else 1


if __name__ == '__main__':
    raise SystemExit(main())
