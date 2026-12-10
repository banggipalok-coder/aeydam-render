from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
import sys,json,cairosvg
base=Path(sys.argv[1]); out=Path(sys.argv[2]); out.mkdir(parents=True,exist_ok=True)
def render(f):
 w=1000 if f.stem in ['wife','hands'] else 540
 cairosvg.svg2png(url=str(f),write_to=str(f.with_suffix('.png')),output_width=w)
if __name__=='__main__':
 with ProcessPoolExecutor(max_workers=6) as e: list(e.map(render,base.glob('*.svg')))
 font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
 rows=json.loads((base/'frames.json').read_text()); w,h=270,480; im=Image.new('RGB',(7*w,4*(h+27)),'#15202b'); dr=ImageDraw.Draw(im)
 for i,s in enumerate(rows):
  x=i%7*w;y=i//7*(h+27);im.paste(Image.open(base/f"{s['f']}.png").convert('RGB').resize((w,h),Image.Resampling.LANCZOS),(x,y));dr.text((x+8,y+h+3),f"{s['id']} | {s['f']/30:.2f}s",font=font,fill='white')
 im.save(out/'EP05_V12_Contact.jpg',quality=94)
 for key,title,labels in [('wife','WIFE | FRONT / THREE-QUARTER / SIDE',['Happy','Worried','Surprised']),('hands','HAND RIG | GESTURES & PROP GRIPS',[])]:
  src=Image.open(base/f'{key}.png').convert('RGB'); canvas=Image.new('RGB',(src.width,src.height+64),'#15202b');canvas.paste(src,(0,64));d=ImageDraw.Draw(canvas);d.text((20,18),title,fill='white',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',23));canvas.save(out/f'EP05_V12_{key.capitalize()}.jpg',quality=94)
 frames=[100,200,349,463,565,650,1810,1900,1950,2020,2178,2306];w,h=360,640;im=Image.new('RGB',(4*w,3*(h+28)),'#15202b');d=ImageDraw.Draw(im)
 for i,f in enumerate(frames):
  x=i%4*w;y=i//4*(h+28);im.paste(Image.open(base/f'{f}.png').convert('RGB').resize((w,h),Image.Resampling.LANCZOS),(x,y));d.text((x+8,y+h+3),f'{f/30:.2f}s | frame {f}',font=font,fill='white')
 im.save(out/'EP05_V12_Details.jpg',quality=94)
 print('Rendered SVG samples',len(list(base.glob('*.svg'))))
