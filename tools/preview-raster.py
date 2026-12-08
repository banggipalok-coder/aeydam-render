from pathlib import Path
import cairosvg
from PIL import Image,ImageDraw
import xml.etree.ElementTree as ET
p=Path('previews');(p/'png').mkdir(exist_ok=True)
files=sorted((p/'svg').glob('*.svg'))
for f in files:
 r=ET.parse(f).getroot(); ids=[x.get('id') for x in r.iter() if x.get('id')];assert len(ids)==len(set(ids)),f
 cairosvg.svg2png(url=str(f),write_to=str(p/'png'/f'{f.stem}.png'),output_width=360,output_height=640)
shots=[f for f in files if f.stem.startswith('S')];cw,ch=240,427
sheet=Image.new('RGB',(cw*7,ch*4),'#f6eee3')
for i,f in enumerate(shots):
 im=Image.open(p/'png'/f'{f.stem}.png').convert('RGB').resize((cw,ch),Image.Resampling.LANCZOS);sheet.paste(im,((i%7)*cw,(i//7)*ch))
sheet.save(p/'Contact_EP05_P02.jpg',quality=92)
cairosvg.svg2png(url=str(p/'svg'/'S09.svg'),write_to=str(p/'S09_native.png'))
