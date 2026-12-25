import argparse
import csv
import os
import re
import subprocess
import time
import xml.etree.ElementTree as ET
from pathlib import Path

PKG = 'kr.ll3.unikitstarlightlab'
ADB = [str(Path(os.environ['ANDROID_HOME']) / 'platform-tools/adb'), '-s', 'emulator-5554']


def ad(*args):
    return subprocess.check_output([*ADB, *args], text=True, timeout=45)


def screen():
    raw = ad('exec-out', 'uiautomator', 'dump', '--compressed', '/dev/tty')
    xml, end, _ = raw.partition('</hierarchy>')
    if not end:
        raise ValueError('Missing Android UI tree')
    return [n.attrib for n in ET.fromstring(xml + end).iter('node') if n.get('package') == PKG]


def buttons(tree):
    items = []
    for node in tree:
        title = node.get('content-desc') or node['text']
        if node['class'] == 'android.widget.Button' and node['clickable'] == 'true' and re.fullmatch(r'\d+ 주간', title):
            x, y, r, b = map(int, re.findall(r'-?\d+', node['bounds']))
            if x < r and y < b:
                items.append((int(title.split()[0]), (x+r)//2, (y+b)//2))
    return sorted(items)


def read_metric(text, regex):
    match = re.search(regex, text, re.M)
    if not match:
        raise ValueError(f'Missing metric: {regex}')
    return match.group(1)


def measure(round_id, engine, mode, output):
    key = f'{round_id}-{engine}-{mode}'
    ad('shell', 'am', 'force-stop', PKG)
    launch = ad('shell', f"am start -W -a android.intent.action.VIEW -d 'unikitstarlight:///starlight-load?engine={engine}&list={mode}' {PKG}")
    if 'LaunchState: COLD' not in launch or 'Status: ok' not in launch:
        raise RuntimeError(launch)
    pid = ad('shell', 'pidof', PKG).strip()
    first = screen()
    if not any(n['text'] == f'실험: {engine} {mode}' for n in first):
        raise ValueError(f'{key}: unexpected screen')
    initial = buttons(first)
    if not initial or initial[0][0] != 1 or len(initial) < 4:
        raise ValueError(f'{key}: missing first visible rows: {initial}')
    logs = ad('logcat', '--pid='+pid, '-d', '-v', 'epoch', '-s', 'ReactNativeJS')
    needle = rf'SEGMENT_LAYOUT {engine} {mode} (\d+)'
    size_ms = int(read_metric(logs, needle))
    marked = float(read_metric(logs, rf'^\s*([\d.]+)\s+\d+\s+\d+ I ReactNativeJS: {needle}'))
    events = ad('logcat', '-d', '-b', 'events', '-v', 'epoch', '-s', 'am_proc_start')
    start = float(re.findall(r'^\s*([\d.]+).*am_proc_start: \[0,'+pid+r',\d+,'+re.escape(PKG)+',', events, re.M)[-1])
    ad('shell', 'dumpsys', 'gfxinfo', PKG, 'reset')
    ad('shell', 'input swipe 390 1320 390 430 420; sleep 0.25; input swipe 390 1320 390 430 420; sleep 0.9')
    gfx = ad('shell', 'dumpsys', 'gfxinfo', PKG)
    (output / (key + '-gfx.txt')).write_text(gfx)
    frames = int(read_metric(gfx, r'Total frames rendered: (\d+)'))
    after = buttons(screen())
    if frames < 15 or len(after) < 4 or after[0][0] <= 1:
        raise ValueError(f'{key}: scroll not proved: {frames}, {after}')
    row, x, y = after[len(after)//2]
    ad('shell', 'input', 'tap', str(x), str(y))
    if not any(n['text'] == f'선택: {row} 주간' for n in screen()):
        raise ValueError(f'{key}: selection failed')
    if ad('shell', 'pidof', PKG).strip() != pid:
        raise RuntimeError(f'{key}: process restarted')
    return [round_id, engine, mode, size_ms, round((marked-start)*1000), int(read_metric(launch, r'TotalTime: (\d+)')), frames,
            int(read_metric(gfx, r'Janky frames: (\d+)')), int(read_metric(gfx, r'95th percentile: (\d+)ms')), after[0][0], row]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('output', type=Path, help='New directory for raw results')
    args = parser.parse_args()
    if ad('emu', 'avd', 'name').splitlines()[0] != 'unikit':
        raise RuntimeError('Wrong AVD')
    cores = ad('shell', 'getconf', '_NPROCESSORS_ONLN').strip()
    mem = ad('shell', 'grep', 'MemTotal:', '/proc/meminfo').strip()
    period = int(ad('shell', 'dumpsys', 'SurfaceFlinger', '--latency').splitlines()[0])
    if cores != '2' or int(re.search(r'\d+', mem)[0]) > 2621440 or abs(period - 16666667) > 10000:
        raise RuntimeError(f'Expected <=2.5 GiB, 2 vCPUs and 60 Hz: {cores}, {mem}, {period}')
    cgroup = subprocess.check_output(['systemctl', '--user', 'show', 'unikit-limited.service', '-p', 'ControlGroup', '--value'], text=True).strip()
    group = Path('/sys/fs/cgroup') / cgroup.lstrip('/')
    quota = (group/'cpu.max').read_text().strip()
    pids = (group/'cgroup.procs').read_text().split()
    if not any('qemu-system' in (Path('/proc')/pid/'comm').read_text() and b'unikit\x00-port\x005554\x00' in (Path('/proc')/pid/'cmdline').read_bytes() for pid in pids):
        raise RuntimeError('Dedicated emulator not in CPU-limited service')
    if quota != '150000 100000':
        raise RuntimeError(f'Expected 1.5 host CPUs: {quota}')
    size = ad('shell', 'wm', 'size').strip().splitlines()[-1]
    density = ad('shell', 'wm', 'density').strip().splitlines()[-1]
    sdk = ad('shell', 'getprop', 'ro.build.version.sdk').strip()
    if not size.endswith(': 780x1688') or not density.endswith(': 320') or sdk != '35':
        raise RuntimeError(f'Unexpected Android configuration: {size}, {density}, {sdk}')
    apk = ad('shell', 'pm', 'path', PKG).strip().removeprefix('package:')
    checksum = ad('shell', 'sha256sum', apk).split()[0]
    args.output.mkdir(parents=True, exist_ok=False)
    (args.output/'profile.txt').write_text(f'vCPUs={cores}\n{mem}\nvsync_ns={period}\ncpu.max={quota}\n{size}\n{density}\nSDK={sdk}\napk_sha256={checksum}\n')
    (args.output/'cpu-before.txt').write_text((group/'cpu.stat').read_text())
    with (args.output/'runs.csv').open('x', newline='') as f:
        writer = csv.writer(f, lineterminator='\n')
        writer.writerow('round,engine,list,render_to_target_layout_ms,process_to_target_layout_ms,activity_launch_ms,scroll_frames,janky_frames,scroll_p95_ms,first_visible_after,selected_after'.split(','))
        for r in range(7):
            modes = ['windowed', 'eager'] if r % 2 == 0 else ['eager', 'windowed']
            for mode in modes:
                sides = ['yoga', 'starlight'] if r % 2 == 0 else ['starlight', 'yoga']
                for engine in sides:
                    result = measure(r, engine, mode, args.output)
                    writer.writerow(result)
                    f.flush()
                    print(*result, flush=True)
    (args.output/'cpu-after.txt').write_text((group/'cpu.stat').read_text())


if __name__ == '__main__':
    main()
