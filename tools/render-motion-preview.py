import subprocess, json, cairosvg, tempfile
from pathlib import Path
with tempfile.TemporaryDirectory() as tmp:
 for start,end,name in [(708,777,'Belly_Progression'),(1756,1846,'Hand_Contact')]:
  p=subprocess.Popen(['node','tools/export-frames.mjs',str(start),str(end)],stdout=subprocess.PIPE,text=True)
  for line in p.stdout:
   d=json.loads(line);cairosvg.svg2png(bytestring=d['svg'].encode(),write_to=f'{tmp}/{d["f"]-start:04d}.png',output_width=360,output_height=640)
  assert p.wait()==0
  out=f'previews/{name}.mp4'
  subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','30','-i',f'{tmp}/%04d.png','-i','public/audio/voice-original.wav','-filter_complex',f'[1:a]atrim=start={start/30}:end={end/30},asetpts=PTS-STARTPTS[a]','-map','0:v','-map','[a]','-t',str((end-start)/30),'-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac',out],check=True)
  subprocess.run(['ffmpeg','-loglevel','error','-i',out,'-f','null','-'],check=True)
  for f in Path(tmp).glob('*.png'):f.unlink()
  print(name,end-start,'frames decoded')
