import argparse
import json
import re
import subprocess
import sys
import time
from pathlib import Path
from uuid import uuid4

from android_perf_device import AndroidPerfDevice, apk_info

PACKAGE = 'com.anonymous.unikitexpo'
DURATION = 1800
FROM_X, TO_X = 230, 585
GESTURE_Y, SCAN_Y = 685, 620


class BrushDevice(AndroidPerfDevice):
    def chart(self, count=None):
        for _ in range(4):
            for text, bounds in self.nodes().items():
                read = re.search(r'^차트\(월\).*\((\d+)개 항목\)$', text)
                if read and (count is None or int(read[1]) == count):
                    return int(read[1]), bounds
        raise RuntimeError(f'차트 범위를 확인하지 못했어요: {count}')

    def prepare(self, count):
        self.shell('am', 'force-stop', PACKAGE)
        launch = self.shell('am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d', 'unikitexpo://perf', PACKAGE)
        if 'Status: ok' not in launch:
            raise RuntimeError(launch)
        self.chart(12)
        if count == 2048:
            self.tap(self.expect('차트 12행')['차트 12행'])
        _, bounds = self.chart(count)
        if bounds != (48, 528, 732, 880):
            raise RuntimeError(f'검사 좌표와 차트 경계가 달라요: {bounds}')
        self.tap(self.expect('JS 멈춤 끔')['JS 멈춤 끔'])
        self.expect('JS 멈춤 켬 300/700ms')
        return bounds

    def video(self, output, start, end):
        remote = f'/sdcard/unikit-brush-{uuid4().hex}.mp4'
        try:
            with subprocess.Popen([*self.command, 'shell', 'screenrecord', '--time-limit', '5', remote],
                                  stdout=subprocess.PIPE, stderr=subprocess.PIPE) as recording:
                time.sleep(1.1)
                self.shell('input', 'swipe', start, GESTURE_Y, end, GESTURE_Y, DURATION)
                _, err = recording.communicate(timeout=15)
                if recording.returncode:
                    raise RuntimeError(f'녹화 실패: {err.decode()}')
            self.adb('pull', remote, output)
        finally:
            self.shell('rm', '-f', remote)

    def sample(self, output, count, reverse):
        self.prepare(count)
        start, end = (TO_X, FROM_X) if reverse else (FROM_X, TO_X)
        self.video(output, start, end)
        selected, _ = self.chart()
        expected = int((TO_X - 144) * count / 572) - int((FROM_X - 144) * count / 572) + 1
        self.shell('input', 'tap', 654, 574)
        self.chart(count)
        analysis = subprocess.run([sys.executable, str(Path(__file__).with_name('chart-brush-video.py')), output,
                                   '--from-x', str(start), '--to-x', str(end + (5 if reverse else -5)),
                                   '--sample-y', str(SCAN_Y), '--duration-ms', str(DURATION)],
                                  capture_output=True, text=True, timeout=30)
        pixels = json.loads(analysis.stdout) if analysis.stdout else dict(passed=False, error=analysis.stderr.strip().splitlines()[-1])
        return dict(rows=count, direction='left' if reverse else 'right', row_count=selected,
                    expected_rows=expected, pixels=pixels, reset=True)


def main():
    parser = argparse.ArgumentParser(description='JS 스레드 부하 중 Android 차트 브러시 A/B')
    parser.add_argument('apk', nargs=2, type=Path, help='기준·후보 릴리스 APK')
    parser.add_argument('output', type=Path, help='녹화 파일 보관 디렉터리')
    parser.add_argument('--serial', required=True)
    parser.add_argument('--avd', required=True)
    parser.add_argument('--adb', default='adb')
    parser.add_argument('--aapt', default='aapt')
    parser.add_argument('--rounds', type=int, default=5)
    args = parser.parse_args()
    if args.rounds < 1:
        parser.error('양수인 반복 횟수가 필요해요.')
    builds = dict(zip(('A', 'B'), ((apk, *apk_info(args.aapt, apk, PACKAGE)) for apk in args.apk)))
    if builds['A'][2] == builds['B'][2]:
        parser.error('기준·후보 JS 번들이 같아요.')
    device = BrushDevice(args.adb, args.serial, args.avd, PACKAGE)
    args.output.mkdir(parents=True, exist_ok=True)
    failed = False
    for index in range(args.rounds):
        for side in (('A', 'B') if index % 2 == 0 else ('B', 'A')):
            apk, apk_sha, bundle_sha = builds[side]
            device.adb('install', '-r', apk)
            for count in (12, 2048):
                output = args.output / f'{index + 1}-{side}-{count}.mp4'
                result = device.sample(output, count, reverse=bool(index % 2) != (count == 2048))
                failed |= side == 'B' and (not result['pixels']['passed'] or result['row_count'] != result['expected_rows'])
                print(json.dumps(dict(round=index + 1, side=side, apk_sha256=apk_sha,
                                      bundle_sha256=bundle_sha, **result)), flush=True)
    return int(failed)


if __name__ == '__main__':
    raise SystemExit(main())
