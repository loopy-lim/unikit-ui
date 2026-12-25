import hashlib
import re
import subprocess
import xml.etree.ElementTree as ET
from zipfile import ZipFile


def required_match(pattern, text):
    match = re.search(pattern, text, re.MULTILINE)
    if not match:
        raise RuntimeError(f'찾지 못함: {pattern}\n{text[:500]}')
    return match[1]


def apk_info(aapt, apk, package):
    manifest = subprocess.check_output([aapt, 'dump', 'badging', apk], text=True)
    if not re.search(rf"^package: name='{re.escape(package)}'", manifest, re.MULTILINE) or 'application-debuggable' in manifest:
        raise ValueError(f'{package} 릴리스 APK가 아니에요: {apk}')
    with apk.open('rb') as file:
        apk_sha = hashlib.file_digest(file, 'sha256').hexdigest()
    with ZipFile(apk) as contents, contents.open('assets/index.android.bundle') as bundle:
        return apk_sha, hashlib.file_digest(bundle, 'sha256').hexdigest()


class AndroidPerfDevice:
    def __init__(self, adb, serial, avd, package):
        if not re.fullmatch(r'emulator-\d+', serial):
            raise ValueError('전용 에뮬레이터를 지정하세요.')
        self.command = [adb, '-s', serial]
        self.package = package
        actual = self.adb('emu', 'avd', 'name').decode().splitlines()[0]
        if actual != avd or self.shell('getprop', 'ro.kernel.qemu') != '1':
            raise ValueError(f'지정한 AVD가 아니에요: {actual}')
        size = self.shell('wm', 'size').splitlines()[-1]
        self.width, self.height = map(int, required_match(r'(\d+x\d+)', size).split('x'))

    def adb(self, *args):
        return subprocess.check_output([*self.command, *map(str, args)], timeout=45)

    def shell(self, *args):
        return self.adb('shell', *args).decode().strip()

    def nodes(self):
        text = self.adb('exec-out', 'uiautomator', 'dump', '/dev/tty')
        start, end = text.find(b'<?xml'), text.find(b'</hierarchy>')
        if start < 0 or end < start:
            raise RuntimeError(f'접근성 트리를 읽지 못했어요: {text[:300]!r}')
        tree = ET.fromstring(text[start:end] + b'</hierarchy>')
        result = {}
        for node in tree.iter('node'):
            if node.get('package') != self.package:
                continue
            bounds = tuple(map(int, re.findall(r'\d+', node.get('bounds', ''))))
            if len(bounds) != 4 or bounds[0] >= bounds[2] or bounds[1] >= bounds[3]:
                continue
            for label in (node.get('content-desc'), node.get('text')):
                if label:
                    result.setdefault(label, bounds)
        return result

    def expect(self, *labels, absent=()):
        nodes = self.nodes()
        if not all(label in nodes for label in labels) or any(label in nodes for label in absent):
            raise RuntimeError(f'기대 화면: {labels}; 없어야 함: {absent}; 실제: {[label[:160] for label in list(nodes)[:40]]}')
        return nodes

    def tap(self, bounds):
        x, y, right, bottom = bounds
        self.shell('input', 'tap', (x + right) // 2, (y + bottom) // 2)

    def launch_cold(self):
        self.shell('am', 'force-stop', self.package)
        launch = self.shell('am', 'start', '-W', '-n', f'{self.package}/.MainActivity')
        if 'Status: ok' not in launch or 'LaunchState: COLD' not in launch:
            raise RuntimeError(launch)
        return int(required_match(r'^TotalTime:\s+(\d+)', launch))
