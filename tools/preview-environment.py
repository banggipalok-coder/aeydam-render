from pathlib import Path
import cairosvg
from PIL import Image,ImageDraw,ImageFont
import xml.etree.ElementTree as ET
p=Path('previews/P03'); (p/'png').mkdir(exist_ok=True)
files=sorted((p/'svg').glob('S*.svg')); assert len(files)==28
for f in files:
    root=ET.parse(f).getroot(); ids=[v.attrib['id'] for v in root.iter() if 'id' in v.attrib]; assert len(ids)==len(set(ids)), f
    cairosvg.svg2png(url=str(f),write_to=str(p/'png'/f'{f.stem}.png'),output_width=360,output_height=640)
for name,sz in [('S08',1080),('S15',1080),('S22',1080)]:
    cairosvg.svg2png(url=str(p/'svg'/f'{name}.svg'),write_to=str(p/f'{name}_native.png'),output_width=sz,output_height=1920)
import json
t=json.load(open('data/timeline.json'))
for filename,shots,cols in [('Contact_EP05_P03.jpg',t['shots'],7),('Locations_EP05_P03.jpg',list({s['location']:s for s in reversed(t['shots'])}.values())[::-1],5)]:
    W,H=220,420; rows=(len(shots)+cols-1)//cols
    out=Image.new('RGB',(cols*W+20,rows*H+70),'#21323b'); d=ImageDraw.Draw(out);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13); title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22);d.text((15,12),'AEYDAM EP05  /  P03 ENVIRONMENT LAB',font=title,fill='#e7d7bb')
    for i,s in enumerate(shots):
        x=10+(i%cols)*W;y=50+(i//cols)*H;im=Image.open(p/'png'/f"{s['id']}.png").convert('RGB').resize((216,384),Image.Resampling.LANCZOS);out.paste(im,(x,y));d.text((x+3,y+388),f"{s['id']}  {s['location']}",font=font,fill='#e6e7e1')
    out.save(p/filename,quality=91)
print('28 SVGs parsed; 28 stills rasterized; 3 native stills; 2 contact sheets')
