import json, subprocess, tempfile, sys
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
import cairosvg

def raster(f):
    cairosvg.svg2png(url=str(f),write_to=str(f.with_suffix('.png')),output_width=270,output_height=480)

def run(*a): subprocess.run(list(a),check=True)
if __name__=='__main__':
    p=Path('previews/P07');p.mkdir(exist_ok=True);t=json.load(open('data/timeline.json'));audio='public/audio/master-P07.wav'
    run('ffmpeg','-v','error','-y','-i',audio,'-codec:a','libmp3lame','-b:a','192k',str(p/'Full_Audio_Mix.mp3'))
    for sid in sys.argv[1:] or ['S01','S05','S17','S19','S23']:
        s=next(x for x in t['shots'] if x['id']==sid);old=Path('previews/P06')/f'{sid}_motion.mp4';out=p/f'{sid}_audio.mp4'
        with tempfile.TemporaryDirectory() as tmp:
            if old.exists():
                # Copy video, replace the old VO-only audio with the aligned master excerpt.
                run('ffmpeg','-v','error','-y','-i',str(old),'-ss',str(s['startFrame']/30),'-i',audio,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-shortest',str(out))
            else:
                run('node','tools/export-graphics.mjs',sid,tmp);files=sorted(Path(tmp).glob('*.svg'))
                with ProcessPoolExecutor(max_workers=4) as ex:list(ex.map(raster,files))
                run('ffmpeg','-v','error','-y','-framerate','15','-i',tmp+'/%04d.png','-ss',str(s['startFrame']/30),'-i',audio,'-map','0:v:0','-map','1:a:0','-t',str(len(files)/15),'-c:v','libx264','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k',str(out))
            run('ffmpeg','-v','error','-i',str(out),'-f','null','-');print(sid,'decoded',flush=True)
