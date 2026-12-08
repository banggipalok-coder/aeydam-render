"""Kaggle CPU runner. Launched by root notebook; also runnable from command line."""
from pathlib import Path
import os, sys, time, json, subprocess, shutil, hashlib, urllib.request, tarfile, math, re
from PIL import Image, ImageDraw
ROOT=Path(__file__).resolve().parents[1]; OUT=Path('/kaggle/working'); OUT.mkdir(parents=True,exist_ok=True)
LOG=OUT/'EP02_render.log'; LOG.write_text(''); metrics={'status':'RUNNING','composition':'AEY-WI-EP02','revision':'cinematic-v3','steps':{},'attempts':[]}; start_all=time.perf_counter();
T=json.loads((ROOT/'data/timeline.json').read_text()); MET=OUT/'EP02_timing.json'
def save(): MET.write_text(json.dumps(metrics,indent=2));
def run(args,name,check=True,env=None):
 args=list(map(str,args)); begin=time.perf_counter(); print('\n>>>',name,' '.join(args),flush=True)
 with LOG.open('a') as log:
  log.write('\n>>> '+name+' '+ ' '.join(args)+'\n');log.flush();p=subprocess.Popen(args,cwd=ROOT,env=env or os.environ,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,bufsize=1,errors='replace')
  tail=[]
  for line in p.stdout:
   log.write(line);tail.append(line);tail=tail[-25:];print(line.rstrip(),flush=True)
  rc=p.wait();elapsed=time.perf_counter()-begin;metrics['steps'][name]={'seconds':round(elapsed,3),'exitCode':rc};save()
 if rc and check: raise RuntimeError(f'{name} failed ({rc}). Read {LOG}. Last output: '+''.join(tail)[-2500:])
 return rc,elapsed

