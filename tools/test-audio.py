import json, hashlib, re, subprocess
from pathlib import Path
import numpy as np
import soundfile as sf
T=json.load(open('data/timeline.json'));A=json.load(open('data/audio-cues-P07.json'));N=T['durationInFrames']*1600
master,sr=sf.read('public/audio/master-P07.wav');assert sr==48000 and master.shape==(N,2) and np.isfinite(master).all()
assert hashlib.sha256(Path('public/audio/voice-original.wav').read_bytes()).hexdigest()==T['voiceSha256']
sumstems=np.zeros_like(master); stemstats={}
for name in ['voice','music','sfx','ambience']:
    x,s=sf.read('audio/stems/'+name+'.flac');assert s==sr and x.shape==master.shape and np.isfinite(x).all();sumstems+=x
    stemstats[name]={'rmsDbfs':float(20*np.log10(np.sqrt(np.mean(x*x)))),'peakDbfs':float(20*np.log10(np.max(np.abs(x))))}
    assert np.any(x)
err=float(np.max(np.abs(sumstems-master)));assert err<=4/2**23
shots={s['id']:s for s in T['shots']};keys=set()
for e in A['events']:
    s=shots[e['shot']];assert s['startFrame']<=e['frame']<s['endFrame'];assert 0<=e['frame'] and e['frame']*1600+round(e['durationSeconds']*sr)<=N
    k=(e['frame'],e['type'],e['actor']);assert k not in keys;keys.add(k)
for k in ('sections','ambience'):
    ss=A[k];assert ss[0]['startFrame']==0 and ss[-1]['endFrame']==T['durationInFrames'];assert all(x['endFrame']==y['startFrame'] for x,y in zip(ss,ss[1:]))
assert len(A['events'])==len(json.load(open('data/action-cues-P04.json'))['events'])+len(json.load(open('data/graphics-cues-P06.json'))['events'])-len(A['removedDuplicateCues'])+5
r=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i','public/audio/master-P07.wav','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True,check=True).stderr
lufs=float(re.findall(r'\bI:\s*(-?[\d.]+) LUFS',r)[-1]);tp=float(re.findall(r'Peak:\s*(-?[\d.]+) dBFS',r)[-1]);assert -16<=lufs<=-14 and tp<=-1
clipped=int(np.count_nonzero(np.abs(master)>=1-1/2**23));assert clipped==0
report=dict(status='PASS',frames=T['durationInFrames'],samplesPerChannel=N,seconds=N/sr,sampleRate=sr,channels=2,originalAudioHash='PASS',lufs=lufs,truePeakDbtp=tp,clippedSamples=clipped,maxStemSumError=err,events=len(A['events']),duplicateReplacements=len(A['removedDuplicateCues']),scoreSections=len(A['sections']),ambienceSections=len(A['ambience']),stems=stemstats,scope='technical validation; no subjective listening score or forced speech alignment; full Remotion render NOT RUN')
Path('test-results-P07.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
