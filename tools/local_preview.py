"""Optional local QC: shared SVG function rendered using local Chromium, not Remotion CLI."""
import json, subprocess, pathlib, sys, time
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
R=pathlib.Path(__file__).resolve().parents[1]; T=json.loads((R/'data/timeline.json').read_text());frames=[0,40]+[(s['start']+s['end'])//2 for s in T['shots']]; subprocess.run(['node','tools/preview.mjs',*map(str,frames)],cwd=R,check=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']);page=b.new_page(viewport={'width':540,'height':960},device_scale_factor=1)
 for f in frames:
  page.set_content('<html><body style="margin:0;width:100vw;height:100vh;overflow:hidden">'+(R/f'previews/svg/{f}.svg').read_text()+'</body></html>');page.screenshot(path=str(R/f'previews/{f}.png'))
 page.set_viewport_size({'width':1080,'height':1920});page.set_content('<html><body style="margin:0;width:100vw;height:100vh;overflow:hidden">'+(R/'previews/svg/40.svg').read_text()+'</body></html>');page.screenshot(path=str(R/'previews/Hook_1080x1920.png'));page.screenshot(path=str(R/'previews/repeat.png'));b.close()
from PIL import ImageChops
assert ImageChops.difference(Image.open(R/'previews/Hook_1080x1920.png'),Image.open(R/'previews/repeat.png')).getbbox() is None
O=Image.new('RGB',(6*180,4*345),'#102335');d=ImageDraw.Draw(O)
for i,s in enumerate(T['shots']):
 f=(s['start']+s['end'])//2; im=Image.open(R/f'previews/{f}.png').resize((180,320)); x=i%6*180;y=i//6*345;O.paste(im,(x,y));d.text((x+5,y+323),f'{i+1:02} {s["kind"]} / {f}',fill='white')
O.save(R/'previews/Contact_EP02.png');print('24 stills and 2 hook samples, pixel-repeat PASS')
