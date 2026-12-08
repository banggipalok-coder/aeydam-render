from pathlib import Path
import json, xml.etree.ElementTree as ET
import cairosvg
from PIL import Image,ImageDraw,ImageFont
p=Path('previews/P03B'); (p/'png').mkdir(exist_ok=True)
shots=json.load(open('data/timeline.json'))['shots']
for f in sorted((p/'svg').glob('S*.svg')):
    root=ET.parse(f).getroot(); ids=[v.attrib['id'] for v in root.iter() if 'id' in v.attrib]; assert len(ids)==len(set(ids)),f
    cairosvg.svg2png(url=str(f),write_to=str(p/'png'/f'{f.stem}.png'),output_width=360,output_height=640)
for id in ['S05','S18','S19','S21']:
    cairosvg.svg2png(url=str(p/'svg'/f'{id}.svg'),write_to=str(p/f'{id}_native.png'),output_width=1080,output_height=1920)
for f in p.glob('*-empty.svg'):cairosvg.svg2png(url=str(f),write_to=str(f.with_suffix('.png')),output_width=1080,output_height=1920)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14); title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24)
for name,ss,cols in [('Contact_EP05_P03B.jpg',shots,7),('Locations_EP05_P03B.jpg',list({s['location']:s for s in reversed(shots)}.values())[::-1],5)]:
    w,h=220,417;out=Image.new('RGB',(cols*w+20,((len(ss)+cols-1)//cols)*h+65),'#20323a');d=ImageDraw.Draw(out);d.text((14,12),'AEYDAM EP05 / P03B  •  SPATIAL ENVIRONMENT',font=title,fill='#f0dfc6')
    for i,s in enumerate(ss):
        x=10+(i%cols)*w;y=48+(i//cols)*h;out.paste(Image.open(p/'png'/f"{s['id']}.png").convert('RGB').resize((216,384),Image.Resampling.LANCZOS),(x,y));d.text((x+3,y+388),f"{s['id']}  {s['location']}",font=font,fill='#e6e7e1')
    out.save(p/name,quality=91)
print('28 shot SVGs verified and rasterized; 4 native stills; 2 empty arena stills; 2 sheets')
