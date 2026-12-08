import subprocess
import sys
from pathlib import Path

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
colors = ['#305768', '#345467', '#605746', '#447064', '#626073', '#3a5c7b']
images = []
for i in range(36):
    ident = f'asset-{i:02}'
    fill = colors[i % len(colors)]
    size = 92 + (i % 5) * 9
    x = 116 - size // 2
    tubes = ''.join(f'<path d="M {x-26} {y} H {x+size+26}"/>' for y in (86, 106, 126, 146))
    ports = ''.join(f'<circle cx="{x+14+j*13}" cy="168" r="3"/>' for j in range(5))
    details = ''.join(f'<path d="M {j*16} 212 V 20"/>' for j in range(15))
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 232 232" width="232" height="232">
      <rect width="232" height="232" fill="{fill}"/>
      <g stroke="#adbfc8" opacity=".19" stroke-width="1">{details}</g>
      <rect x="16" y="22" width="200" height="184" rx="14" fill="#152b35" opacity=".49"/>
      <g fill="none" stroke="#c3d7db" stroke-width="7" stroke-linecap="round">{tubes}</g>
      <rect x="{x}" y="62" width="{size}" height="120" rx="9" fill="#d1dce0" stroke="#ecf0f4" stroke-width="2"/>
      <rect x="{x+9}" y="75" width="{size-18}" height="32" rx="3" fill="{fill}"/>
      <path d="M {x+15} 93 l 10 -6 12 5 11 -9 12 4" fill="none" stroke="#d0eef2" stroke-width="2.5"/>
      <g fill="{fill}">{ports}</g>
      <rect x="{x+9}" y="113" width="{size-18}" height="33" rx="4" fill="#a0afb9"/>
      <path d="M {x+15} 120 h {size-30} m -{size-30} 7 h {size-30} m -{size-30} 7 h {size-30}" stroke="{fill}" stroke-width="2" opacity=".5"/>
      <path d="M 26 193 h {30+(i*7)%100}" stroke="#cedee6" stroke-width="3" stroke-linecap="round"/>
    </svg>'''
    subprocess.run(['magick', '-background', 'none', 'svg:-', '-strip', '-quality', '88', out / f'{ident}.jpg'],
                   input=svg.encode(), check=True)
    images.append(f'  require("./{ident}.jpg") as number,')
(out / 'images.ts').write_text('const thumbnails = [\n' + '\n'.join(images) + '\n];\n\nexport default thumbnails;\n', encoding='utf-8')
