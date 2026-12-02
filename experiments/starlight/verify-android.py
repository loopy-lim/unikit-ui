import os
import re
import subprocess
import time
import xml.etree.ElementTree as ET
from pathlib import Path

adb = str(Path(os.environ['ANDROID_HOME']) / 'platform-tools/adb')
package = 'kr.ll3.unikitstarlightlab'
labels = ('일간', '주간', '월간')


def device(*args):
    return subprocess.check_output([adb, '-s', 'emulator-5554', *args], timeout=30)


def observe(predicate):
    deadline = time.monotonic() + 30
    while time.monotonic() < deadline:
        raw = device('exec-out', 'uiautomator', 'dump', '--compressed', '/dev/tty')
        xml, end, _ = raw.partition(b'</hierarchy>')
        if not end:
            continue
        nodes = {}
        for n in ET.fromstring(xml + end).iter('node'):
            if n.get('package') == package:
                for key in ('text', 'content-desc'):
                    if n.get(key):
                        nodes[n.get(key)] = n
        if all(s in nodes for s in labels) and predicate(nodes):
            return nodes
    raise RuntimeError('Expected lab UI state not observed')


def box(node):
    return tuple(map(int, re.findall(r'-?\d+', node.get('bounds'))))


def tap(node):
    x, y, right, bottom = box(node)
    device('shell', 'input', 'tap', str((x + right) // 2), str((y + bottom) // 2))


def verify_row(nodes, order):
    boxes = [box(nodes[s]) for s in order]
    if not all(nodes[s].get('class') == 'android.widget.Button' and nodes[s].get('clickable') == 'true' for s in order):
        raise AssertionError('Missing native button semantics')
    vertical_bounds = {(y, b) for x, y, r, b in boxes}
    if len(vertical_bounds) != 1 or boxes[0][3] <= boxes[0][1]:
        raise AssertionError(boxes)
    widths = [r - x for x, y, r, b in boxes]
    gaps = [boxes[i+1][0] - boxes[i][2] for i in range(2)]
    if min(widths) <= 0 or max(widths)-min(widths) > 1 or min(gaps) <= 0 or abs(gaps[0]-gaps[1]) > 1:
        raise AssertionError(boxes)
    return widths[0]


if device('emu', 'avd', 'name').decode().splitlines()[0] != 'unikit':
    raise RuntimeError('Use only the unikit AVD on emulator-5554')
device('shell', 'am', 'force-stop', package)
device('shell', 'am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d', 'unikitstarlight:///starlight-lab', package)
initial = observe(lambda n: '선택: 일간' in n)
order = sorted(labels, key=lambda s: box(initial[s])[0])
width = verify_row(initial, order)
tap(initial['월간'])
selected = observe(lambda n: '선택: 월간' in n)
tap(selected['순서 전환'])
reversed_row = observe(lambda n: box(n[order[-1]])[0] < box(n[order[0]])[0])
verify_row(reversed_row, order[::-1])
tap(reversed_row['너비 전환'])
compact = observe(lambda n: box(n['주간'])[2]-box(n['주간'])[0] < width)
compact_width = verify_row(compact, order[::-1])
tap(compact['주간'])
observe(lambda n: '선택: 주간' in n)
print(f'Android Starlight: native button width {width}px -> {compact_width}px, reversed positions and selection OK')
