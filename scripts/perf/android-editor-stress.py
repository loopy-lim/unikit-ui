import argparse
import json
import re
import sys
import tempfile
import time
from pathlib import Path
from uuid import uuid4

from android_perf_device import AndroidPerfDevice, apk_info

PACKAGE = 'kr.ll3.unikit.markdown'
DIRECTORY = f'/data/user/0/{PACKAGE}/files/markdown'
LEAD = 'UniKit performance editing start'
TAIL = 'Final section remains intact.'
BACK = '문서 목록으로'


def fixture(sections):
    body = [LEAD]
    for index in range(sections):
        body.extend([
            f'## Project section {index:04}',
            'A decision log with **emphasis**, [meeting notes](https://example.com/notes) and plain text.',
            '- Send the checklist\n- Review the proposed change\n- Confirm the timeline',
            '> Keep the original test results and verify the next milestone.',
            f'```js\nconst milestone = {index};\n```',
        ])
    return '\n\n'.join([*body, TAIL])


class EditorDevice(AndroidPerfDevice):
    def seed(self, file, source):
        token = uuid4().hex
        transfer = f'/data/local/tmp/unikit-editor-{token}.md'
        with tempfile.TemporaryDirectory() as directory:
            local = Path(directory) / 'fixture.md'
            local.write_text(source, encoding='utf-8')
            self.adb('push', local, transfer)
        try:
            owner = self.shell('stat', '-c', '%u:%g', DIRECTORY)
            if not re.fullmatch(r'[1-9]\d*:[1-9]\d*', owner):
                raise RuntimeError(f'앱 문서 디렉터리 소유자를 확인하지 못했어요: {owner}')
            self.shell(f'test ! -e {file} && cp {transfer} {file} && chown {owner} {file} && chmod 600 {file}')
        finally:
            self.shell('rm', '-f', transfer)

    def open(self, title, prefix):
        self.tap(self.expect(title)[title])
        return self.editor(prefix)

    def editor(self, prefix):
        for _ in range(5):
            nodes = self.nodes()
            paragraph = next((value for text, value in nodes.items() if text.startswith(prefix + LEAD)), None)
            if paragraph is not None and BACK in nodes:
                return paragraph, nodes[BACK]
        if self.artifacts is not None:
            (self.artifacts / 'editor-open-failure.png').write_bytes(self.adb('exec-out', 'screencap', '-p'))
        raise RuntimeError(f'편집기에서 {prefix + LEAD!r} 시작 부분을 열지 못했어요. 접근성 요소: {[label[:160] for label in list(nodes)[:18]]}')

    def insert(self, paragraph, text):
        x, y, right, bottom = paragraph
        self.shell('input', 'tap', min(x + 8, right - 1), min(y + 12, bottom - 1))
        self.shell('input', 'keyevent', 122)
        return f'input text {text}'

    def keyboard_visible(self):
        return 'mInputShown=true' in self.shell('dumpsys', 'input_method')

    def hardware_back(self, edit):
        had_keyboard = self.keyboard_visible()
        self.shell(f'{edit} && input keyevent 4')
        if not had_keyboard:
            return
        for _ in range(12):
            if not self.keyboard_visible():
                self.shell('input', 'keyevent', 4)
                return
            time.sleep(.06)
        raise RuntimeError('첫 Android 뒤로 가기가 키보드를 닫지 못했어요.')

    def expect_list(self, title):
        for _ in range(4):
            nodes = self.nodes()
            if title in nodes and '새 문서' in nodes and BACK not in nodes:
                return
        self.expect(title, '새 문서', absent=(BACK,))

    def read_saved(self, file, prefix):
        for _ in range(24):
            saved = self.adb('exec-out', 'cat', file).decode()
            if saved.startswith(prefix + LEAD):
                return saved
            time.sleep(.25)
        raise RuntimeError(f'저장된 Markdown 시작 불일치: 예상 {prefix + LEAD!r}, 실제 {saved[:len(prefix) + len(LEAD) + 12]!r}')

    def check_document(self, file, prefix, source):
        saved = self.read_saved(file, prefix)
        if saved != prefix + source:
            raise RuntimeError('첫 글자부터 마지막 바이트까지 비교했을 때 저장된 Markdown이 예상과 달라요.')

    def renderer_pid(self):
        services = self.shell('dumpsys', 'activity', 'services')
        name = re.escape(PACKAGE)
        records = re.split(r'(?m)^  \* ServiceRecord', services)
        pids = []
        for record in records:
            if not re.match(rf'\{{\w+ u0 {name}/org\.chromium\.content\.app\.SandboxedProcessService', record):
                continue
            process = re.search(r'(?m)^\s+app=ProcessRecord\{\w+ (\d+):[^\n]+:sandboxed_process', record)
            if process is not None and re.search(rf'Client AppBindRecord[^\n]+:{name}/', record):
                pids.append(int(process[1]))
        if len(pids) != 1:
            raise RuntimeError(f'{PACKAGE}의 WebView 렌더러를 하나로 식별하지 못했어요: {pids}')
        return pids[0]

    def renderer_recovery(self, title, file, prefix, source, paragraph):
        host = self.shell('pidof', PACKAGE)
        old = self.renderer_pid()
        marker = 'BeforeRendererLoss'
        self.shell(self.insert(paragraph, marker))
        prefix = marker + prefix
        self.check_document(file, prefix, source)
        if self.renderer_pid() != old:
            raise RuntimeError('강제 종료 전에 렌더러가 변경됐어요.')
        self.shell('kill', '-9', old)
        paragraph, back = self.editor(prefix)
        new = self.renderer_pid()
        if old == new or not host or self.shell('pidof', PACKAGE) != host:
            raise RuntimeError('앱을 재시작하지 않고 렌더러만 교체한다는 조건이 깨졌어요.')
        marker = 'AfterRendererLoss'
        edit = self.insert(paragraph, marker)
        left, top, right, bottom = back
        self.shell(f'{edit} && input tap {(left + right) // 2} {(top + bottom) // 2}')
        self.expect_list(title)
        self.check_document(file, marker + prefix, source)
        return dict(old_pid=old, new_pid=new, app_pid=int(host))

    def run(self, sections, cycles, renderer_recovery):
        title = f'UiPerf{uuid4().hex[:10]}'
        file = f'{DIRECTORY}/{title}.md'
        source = fixture(sections)
        self.launch_cold()
        self.expect('문서', '새 문서')
        self.seed(file, source)
        try:
            self.launch_cold()
            prefix = ''
            for index in range(cycles):
                paragraph, back = self.open(title, prefix)
                print(f'편집 단계 {index + 1}/{cycles}', file=sys.stderr, flush=True)
                marker = f'Round{index:02}abcdefghijklmnopqrstuvwxyz'
                edit = self.insert(paragraph, marker)
                prefix = marker + prefix
                if index % 3 == 0:
                    left, top, right, bottom = back
                    self.shell(f'{edit} && input tap {(left + right) // 2} {(top + bottom) // 2}')
                    self.expect_list(title)
                elif index % 3 == 1:
                    self.hardware_back(edit)
                    self.expect_list(title)
                else:
                    self.shell(f'{edit} && input keyevent 3')
                    try:
                        self.read_saved(file, prefix)
                    except RuntimeError:
                        self.shell('am', 'start', '-W', '-n', f'{PACKAGE}/.MainActivity')
                        self.editor(prefix)
                        self.read_saved(file, prefix)
                        raise
                    self.launch_cold()
                    self.expect(title, '새 문서')
                self.check_document(file, prefix, source)
            paragraph, _ = self.open(title, prefix)
            result = dict(sections=sections, source_bytes=len(source.encode()), edit_cycles=cycles,
                          actions=['toolbar_back', 'hardware_back', 'home_then_cold_reopen'], status='ok')
            if renderer_recovery:
                result['renderer_recovery'] = self.renderer_recovery(title, file, prefix, source, paragraph)
            return result
        finally:
            self.shell('am', 'force-stop', PACKAGE)
            self.shell('rm', '-f', file)


