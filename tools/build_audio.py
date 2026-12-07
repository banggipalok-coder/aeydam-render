"""Deterministic original winter soundtrack / Foley. Requires numpy scipy soundfile."""
import pathlib, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt
R=pathlib.Path(__file__).resolve().parents[1]; D=json.loads((R/'data/timeline.json').read_text()); SR=48000; N=round(D['durationInFrames']/D['fps']*SR); rng=np.random.default_rng(22102)
v,sr=sf.read(R/'public/audio/voice-original.wav',always_2d=True); from math import gcd
g=gcd(sr,SR);v=resample_poly(v,SR//g,sr//g,axis=0);v=np.repeat(v.mean(axis=1,keepdims=True),2,axis=1);voice=np.zeros((N,2));voice[:min(len(v),N)]=v[:N];voice*=.86/max(np.max(abs(voice)),.0001)
music=np.zeros_like(voice);fx=np.zeros_like(voice);amb=np.zeros_like(voice)
def add(dst,start,w,pan=0):
 i=max(0,round(start*SR));n=min(len(w),N-i)
 if n>0:dst[i:i+n]+=w[:n,None]*np.array([np.sqrt((1-pan)/2),np.sqrt((1+pan)/2)])
def note(m,d,kind='bell'):
 t=np.arange(max(1,int(d*SR)))/SR;hz=440*2**((m-69)/12);x=2*np.pi*hz*t
 if kind=='bell':return (np.sin(x)+.25*np.sin(2.01*x)+.15*np.sin(3.01*x))*np.exp(-t*4)*np.minimum(t/.012,1)*np.minimum((d-t)/.08,1)
 if kind=='pad':return (np.sin(x)+.23*np.sin(x*2.001)+.22*np.sin(x*.997))*np.minimum(t/.25,1)*np.minimum((d-t)/.35,1)*(.8+.2*np.sin(t*3))
 if kind=='bass':return (np.sin(x)+.15*np.sin(x*2))*np.exp(-t*3)*np.minimum(t/.015,1)*np.minimum((d-t)/.1,1)
 return np.sin(x)*np.exp(-t*10)*np.minimum(t/.008,1)
def noise(d,lo,hi):
 w=rng.normal(0,1,int(d*SR));return sosfilt(butter(2,[lo,hi],btype='bandpass',fs=SR,output='sos'),w)
sections=[(0,8.25,102,[62,66,69,73],.045,'Wonder'),(8.25,21.95,118,[62,66,69,74],.052,'Joy'),(21.95,27.4,76,[50,53,57,60],.026,'Twist'),(27.4,42.9,100,[50,53,57,61],.047,'Cold pressure'),(42.9,50.55,108,[48,51,55,58],.049,'Food pressure'),(50.55,57.9,80,[55,59,62,66],.034,'Reflection'),(57.9,70.77,116,[62,66,69,74],.047,'Outro')]
for a,b,bpm,ch,amp,name in sections:
 beat=60/bpm; k=0
 while a+k*beat<b:
  t=a+k*beat;d=min(beat*1.6,b-t)
  if d>.03:add(music,t,note(ch[(k*3+k//4)%4]+12,d,'bell')*amp,(-1)**k*.32)
  if k%4==0:
   d=min(beat*4,b-t)
   if d>.03:
    for j,m in enumerate(ch[:3]):add(music,t,note(m,d,'pad')*amp*.26,(j-1)*.4)
  if name in ['Joy','Cold pressure','Food pressure','Outro'] and k%2==0:
   d=min(.3,b-t);add(music,t,note(ch[0]-12,d,'bass')*amp*.62);w=noise(d,100,2800);add(music,t,w*np.exp(-np.arange(len(w))/SR*20)*amp*.21,.1)
  k+=1
# Environmental noise, wind ramps, winter footsteps and scene accents.
for a,b,amp in [(0,21.95,.025),(21.95,42.9,.06),(42.9,57.9,.046),(57.9,70.75,.026)]:
 d=b-a;w=noise(d,120,2400);tt=np.arange(len(w))/SR;env=np.minimum(tt/.8,1)*np.minimum((d-tt)/.8,1);add(amb,a,w*env*amp*(.65+.35*np.sin(tt*.8)**2),-.28);add(amb,a,np.roll(w,311)*env*amp*.7,.32)
cues=[]
for j,s in enumerate(D['shots']):
 t=s['start']/30;kind=s['kind'];d=.42 if kind!='twist' else .9;tt=np.arange(int(d*SR))/SR;w=noise(d,300,6500)*np.sin(np.pi*tt/d)**2;add(fx,t,w*(.042 if kind!='twist' else .075),(-1)**j*.25);cues.append({'time':t,'kind':'cut sweep' if kind!='twist' else 'twist drop'})
 if kind in ['hook','monas','bali','palm','play','choice2','outro']:
  for i,m in enumerate([78,85,90]):add(fx,t+.04+i*.065,note(m,.38,'bell')*.047,(-1)**i*.4)
 if kind in ['play','playwide','road']:
  for i in range(4):
   w=noise(.14,250,4300);tt=np.arange(len(w))/SR;add(fx,t+.22+i*.43,w*np.exp(-tt*22)*.13,(-1)**i*.3)
 if kind=='twist':
  tt=np.arange(SR)/SR;add(fx,t,np.sin(2*np.pi*(65*tt-12*tt*tt))*np.exp(-tt*4)*.18)
# Dynamic voice-sensitive music attenuation, limited to 4 dB.
block=960;env=np.sqrt(np.mean(np.pad(voice[:,0],(0,(-N)%block)).reshape(-1,block)**2,axis=1));gain=1-.37*np.clip(env/.12,0,1);gain=np.interp(np.arange(N),np.arange(len(gain))*block,gain);music*=gain[:,None]*2.0;amb*=.8;fx*=.85
mix=voice+music+fx+amb;g=min(.92/max(np.max(abs(mix)),1e-6),1);mix*=g;voice*=g;music*=g;fx*=g;amb*=g
for name,a in [('master',mix),('voice-mixed',voice),('music',music),('sfx',fx),('ambience',amb)]:sf.write(R/f'public/audio/{name}.wav',a,SR,subtype='PCM_16')
(R/'data/audio-cues.json').write_text(json.dumps({'sections':[dict(start=a,end=b,bpm=c,mood=n) for a,b,c,_,_,n in sections],'sfx':cues,'sampleRate':SR,'samples':N},indent=2));print('seconds',N/SR,'peak',20*np.log10(abs(mix).max()),'music RMS',20*np.log10(np.sqrt(np.mean(music**2))),'voice RMS',20*np.log10(np.sqrt(np.mean(voice**2))))
