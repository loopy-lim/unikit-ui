"""Compare both long-list routes in one already-installed, standalone release APK."""

import argparse
import json
import os
import re
import shlex
import subprocess
import sys
import time
from uuid import uuid4
from xml.etree.ElementTree import ParseError
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'scripts/perf'))
from android_perf_device import AndroidPerfDevice, apk_info, required_match

PACKAGE = 'com.anonymous.unikitexpo'
ENGINES = {'flat': 'FlatList', 'legend': 'Legend List'}
FIRST, SEARCH, JUMP, TOP = 'WO-00001', 'Search orders', 'Jump to middle', 'Back to top'


def order_ids(nodes):
    return sorted(label for label in nodes if re.fullmatch(r'WO-\d{5}', label))


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


class LongList(AndroidPerfDevice):
    buffer = 'default'

    def screen(self, *required, absent=()):
        deadline = time.monotonic() + 10
        while True:
            nodes = self.nodes()
            if all(label in nodes for label in required) and not any(label in nodes for label in absent):
                return nodes
            if time.monotonic() >= deadline:
                raise RuntimeError(f'expected {required}, absent {absent}; got {list(nodes)[:60]}')
            time.sleep(.2)

    def launch(self, engine, size):
        self.shell('am', 'force-stop', PACKAGE)
        suffix = '&buffer=compact' if self.buffer == 'compact' else ''
        url = shlex.quote(f'unikitexpo://long-list?engine={engine}&size={size}{suffix}')
        result = self.shell('am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d', url,
                            '-n', PACKAGE + '/.MainActivity')
        require('Status: ok' in result and 'LaunchState: COLD' in result, result)
        heading = f'{ENGINES[engine]} · {size}'
        if self.buffer == 'compact':
            heading += ' · drawDistance 350' if engine == 'legend' else ' · windowSize 2'
        nodes = self.screen(heading, f'Orders: {size}', SEARCH, JUMP, TOP, FIRST, 'Save ' + FIRST)
        return int(required_match(r'^TotalTime:\s+(\d+)', result)), nodes

    def sample(self, engine, size, out):
        out['stage'] = 'cold-launch/route'
        out['activity_cold_ms'], initial = self.launch(engine, size)
        out['start_ids'] = order_ids(initial)
        pid = self.shell('pidof', '-s', PACKAGE)
        require(pid.isdigit(), f'no main process: {pid}')
        x, y1, y2 = self.width // 2, int(self.height * .76), int(self.height * .36)
        require(initial[FIRST][1] < y1 < self.height * .9,
                f'swipe origin outside row band: {y1}')
        swipe = f'input swipe {x} {y1} {x} {y2} 180'
        out.update(stage='scroll/gfxinfo', swipe=swipe, count=3)
        time.sleep(1)
        self.shell('dumpsys', 'gfxinfo', PACKAGE, 'reset')
        self.shell(' && '.join([swipe] * 3))
        time.sleep(3)
        gfx = self.shell('dumpsys', 'gfxinfo', PACKAGE)
        out['frames'] = int(required_match(r'^Total frames rendered:\s+(\d+)', gfx))
        out['deadline_missed'] = int(required_match(r'^Number Frame deadline missed:\s+(\d+)', gfx))
        out['frame_p95_ms'] = int(required_match(r'^95th percentile:\s+(\d+)ms', gfx))
        out['stage'] = 'settled-process/scroll-result'
        mem = self.shell('dumpsys', 'meminfo', pid)
        out['total_pss_kb'] = int(required_match(r'\bTOTAL PSS:\s*(\d+)', mem))
        out['views'] = int(required_match(r'\bViews:\s+(\d+)', mem))
        nodes = self.screen(f'Orders: {size}', absent=(FIRST,))
        out['end_ids'] = order_ids(nodes)
        require(out['frames'] > 0 and out['end_ids'] and out['end_ids'][0] > FIRST, 'no frames or no scroll progress')
        require(self.shell('pidof', '-s', PACKAGE) == pid, 'main process restarted')

    def capture(self, engine, size, out, directory):
        out['stage'] = 'cold-launch/route'
        _, nodes = self.launch(engine, size)
        out['stage'] = 'fast-fling/recording'
        top = max(nodes[TOP][3], nodes[JUMP][3]) // 4 + 8
        left = self.width // 16
        width = self.width // 4
        height = self.height // 4 - top - 14
        require(height > 40, 'list viewport too small to analyze')
        remote = f'/sdcard/unikit-long-list-{uuid4().hex}.mp4'
        output = directory / f'{size}-{engine}-{self.buffer}.mp4'
        swipe = f'input swipe {self.width // 2} {int(self.height * .76)} {self.width // 2} {int(self.height * .36)} 90'
        try:
            with subprocess.Popen([*self.command, 'shell', 'screenrecord', '--time-limit', '7', remote],
                                  stdout=subprocess.PIPE, stderr=subprocess.PIPE) as recording:
                time.sleep(1)
                self.shell(' && '.join([swipe] * 5))
                _, err = recording.communicate(timeout=18)
                require(recording.returncode == 0, f'screenrecord failed: {err.decode()}')
            self.adb('pull', remote, output)
        finally:
            self.shell('rm', '-f', remote)
        out['end_ids'] = order_ids(self.screen(f'Orders: {size}', absent=(FIRST,)))
        require(out['end_ids'] and int(out['end_ids'][0][3:]) > 6, 'fling did not reach new rows')
        out['stage'] = 'fast-fling/decoded-pixels'
        crop = f'scale={width}:{self.height // 4},format=gray,crop={width}:{height}:0:{top}'
        raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', output, '-vf', crop,
                                       '-fps_mode', 'passthrough', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], timeout=35)
        frame_size = width * height
        require(raw and len(raw) % frame_size == 0, 'incomplete video pixel extraction')
        lookups = [bytes(int(abs(value - reference) > 32) for value in range(256)) for reference in range(256)]
        ink = []
        moving = 0
        previous = None
        for start in range(0, len(raw), frame_size):
            frame = raw[start:start + frame_size]
            gutter = sorted(frame[2::width])[height // 2]
            lookup = lookups[gutter]
            mask = b''.join(frame[y + left:y + width - left].translate(lookup) for y in range(0, frame_size, width))
            ink.append(sum(mask))
            if previous is not None and sum(a != b for a, b in zip(previous, mask)) > 100:
                moving += 1
            previous = mask
        require(len(ink) >= 20, 'recording captured too few frames')
        out.update(video=output.name, decoded_frames=len(ink), moving_transitions=moving,
                   nearly_blank_frames=sum(count < 24 for count in ink), min_ink_pixels=min(ink), swipe=swipe, count=5)
        require(moving >= 5, 'recording did not show sufficient list motion')
        require(out['nearly_blank_frames'] == 0, 'recording captured a nearly blank list viewport')

    def stress(self, engine, size, out):
        out['stage'] = 'cold-launch/route'
        _, nodes = self.launch(engine, size)
        middle, last = f'WO-{size // 2 + 1:05}', f'WO-{size:05}'
        out['stage'] = 'save-first'
        self.tap(nodes['Save ' + FIRST])
        nodes = self.screen('Remove ' + FIRST, JUMP, absent=('Save ' + FIRST,))
        out['stage'] = 'jump-middle/no-state-leak'
        self.tap(nodes[JUMP])
        nodes = self.screen(middle, 'Save ' + middle, TOP, absent=(FIRST,))
        out['middle_ids'] = order_ids(nodes)
        require(not any(label.startswith('Remove WO-') for label in nodes), 'saved state leaked into middle rows')
        out['stage'] = 'back-to-top/preserve-state'
        self.tap(nodes[TOP])
        nodes = self.screen(FIRST, 'Remove ' + FIRST, SEARCH, absent=(middle, 'Save ' + FIRST))
        out['stage'] = 'exact-search'
        self.tap(nodes[SEARCH])
        self.shell('input', 'text', last)
        self.screen('Orders: 1', last, 'Save ' + last, absent=(FIRST,))
        if re.search(r'\bmInputShown=true\b', self.shell('dumpsys', 'input_method')):
            self.shell('input', 'keyevent', 4)
        nodes = self.screen('Orders: 1', 'Save ' + last, last, absent=(FIRST,))
        out['search_ids'] = order_ids(nodes)
        require(out['search_ids'] == [last], 'more than the exact match is visible')


def trials(sizes, rounds, mode):
    if mode == 'capture':
        for size in sizes:
            for engine in ENGINES:
                yield 'capture', 1, engine, size
        return
    if mode != 'stress':
        for index in range(rounds + 1):
            for size in sizes:
                for engine in (tuple(ENGINES) if index % 2 else tuple(reversed(ENGINES))):
                    yield 'warmup' if index == 0 else 'sample', index, engine, size
    if mode != 'sample':
        for size in sizes:
            for engine in ENGINES:
                yield 'stress', 1, engine, size


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('apk', type=Path, help='local APK, matched against installed base.apk; never installed by this script')
    p.add_argument('--serial', required=True)
    p.add_argument('--avd', required=True)
    p.add_argument('--aapt', default='aapt')
    p.add_argument('--adb', default='adb')
    p.add_argument('--buffer', choices=('default', 'compact'), default='default')
    p.add_argument('--rounds', default=6, type=int, help='measured pairs per size, in addition to one warmup pair')
    p.add_argument('--sizes', nargs='+', choices=(10000, 50000), default=[10000, 50000], type=int)
    p.add_argument('--mode', choices=('all', 'sample', 'stress', 'capture'), default='all')
    p.add_argument('--record-dir', type=Path, help='output directory for --mode capture (requires ffmpeg)')
    a = p.parse_args()
    if a.rounds < 1 or len(set(a.sizes)) != len(a.sizes):
        p.error('positive rounds and distinct sizes required')
    if a.mode == 'capture':
        if a.record_dir is None:
            p.error('--mode capture requires --record-dir')
        a.record_dir.mkdir(parents=True, exist_ok=True)
    apk_sha, bundle_sha = apk_info(a.aapt, a.apk, PACKAGE)
    d = LongList(a.adb, a.serial, a.avd, PACKAGE)
    d.buffer = a.buffer
    base = required_match(r'^package:(/[^\n]+/base\.apk)$', d.shell('pm', 'path', PACKAGE))
    require(d.shell('sha256sum', shlex.quote(base)).split()[0] == apk_sha, 'installed APK differs from local release')
    meta = dict(apk_sha256=apk_sha, bundle_sha256=bundle_sha, serial=a.serial, avd=a.avd,
                buffer=a.buffer, resolution=[d.width, d.height], sdk=d.shell('getprop', 'ro.build.version.sdk'),
                host_load=os.getloadavg(), host_cpus=os.cpu_count())
    failures = 0
    for phase, index, engine, size in trials(a.sizes, a.rounds, a.mode):
        out = dict(**meta, phase=phase, round=index, engine=engine, size=size)
        print(f'{phase} {index} {engine} {size}', file=sys.stderr, flush=True)
        try:
            if phase == 'capture':
                d.capture(engine, size, out, a.record_dir)
            else:
                (d.stress if phase == 'stress' else d.sample)(engine, size, out)
            out.update(status='ok', stage='done')
        except (RuntimeError, subprocess.SubprocessError, OSError, ValueError, ParseError) as exc:
            failures += 1
            out.update(status='error', error=str(exc))
        print(json.dumps(out, ensure_ascii=False), flush=True)
    print(f'Failures: {failures}', file=sys.stderr)
    return int(failures > 0)


if __name__ == '__main__':
    sys.exit(main())
