import argparse
import hashlib
import json
import re
import struct
import subprocess
import tempfile
import time
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZipFile

parser = argparse.ArgumentParser(description='320×640 Android 에뮬레이터의 release perf 차트 A/B')
parser.add_argument('apk', nargs=2, type=Path, help='차례대로 기준·후보 release APK')
parser.add_argument('--serial', required=True)
parser.add_argument('--adb', default='adb')
parser.add_argument('--aapt', default='aapt')
parser.add_argument('--rounds', type=int, default=5)
args = parser.parse_args()
if args.rounds < 1 or not re.fullmatch(r'emulator-\d+', args.serial) or not all(p.is_file() for p in args.apk):
    parser.error('에뮬레이터 일련번호와 존재하는 APK 두 개가 필요해요.')
package = 'com.anonymous.unikitexpo'


def adb(*cmd):
    return subprocess.check_output([args.adb, '-s', args.serial, *map(str, cmd)], timeout=45)


def shell(*cmd):
    return adb('shell', *cmd).decode().strip()


def ui_tree():
    return ET.fromstring(adb('exec-out', 'uiautomator', 'dump', '/dev/tty').split(b'</hierarchy>')[0] + b'</hierarchy>')


def button_center():
    for node in ui_tree().iter('node'):
        if node.get('resource-id') == 'perf-chart-size':
            x, y, right, bottom = map(int, re.findall(r'\d+', node.get('bounds')))
            return (x + right) // 2, (y + bottom) // 2
    raise ValueError('행 수 전환 버튼이 없어요.')


def chart_rows():
    tree = ui_tree()
    for node in tree.iter('node'):
        label = node.get('content-desc', '')
        if label.startswith('차트(월)'):
            return int(re.search(r'\((\d+)개 항목\)', label)[1])
    raise ValueError('perf 차트가 화면에 없어요.')


def require_rows(expected):
    actual = chart_rows()
    if actual != expected:
        raise ValueError(f'예상 {expected}행, 실제 {actual}행')


def dense_pixels():
    buf = adb('exec-out', 'screencap')
    w, h, fmt = struct.unpack_from('<III', buf)
    if (w, h, fmt) != (320, 640, 1):
        raise ValueError(f'측정 화면 규격 불일치: {w}, {h}, {fmt}')
    offset = len(buf) - w * h * 4
    def pixel(x, y):
        start = offset + (y * w + x) * 4
        return buf[start:start + 3]
    backdrop = all(min(pixel(x, y)) >= 245 for x, y in [(65, 350), (160, 250), (292, 350)])
    ink = sum(all(abs(c - target) <= 10 for c, target in zip(pixel(x, 350), (24, 24, 27))) for x in range(72, 288))
    return backdrop and ink >= 208


def wait_dense(expected):
    until = time.monotonic() + 5
    while time.monotonic() < until:
        if dense_pixels() == expected:
            return
    raise ValueError('예상한 막대 픽셀을 찾지 못했어요.')


def gfx():
    text = shell('dumpsys', 'gfxinfo', package)
    total = int(re.search(r'Total frames rendered: (\d+)', text)[1])
    if not total:
        raise ValueError('프레임이 기록되지 않았어요.')
    return [int(re.search(r'Janky frames: (\d+)', text)[1]), total]


def measure():
    shell('am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d', 'unikitexpo://perf', package)
    require_rows(12)
    tap = button_center()
    wait_dense(False)
    for state in (True, False):
        shell('input', 'tap', *tap)
        wait_dense(state)
    shell('dumpsys', 'gfxinfo', package, 'reset')
    start = time.monotonic()
    shell('input', 'tap', *tap)
    wait_dense(True)
    mount = round((time.monotonic() - start) * 1000, 1)
    require_rows(2048)
    mount_frames = gfx()
    views = int(re.search(r'\bViews:\s+(\d+)', shell('dumpsys', 'meminfo', package))[1])
    shell('dumpsys', 'gfxinfo', package, 'reset')
    shell('input', 'swipe', 111, 292, 218, 301, 480)
    selected = chart_rows()
    expected = 107 * 2048 / 216
    if abs(selected - expected) > 2 * 4 * 2048 / 216:
        raise ValueError(f'브러시 범위 오류: {selected}행')
    brush_frames = gfx()
    shell('input', 'tap', 254, 240)
    require_rows(2048)
    return dict(tap_to_dense_sample_ms=mount, mount_janky_total=mount_frames,
                brush_janky_total=brush_frames, brush_rows=selected, views=views)


hashes = {}
bundles = {}
for apk in args.apk:
    manifest = subprocess.check_output([args.aapt, 'dump', 'badging', apk]).decode()
    if not re.search(rf"^package: name='{re.escape(package)}'", manifest, re.M) or 'application-debuggable' in manifest:
        raise SystemExit(f'측정 대상 릴리스 APK가 아니에요: {apk}')
    with apk.open('rb') as f:
        hashes[apk] = hashlib.file_digest(f, 'sha256').hexdigest()
    with ZipFile(apk) as contents, contents.open('assets/index.android.bundle') as f:
        bundles[apk] = hashlib.file_digest(f, 'sha256').hexdigest()
if len(set(bundles.values())) != 2:
    raise SystemExit('동일한 JS 번들을 A/B로 측정하지 않아요.')

paths = shell('pm', 'path', package).splitlines()
if len(paths) != 1 or not paths[0].startswith('package:'):
    raise SystemExit('기존 단일 APK를 백업할 수 없어 설치하지 않아요.')
with tempfile.TemporaryDirectory() as tmp:
    original = Path(tmp) / 'original.apk'
    adb('pull', paths[0].removeprefix('package:'), original)
    try:
        for i in range(args.rounds):
            for side, apk in zip(('A', 'B'), args.apk):
                adb('install', '-r', apk)
                shell('am', 'force-stop', package)
                print(json.dumps(dict(round=i + 1, side=side, apk_sha256=hashes[apk], bundle_sha256=bundles[apk], **measure())), flush=True)
    finally:
        adb('install', '-r', original)
