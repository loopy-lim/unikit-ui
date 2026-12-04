import base64
import hashlib
import html
import json
from pathlib import Path
import shutil
import sys
import xml.etree.ElementTree as ET

suite = Path(__file__).resolve().parent
work, out = (Path(p).resolve() for p in sys.argv[1:3])
out.mkdir(parents=True, exist_ok=True)

flow_map = {
    "disclosure": ("accordion", "collapsible"),
    "native-surfaces": ("color-picker", "scroll-area", "toast", "label"),
    "button": ("button",), "dialog": ("dialog",), "form": ("field", "input"),
    "popover": ("popover",), "press": ("switch", "segmented-control"),
    "radio": ("radio",), "roving": ("tabs",), "slider": ("slider",), "toggle": ("toggle", "checkbox"),
    "workbench-buttons": ("alert-dialog", "calendar", "carousel", "drawer", "tooltip"),
    "workbench-inputs": ("number-input",),
    "workbench-editing": ("otp-input", "pagination", "password-input"),
    "workbench-queries": ("autocomplete", "combobox", "command"),
    "workbench-selection-1": ("date-picker", "listbox", "menu", "navigation-menu"),
    "workbench-selection-2": ("rating", "select", "token-input", "tree", "waterfall"),
}
synthetic = {"autocomplete", "combobox", "command", "date-picker", "listbox", "menu", "navigation-menu", "select", "timeline", "token-input", "toolbar", "tree", "waterfall"}
passive = {"meter", "progress", "separator"}
flows = {}
for f in suite.glob("*/*.yaml"):
    name = next(line.removeprefix("name: ").strip('"') for line in f.read_text().splitlines() if line.startswith("name: "))
    flows[f.stem] = name


def read_results(platform):
    folder = out / platform
    folder.mkdir(exist_ok=True)
    source = work / f"{platform}-final.xml"
    shutil.copy2(source, folder / "junit.xml")
    shutil.copy2(work / f"{platform}-final.log", folder / "maestro.log")
    cases = {}
    reports = [source]
    followup = work / f"{platform}-followup.xml"
    if followup.exists():
        reports.append(followup)
        shutil.copy2(followup, folder / "followup-junit.xml")
        shutil.copy2(work / f"{platform}-followup.log", folder / "followup-maestro.log")
    for capture_root in (work / f"{platform}-final", work / f"{platform}-followup"):
        for flow in sorted(capture_root.glob("*/*/commands.json")):
            artifacts = folder / "maestro" / capture_root.name / flow.parent.name
            artifacts.mkdir(parents=True, exist_ok=True)
            shutil.copy2(flow, artifacts / flow.name)
            for kind in ("takeScreenshot", "screenshots", "screen-hierarchy"):
                if (flow.parent / kind).is_dir():
                    shutil.copytree(flow.parent / kind, artifacts / kind, dirs_exist_ok=True)
            crash = flow.parent / "logs/crash-report.txt"
            if crash.exists():
                shutil.copy2(crash, artifacts / "crash-report.txt")
    for case in (case for report in reports for case in ET.parse(report).findall(".//testcase")):
        fault = next((child for child in case if child.tag in {"failure", "skipped", "error"}), None)
        cases[case.attrib["name"]] = ("통과", "") if fault is None else ("실패" if fault.tag != "skipped" else "미완료", fault.attrib.get("message", "") or (fault.text or "").strip())
    return cases


results = {os: read_results(os) for os in ("android", "ios")}
keys = json.loads((work / "catalog.json").read_text())
assert len(keys) == len(set(keys)) == 53
rows = []
for key in keys:
    flow = next((flow for flow, entries in flow_map.items() if key in entries), None)
    row = {"component": key, "flow": flow, "android": {}, "ios": {}}
    for os, result in results.items():
        event_ok = result.get(flows["sdk-events"], ("미실행", ""))[0] == "통과"
        if flow:
            verdict, reason = result.get(flows[flow], ("미실행", ""))
        elif key in passive:
            verdict, reason = "수동 조작 없음", "표시 전용 컴포넌트의 렌더 변화는 이번 검사에 포함되지 않았어요."
        else:
            verdict, reason = "미실행", "네이티브 조작 흐름 없음"
        row[os] = {"verdict": verdict, "reason": reason, "synthetic": key in synthetic and event_ok}
    rows.append(row)
(out / "components.json").write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n")

