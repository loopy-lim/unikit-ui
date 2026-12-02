import json
import sys
from pathlib import Path

generator = Path(sys.argv[1]) / 'tools/css_generator'
sys.path.insert(0, str(generator))
import enum_css_generator

output = Path(sys.argv[2]) / 'core/renderer/starlight/style'
output.mkdir(parents=True, exist_ok=True)
properties = sorted((json.loads(f.read_text()) for f in (generator / 'css_defines').glob('*.json')), key=lambda p: p['id'])
enum_css_generator.utils.getCSSStylePath = lambda: str(output) + '/'
enum_css_generator.genEnum('', [p for p in properties if p['type'] == 'enum'])