def gpu_guard():
 # Do not hide an allocated GPU: fail before installing or rendering.
 has_device=Path('/dev/nvidia0').exists() or Path('/dev/nvidia1').exists()
 if shutil.which('nvidia-smi'):
  q=subprocess.run(['nvidia-smi','-L'],capture_output=True,text=True);has_device=has_device or bool(re.search(r'^GPU \d+:',q.stdout,re.M))
 if has_device or os.environ.get('KAGGLE_ACCELERATOR','').lower() in ('gpu','tpu') or os.environ.get('TPU_NAME'):raise RuntimeError('Accelerator allocated. Stop session and set Accelerator=None before Run All.')
 os.environ.update(CUDA_VISIBLE_DEVICES='',NVIDIA_VISIBLE_DEVICES='none',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')

def mem_limit():
 m=int(re.search(r'MemTotal:\s+(\d+)',Path('/proc/meminfo').read_text()).group(1))*1024
 for p in ['/sys/fs/cgroup/memory.max','/sys/fs/cgroup/memory/memory.limit_in_bytes']:
  try: n=int(Path(p).read_text().strip());m=min(m,n)
  except (ValueError,OSError):pass
 return m

def install_node():
 version='22.16.0';arch='linux-x64'; base=f'https://nodejs.org/dist/v{version}/'; name=f'node-v{version}-{arch}.tar.xz'; cache=Path('/tmp/_ep02_runtime'); cache.mkdir(exist_ok=True); dest=cache/f'node-v{version}-{arch}'; t=time.perf_counter()
 if not (dest/'bin/node').exists():
  urllib.request.urlretrieve(base+'SHASUMS256.txt',cache/'SHASUMS256.txt'); urllib.request.urlretrieve(base+name,cache/name)
  target=next(l.split()[0] for l in (cache/'SHASUMS256.txt').read_text().splitlines() if l.split()[-1]==name)
  if hashlib.sha256((cache/name).read_bytes()).hexdigest()!=target:raise RuntimeError('Node checksum mismatch')
  with tarfile.open(cache/name) as tar:tar.extractall(cache,filter='data')
  (cache/name).unlink()
 os.environ['PATH']=str(dest/'bin')+os.pathsep+os.environ['PATH'];metrics['steps']['node_install']={'seconds':round(time.perf_counter()-t,3),'version':version};save();run(['node','--version'],'node_version');run(['npm','--version'],'npm_version')

def contact(frames,name='EP02_contact_sheet.png'):
 thumbs=[]; w,h=270,480
 for frame,path in frames:
  im=Image.open(path).convert('RGB');im.thumbnail((w,h));thumbs.append((frame,im.copy()))
 cols=4;rows=math.ceil(len(thumbs)/cols);out=Image.new('RGB',(cols*w,rows*(h+26)),'#13283b');d=ImageDraw.Draw(out)
 for i,(f,im) in enumerate(thumbs):x=(i%cols)*w;y=(i//cols)*(h+26);out.paste(im,(x,y));d.text((x+8,y+h+5),f'Frame {f:04d} / {f/T["fps"]:.2f}s',fill='white')
 out.save(OUT/name)

def main():
 gpu_guard();cpu=len(os.sched_getaffinity(0));ram=mem_limit()/1024**3;concurrency=4 if cpu>=4 and ram>=24 else 2 if cpu>=3 and ram>=16 else 1;metrics.update(cpuCores=cpu,ramGiB=round(ram,2),requestedConcurrency=concurrency,frames=T['durationInFrames'],fps=T['fps'],resolution=[T['width'],T['height']]);save()
 install_start=time.perf_counter();install_node()
 # Remotion's own pinned browser is installed during setup (not during frame rendering).
 # Standard Linux runtime libraries; install missing only.
 libs={'libnss3.so':'libnss3','libatk-1.0.so.0':'libatk1.0-0','libatk-bridge-2.0.so.0':'libatk-bridge2.0-0','libgbm.so.1':'libgbm1','libX11.so.6':'libx11-6','libXcomposite.so.1':'libxcomposite1','libXdamage.so.1':'libxdamage1','libXrandr.so.2':'libxrandr2','libasound.so.2':'libasound2','libcups.so.2':'libcups2','libdrm.so.2':'libdrm2','libxkbcommon.so.0':'libxkbcommon0','libpango-1.0.so.0':'libpango-1.0-0','libcairo.so.2':'libcairo2'}
 if shutil.which('ldconfig'):
  installed=subprocess.check_output(['ldconfig','-p'],text=True);missing=[pkg for lib,pkg in libs.items() if lib not in installed]
  if missing:
   run(['apt-get','update'],'apt_browser_update');packages=[]
   for pkg in missing:
    for candidate in [pkg,pkg+'t64']:
     q=subprocess.run(['apt-cache','show',candidate],capture_output=True,text=True)
     if q.returncode==0 and 'Version:' in q.stdout:packages.append(candidate);break
    else:raise RuntimeError('Missing Linux library package: '+pkg)
   run(['apt-get','install','-y','--no-install-recommends',*packages],'apt_browser_libs')
 run(['npm','ci','--no-audit','--no-fund'],'npm_ci')
 cli=ROOT/'node_modules/.bin/remotion';run([cli,'browser','ensure'],'browser_ensure')
 # Standard Kaggle image has FFmpeg and Chromium shared libs. If missing, install CPU-only system libs before rendering.
 if not shutil.which('ffprobe') or not shutil.which('ffmpeg'):
  run(['apt-get','update'],'apt_update');run(['apt-get','install','-y','ffmpeg'],'ffmpeg_install')
 metrics['installSeconds']=round(time.perf_counter()-install_start,3);save()
 run(['npm','test'],'test');run(['npm','run','typecheck'],'typecheck')
 # Local public assets only. No remote URLs or GPU-backed scene renderer.
 env=os.environ.copy();env['CI']='true';env['REMOTION_DISABLE_TELEMETRY']='1'
 entry=ROOT/'src/index.tsx'; common=['--timeout=180000','--chrome-mode=headless-shell'];stills=[];key=[0,40,508,764,1926]  # hook / play+Nara / storm / choice gate stills;qc_start=time.perf_counter();folder=OUT/'EP02_stills';folder.mkdir(exist_ok=True)
 for i in sorted(set(key)):
  p=folder/f'frame_{i:04d}.png';run([cli,'still',entry,'AEY-WI-EP02',p,f'--frame={i}',*common],f'still_{i}',env=env);stills.append((i,p))
 contact(stills,'EP02_qc_stills.png');metrics['qcStillSeconds']=round(time.perf_counter()-qc_start,3);save()
 # Re-render same still and compare decoded pixels for determinism (not PNG metadata).
 check=folder/'determinism_repeat.png';i=key[1];run([cli,'still',entry,'AEY-WI-EP02',check,f'--frame={i}',*common],'determinism_repeat',env=env)
 from PIL import ImageChops
 diff=ImageChops.difference(Image.open(folder/f'frame_{i:04d}.png').convert('RGB'),Image.open(check).convert('RGB'));metrics['determinismPixelEqual']=diff.getbbox() is None;save()
 if not metrics['determinismPixelEqual']:raise RuntimeError('Repeat frame differs; inspect QC images before full render.')
 if os.environ.get('EP02_QC_ONLY')=='1':
  metrics.update(status='QC_ONLY',totalSeconds=round(time.perf_counter()-start_all,3));save();print(json.dumps(metrics,indent=2));return
 mp4=OUT/'AEYDAM-WHATIF-EP02.mp4';mp4.unlink(missing_ok=True);rstart=time.perf_counter();rc,elapsed=run([cli,'render',entry,'AEY-WI-EP02',mp4,'--codec=h264','--audio-codec=aac','--crf=18','--pixel-format=yuv420p',f'--concurrency={concurrency}',*common],'full_render',check=False,env=env);metrics['attempts'].append({'concurrency':concurrency,'seconds':round(elapsed,3),'exitCode':rc});actual=concurrency
 if rc and concurrency>1:
  print('Render failed at concurrency 2; retry once at concurrency 1. See log for original error.');mp4.unlink(missing_ok=True);actual=1;rc,elapsed=run([cli,'render',entry,'AEY-WI-EP02',mp4,'--codec=h264','--audio-codec=aac','--crf=18','--pixel-format=yuv420p','--concurrency=1',*common],'full_render_retry',check=False,env=env);metrics['attempts'].append({'concurrency':1,'seconds':round(elapsed,3),'exitCode':rc})
 metrics.update(renderSeconds=round(elapsed,3),renderWallSecondsIncludingRetry=round(time.perf_counter()-rstart,3),secondsPerFrame=round(elapsed/T['durationInFrames'],5),actualConcurrency=actual);save()
 if rc:raise RuntimeError('Full render failed; inspect EP02_render.log')
 probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames','-show_streams','-show_format','-of','json',str(mp4)],text=True));(OUT/'EP02_ffprobe.json').write_text(json.dumps(probe,indent=2));v=next(s for s in probe['streams'] if s['codec_type']=='video');a=next(s for s in probe['streams'] if s['codec_type']=='audio');assert v['codec_name']=='h264' and a['codec_name']=='aac';assert int(v['width'])==T['width'] and int(v['height'])==T['height'];from fractions import Fraction
 assert Fraction(v['avg_frame_rate'])==T['fps'];assert int(v['nb_read_frames'])==T['durationInFrames'];assert abs(float(v['duration'])-T['durationInFrames']/T['fps'])<=1/T['fps'];run(['ffmpeg','-v','error','-i',mp4,'-f','null','-'],'decode_qc')
 # Contact sheet from the actual MP4: mid-frame of every shot.
 mids=[(int((sh['start']+sh['end'])/2)) for sh in T['shots']];shots24=[]
 for f in mids:
  fp=folder/f'mp4_{f:04d}.png';subprocess.run(['ffmpeg','-v','error','-y','-ss',str(f/T['fps']),'-i',str(mp4),'-frames:v','1',str(fp)],check=True);shots24.append((f,fp))
 contact(shots24)
 run(['ffmpeg','-v','error','-y','-i',mp4,'-t','5','-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-c:a','aac',OUT/'EP02_preview_5s.mp4'],'preview_5s');metrics.update(status='RENDERED',fileBytes=mp4.stat().st_size,totalSeconds=round(time.perf_counter()-start_all,3));save();print(json.dumps(metrics,indent=2));
if __name__=='__main__':
 try:main()
 except Exception as e:metrics.update(status='FAILED',error=str(e),totalSeconds=round(time.perf_counter()-start_all,3));save();raise
