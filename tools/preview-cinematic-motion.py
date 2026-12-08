from pathlib import Path
import json, subprocess, tempfile, sys
from concurrent.futures import ProcessPoolExecutor
import cairosvg

def raster(f):
    cairosvg.svg2png(url=str(f),write_to=str(f.with_suffix('.png')),output_width=270,output_height=480)

if __name__=='__main__':
    t=json.load(open('data/timeline.json')); ids=sys.argv[1:] or ['S02','S05','S18','S24']; p=Path('previews/P05');p.mkdir(exist_ok=True)
    for id in ids:
        s=next(x for x in t['shots'] if x['id']==id)
        with tempfile.TemporaryDirectory() as tmp:
            subprocess.run(['node','tools/export-cinematic.mjs',id,tmp],check=True)
            files=sorted(Path(tmp).glob('*.svg'))
            with ProcessPoolExecutor(max_workers=4) as ex: list(ex.map(raster,files))
            out=p/f'{id}_motion.mp4';duration=len(files)/15
            subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','15','-i',tmp+'/%04d.png','-ss',str(s['startFrame']/30),'-i','public/audio/voice-original.wav','-map','0:v','-map','1:a','-t',str(duration),'-c:v','libx264','-crf','19','-pix_fmt','yuv420p','-c:a','aac',str(out)],check=True)
            subprocess.run(['ffmpeg','-loglevel','error','-i',str(out),'-f','null','-'],check=True)
            print(id,len(files),'rendered frames at 15fps; decoded',flush=True)
