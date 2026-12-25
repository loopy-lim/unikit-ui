import argparse
import json
import time
from pathlib import Path

from android_perf_device import AndroidPerfDevice, apk_info, required_match

PACKAGE = 'com.anonymous.unikitexpo'
FIRST = 'Button 버튼 데모 열기'
CARD = 'Card 카드 데모 열기'
SEARCH = '컴포넌트 검색'
EMPTY = '검색 결과가 없어요'
FOOTER = 'UniKit UI v0.3 — Expo와 Next.js에서 같은 화면을 보고 있어요.'


class CatalogDevice(AndroidPerfDevice):
    def launch(self):
        launch = self.launch_cold()
        self.expect(SEARCH, FIRST, CARD)
        return launch

    def scroll(self, forward, count, duration):
        start, end = int(self.height * .76), int(self.height * .36)
        if not forward:
            start, end = end, start
        x = self.width // 2
        swipe = f'input swipe {x} {start} {x} {end} {duration}'
        self.shell(' && '.join([swipe] * count))

    def visible_entries_after_scroll(self):
        nodes = self.expect(absent=(FIRST,))
        entries = [label for label in nodes if label.endswith(' 데모 열기')]
        if not entries and not any(label.startswith('실험 — Vercel UI SDK') for label in nodes):
            raise RuntimeError('스크롤 후 카탈로그 행이나 실험 목록이 화면에 없어요.')
        return entries

    def sample(self):
        launch = self.launch()
        views = int(required_match(r'\bViews:\s+(\d+)', self.shell('dumpsys', 'meminfo', PACKAGE)))
        self.shell('dumpsys', 'gfxinfo', PACKAGE, 'reset')
        self.scroll(True, 3, 360)
        time.sleep(.35)
        gfx = self.shell('dumpsys', 'gfxinfo', PACKAGE)
        total = int(required_match(r'^Total frames rendered:\s+(\d+)', gfx))
        missed = int(required_match(r'^Number Frame deadline missed:\s+(\d+)', gfx))
        p95 = int(required_match(r'^95th percentile:\s+(\d+)ms', gfx))
        entries = self.visible_entries_after_scroll()
        if total <= 0 or not entries:
            raise RuntimeError('스크롤 프레임 또는 이동한 카탈로그 행이 없어요.')
        self.scroll(False, 5, 180)
        self.expect(SEARCH, FIRST, CARD)
        return dict(activity_cold_ms=launch, process_view_objects=views,
                    scroll_frames=total, scroll_deadlines_missed=missed,
                    scroll_frame_p95_ms=p95, scroll_visible_entries=entries)

    def search(self, query):
        self.tap(self.expect(SEARCH)[SEARCH])
        self.shell('input', 'text', query)
        self.shell('input', 'keyevent', 4)

    def reach_edge(self, forward, target):
        for _ in range(4):
            self.scroll(forward, 6, 110)
            if target in self.nodes():
                return
        self.expect(target)

    def stress(self, cycles):
        self.launch()
        for _ in range(cycles):
            self.reach_edge(True, FOOTER)
            self.expect(FOOTER, absent=(FIRST,))
            self.reach_edge(False, FIRST)
            self.expect(SEARCH, FIRST, CARD, absent=(FOOTER,))
            self.search('zzzzqnomatch')
            self.tap(self.expect(EMPTY, '검색 지우기', absent=(FIRST,))['검색 지우기'])
            self.expect(FIRST, CARD, absent=(EMPTY,))
            self.search('button')
            self.tap(self.expect(FIRST, absent=(CARD, EMPTY))[FIRST])
            self.expect('Button', absent=(SEARCH,))
            self.shell('input', 'keyevent', 4)
            self.expect(SEARCH, FIRST, absent=(CARD,))
            self.tap(self.expect(SEARCH)[SEARCH])
            self.shell('input', 'keyevent', 123, *([67] * len('button')))
            self.shell('input', 'keyevent', 4)
            self.expect(SEARCH, FIRST, CARD)


def main():
    parser = argparse.ArgumentParser(description='전용 Android 에뮬레이터의 실제 Expo 카탈로그 릴리스 비교')
    parser.add_argument('apk', nargs='+', type=Path, help='다른 번들의 기준·후보 릴리스 APK 2~4개')
    parser.add_argument('--serial', required=True)
    parser.add_argument('--avd', required=True)
    parser.add_argument('--adb', default='adb')
    parser.add_argument('--aapt', default='aapt')
    parser.add_argument('--rounds', type=int, default=5)
    parser.add_argument('--stress-cycles', type=int, default=3)
    parser.add_argument('--stress-only', action='store_true', help='프레임 측정을 건너뛰고 실제 조작만 검증해요.')
    args = parser.parse_args()
    if args.rounds < 1 or args.stress_cycles < 1:
        parser.error('양수인 반복 횟수가 필요해요.')
    if not 2 <= len(args.apk) <= 4:
        parser.error('APK를 2~4개 지정하세요.')
    builds = dict(zip('ABCD', ((apk, *apk_info(args.aapt, apk, PACKAGE)) for apk in args.apk)))
    if len({bundle_sha for _, _, bundle_sha in builds.values()}) != len(builds):
        parser.error('기준·후보에 동일한 JS 번들이 있어요.')
    device = CatalogDevice(args.adb, args.serial, args.avd, PACKAGE)
    sides = tuple(builds)
    for index in range(0 if args.stress_only else args.rounds + 1):
        offset = max(0, index - 1) % len(sides)
        for side in (*sides[offset:], *sides[:offset]):
            apk, apk_sha, bundle_sha = builds[side]
            device.adb('install', '-r', apk)
            print(json.dumps(dict(round=index, side=side, variant=apk.stem, apk_sha256=apk_sha,
                                  bundle_sha256=bundle_sha, **device.sample())), flush=True)
    for side, (apk, apk_sha, bundle_sha) in builds.items():
        device.adb('install', '-r', apk)
        device.stress(args.stress_cycles)
        print(json.dumps(dict(side=side, variant=apk.stem, apk_sha256=apk_sha,
                              bundle_sha256=bundle_sha, stress_cycles=args.stress_cycles,
                              end_to_end=True, status='ok')), flush=True)


if __name__ == '__main__':
    main()
