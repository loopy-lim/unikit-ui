import argparse
import re
import subprocess
import time
import xml.etree.ElementTree as ET


parser = argparse.ArgumentParser()
parser.add_argument("serial", help="Android emulator serial")
parser.add_argument("--adb", default="adb")
args = parser.parse_args()
package = "com.anonymous.unikitexpo"
dump_path = "/sdcard/unikit-slider-check.xml"


def adb(*args_):
    return subprocess.check_output([args.adb, "-s", args.serial, *args_], text=True, timeout=35)


def read_slider():
    adb("shell", "uiautomator", "dump", dump_path)
    root = ET.fromstring(adb("exec-out", "cat", dump_path))
    thumb = root.find('.//node[@class="android.widget.SeekBar"][@content-desc="음량"]')
    label = next((node.get("text") for node in root.iter("node") if node.get("text", "").startswith("음량: ")), None)
    if thumb is None or label is None:
        return None
    bounds = tuple(map(int, re.findall(r"\d+", thumb.attrib["bounds"])))
    return int(label.removeprefix("음량: ")), bounds


def require_slider():
    deadline = time.monotonic() + 45
    while time.monotonic() < deadline:
        slider = read_slider()
        if slider is not None:
            return slider
        time.sleep(1)
    raise SystemExit("Slider showcase did not load")


def center(bounds):
    left, top, right, bottom = bounds
    return (left + right) // 2, (top + bottom) // 2


def swipe(start, end):
    adb("shell", "input", "swipe", *map(str, (*start, *end, 1200)))


if adb("shell", "getprop", "ro.kernel.qemu").strip() != "1":
    raise SystemExit("This check runs on an emulator only")
adb("shell", "am", "force-stop", package)
adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", "unikitexpo:///component/slider", package)
try:
    before, bounds = require_slider()
    assert before == 40, f"Expected a fresh slider at 40, got {before}"
    x, y = center(bounds)
    distance = 3 * (bounds[2] - bounds[0])
    swipe((x, y), (x + distance, y))
    after_thumb, moved_bounds = require_slider()
    assert after_thumb > before and center(moved_bounds)[0] > x, f"Thumb drag did not move: {before} → {after_thumb}"
    assert x < moved_bounds[0], f"Track swipe would start inside the moved thumb: {moved_bounds}"
    swipe((x, y), (x - distance, y))
    after_track, returned_bounds = require_slider()
    assert after_track < before and center(returned_bounds)[0] < x, f"Track drag did not move: {after_thumb} → {after_track}"
    print(f"Slider commits and thumb bounds verified: {before} → {after_thumb} (thumb) → {after_track} (track)")
finally:
    adb("shell", "rm", "-f", dump_path)
