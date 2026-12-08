"""Run after the actual Remotion render. Technical QC only."""
import json, subprocess, sys, re
from pathlib import Path
from fractions import Fraction
p=Path(sys.argv[1] if len(sys.argv)>1 else 'out/AEYDAM-WHATIF-EP05.mp4')
assert p.is_file(), f'Render missing: {p}'
def run(args): return subprocess.run(args,check=True,capture_output=True,text=True).stdout
j=json.loads(run(['ffprobe','-v','error','-count_frames','-show_streams','-show_format','-of','json',str(p)]))
v=next(s for s in j['streams'] if s['codec_type']=='video');a=next(s for s in j['streams'] if s['codec_type']=='audio')
checks={'dimensions':(v['width'],v['height'])==(1080,1920),'fps':Fraction(v['avg_frame_rate'])==30,'frames':int(v['nb_read_frames'])==2598,'videoCodec':v['codec_name']=='h264','audioCodec':a['codec_name']=='aac','pixelFormat':v['pix_fmt']=='yuv420p','audioStereo':a['channels']==2,'duration':abs(float(j['format']['duration'])-86.6)<.08}
subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(p),'-f','null','-'],check=True)
checks['decode']=True
r=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(p),'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True,check=True).stderr
lufs=float(re.findall(r'\bI:\s*(-?[\d.]+) LUFS',r)[-1]);peak=float(re.findall(r'Peak:\s*(-?[\d.]+) dBFS',r)[-1]);checks['loudness']=-16<=lufs<=-14;checks['truePeak']=peak<=-1
report={'checks':checks,'lufs':lufs,'truePeakDbtp':peak,'technicalPass':all(checks.values()),'publication':'HOLD until full human playback and CEO approval','probe':j}
p.with_suffix('.qc.json').write_text(json.dumps(report,indent=2));print(json.dumps({k:v for k,v in report.items() if k!='probe'},indent=2));sys.exit(0 if report['technicalPass'] else 1)
