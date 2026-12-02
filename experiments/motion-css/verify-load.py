import csv
import os
import re
import subprocess
import sys
import time
from pathlib import Path

adb = str(Path(os.environ['ANDROID_HOME']) / 'platform-tools/adb')
pkg = 'kr.ll3.unikitstarlightlab'


def device(*args):
    return subprocess.check_output([adb, '-s', 'emulator-5554', *args], timeout=30)


def metric(data, pattern):
    return int(re.search(pattern, data).group(1))


def luminance():
    png = device('exec-out', 'screencap', '-p')
    return subprocess.check_output(['magick', 'png:-', '-crop', '1x1+55+156', '+repage', '-colorspace', 'gray', '-depth', '8', 'gray:-'], input=png)[0]


if device('emu', 'avd', 'name').splitlines()[0] != b'unikit':
    raise RuntimeError('Wrong AVD')
if device('shell', 'getconf', '_NPROCESSORS_ONLN').strip() != b'2':
    raise RuntimeError('Expected two guest CPUs')
with Path(sys.argv[1]).open('x', newline='') as f:
    w = csv.writer(f, lineterminator='\n')
    w.writerow('round,mode,render_to_layout_ms,frames,p95_ms,janky_frames,min_gray,max_gray'.split(','))
    for r in range(7):
        for mode in (['preset', 'css'] if r % 2 == 0 else ['css', 'preset']):
            device('shell', 'am', 'force-stop', pkg)
            launch = device('shell', 'am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d', f'unikitstarlight:///motion-load?mode={mode}', pkg)
            if b'LaunchState: COLD' not in launch or b'Status: ok' not in launch:
                raise RuntimeError(launch)
            time.sleep(1)
            pid = device('shell', 'pidof', pkg).decode().strip()
            logs = device('logcat', '-d', '--pid='+pid, '-s', 'ReactNativeJS').decode()
            ready = metric(logs, rf'MOTION_READY {mode} (\d+)')
            gfx = device('shell', f'dumpsys gfxinfo {pkg} reset >/dev/null; sleep 3; dumpsys gfxinfo {pkg}').decode()
            frames = metric(gfx, r'Total frames rendered: (\d+)')
            samples = [luminance() for _ in range(6)]
            if frames < 20 or max(samples) - min(samples) < 8 or device('shell', 'pidof', pkg).decode().strip() != pid:
                raise RuntimeError((mode, frames, samples))
            record = [r, mode, ready, frames, metric(gfx, r'95th percentile: (\d+)ms'), metric(gfx, r'Janky frames: (\d+)'), min(samples), max(samples)]
            w.writerow(record)
            f.flush()
            print(*record, flush=True)