def main():
    parser = argparse.ArgumentParser(description='Android 릴리스 UniKit Markdown의 긴 문서 저장·다시 열기')
    parser.add_argument('apk', nargs='+', type=Path, help='검증할 릴리스 APK')
    parser.add_argument('--serial', required=True)
    parser.add_argument('--avd', required=True)
    parser.add_argument('--adb', default='adb')
    parser.add_argument('--aapt', default='aapt')
    parser.add_argument('--sections', type=int, default=200)
    parser.add_argument('--cycles', type=int, default=6)
    parser.add_argument('--artifacts', type=Path)
    parser.add_argument('--renderer-recovery', action='store_true', help='이 AVD의 테스트 앱 WebView 렌더러만 종료해 복구를 확인해요.')
    args = parser.parse_args()
    if args.sections < 1 or args.cycles < 3:
        parser.error('섹션은 1개 이상, 반복은 3회 이상이어야 해요.')
    device = EditorDevice(args.adb, args.serial, args.avd, PACKAGE)
    if device.shell('id', '-u') != '0' or device.shell('am', 'get-current-user') != '0':
        parser.error('전용 AVD에서 adb root와 사용자 0이 필요해요. 앱은 릴리스로 실행해요.')
    device.artifacts = args.artifacts
    if args.artifacts is not None:
        args.artifacts.mkdir(parents=True, exist_ok=True)
    for apk in args.apk:
        apk_sha, bundle_sha = apk_info(args.aapt, apk, PACKAGE)
        device.adb('install', '-r', apk)
        print(json.dumps(dict(apk_sha256=apk_sha, bundle_sha256=bundle_sha,
                              **device.run(args.sections, args.cycles, args.renderer_recovery))), flush=True)


if __name__ == '__main__':
    main()
