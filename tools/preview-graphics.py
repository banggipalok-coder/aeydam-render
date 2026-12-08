from pathlib import Path
import json, cairosvg, xml.etree.ElementTree as ET
from PIL import Image, ImageDraw, ImageFont
p=Path('previews/P06'); (p/'png').mkdir(exist_ok=True)
for f in sorted((p/'svg').glob('S*.svg')):
    root=ET.parse(f).getroot(); ids=[v.attrib['id'] for v in root.iter() if 'id' in v.attrib];assert len(ids)==len(set(ids)),f
    cairosvg.svg2png(url=str(f),write_to=str(p/'png'/f'{f.stem}.png'),output_width=360,output_height=640)
for id in ['S01','S09','S13','S17','S19','S28']:
    cairosvg.svg2png(url=str(p/'svg'/f'{id}.svg'),write_to=str(p/f'{id}_native.png'),output_width=1080,output_height=1920)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14); title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24)
shots=json.load(open('data/timeline.json'))['shots']; w,h=220,417;out=Image.new('RGB',(7*w+20,4*h+65),'#20323a');d=ImageDraw.Draw(out);d.text((14,12),'AEYDAM EP05 / P06  •  MOTION GRAPHICS & SUBTITLES',font=title,fill='#f0dfc6')
for i,s in enumerate(shots):
    x=10+(i%7)*w;y=48+(i//7)*h;out.paste(Image.open(p/'png'/f"{s['id']}.png").convert('RGB').resize((216,384),Image.Resampling.LANCZOS),(x,y));d.text((x+3,y+388),f"{s['id']}  {s['location']}",font=font,fill='#e6e7e1')
out.save(p/'Contact_EP05_P06.jpg',quality=92)
print('28 stills and 6 native-size samples')