counts = {p: sum(row[p]["verdict"] == "통과" for row in rows) for p in results}
common = sum(all(row[p]["verdict"] == "통과" for p in results) for row in rows)


def label(row, os):
    val = row[os]
    text = val["verdict"]
    if val["synthetic"]:
        text += " · 합성 통과"
    return f'<td title="{html.escape(val["reason"], quote=True)}">{html.escape(text)}</td>'


body = "".join(f'<tr><td>{html.escape(row["component"])}</td>{label(row,"android")}{label(row,"ios")}</tr>' for row in rows)
flow_table = "".join(f'<tr><td>{html.escape(name)}</td>' + "".join(f'<td>{html.escape(result.get(name, ("미실행", ""))[0])}</td>' for result in results.values()) + '</tr>' for name in flows.values())
figures = []
for os, name in [("android", "Android"), ("ios", "iPhone 17")]:
    capture = sorted((work / f"{os}-final").glob("**/takeScreenshot/toast.png"))
    if capture:
        dst = out / os / "toast.png"
        shutil.copy2(capture[-1], dst)
        src = base64.b64encode(dst.read_bytes()).decode()
        figures.append(f'<figure><img src="data:image/png;base64,{src}" alt="{name} 토스트 상세 표시"><figcaption>{name}</figcaption></figure>')

fingerprint = hashlib.sha256()
for f in sorted(suite.rglob("*")):
    if f.is_file():
        fingerprint.update(f.relative_to(suite).as_posix().encode() + b"\0" + f.read_bytes())
(out / "suite-sha256.txt").write_text(fingerprint.hexdigest() + "\n")

css = """
:root{color-scheme:light dark;--background:Canvas;--foreground:CanvasText;--muted:GrayText;--border:color-mix(in srgb,CanvasText 22%,Canvas);--card:color-mix(in srgb,CanvasText 6%,Canvas);--primary:Highlight;--radius:.65rem;--font-sans:system-ui}body{margin:0;font:15px/1.55 var(--font-sans);color:var(--foreground)}h1{font-size:1.4rem;margin:0}h2{font-size:1rem;margin:.9rem 0 .4rem}p{margin:.45rem 0}.counts{display:flex;gap:10px;flex-wrap:wrap}.stat{min-width:140px;flex:1;padding:10px 12px;border:1px solid var(--border);background:var(--card);border-radius:var(--radius)}.stat strong{display:block;font-size:1.1rem}.bar{height:5px;background:var(--border);border-radius:9px;overflow:hidden;margin-top:6px}.bar span{display:block;height:100%;background:var(--primary)}.shots{display:grid;grid-template-columns:1fr 1fr;gap:8px}figure{margin:0;min-width:0}img{width:100%;max-height:335px;object-fit:contain;object-position:top;border:1px solid var(--border);border-radius:var(--radius)}small,figcaption{color:var(--muted)}details{border-top:1px solid var(--border);padding:.6rem 0}summary{cursor:pointer;font-weight:bold}table{border-collapse:collapse;width:100%;font-size:.85rem}th,td{text-align:left;padding:.23rem;border-bottom:1px solid var(--border)}
"""
stats = "".join(f'<div class="stat"><small>{name}</small><strong>{counts[p]}/53종</strong><div class="bar"><span style="width:{counts[p]/53*100:.1f}%"></span></div></div>' for p, name in [("android", "Android"), ("ios", "iPhone 17")])
page = f'''<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>UI SDK 조작 테스트</title><style>{css}</style><main><h1>UI SDK 조작 테스트</h1><p>실제 기기 화면에서 조작 흐름이 완료된 컴포넌트 기준이에요. 한 흐름이 실패하면 함께 묶인 항목도 통과로 세지 않아요.</p><div class="counts">{stats}</div><p><strong>양쪽 통과 {common}종</strong> · 별도의 합성 이벤트 검사는 화면 조작 수치에 합산하지 않아요.</p><h2>토스트 상세를 확장한 화면</h2><div class="shots">{"".join(figures)}</div><details><summary>플로별 결과</summary><table><thead><tr><th>플로</th><th>Android</th><th>iPhone</th></tr></thead>{flow_table}</table></details><details><summary>컴포넌트별 결과 (53종)</summary><table><thead><tr><th>컴포넌트</th><th>Android</th><th>iPhone</th></tr></thead>{body}</table></details></main></html>'''
(out / "report.html").write_text(page)
print(f"Android {counts['android']}/53, iPhone {counts['ios']}/53, both {common}/53")
