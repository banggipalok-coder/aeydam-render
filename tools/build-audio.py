"""Deterministic original procedural soundtrack. No downloaded samples or APIs.
Run from the project root: python tools/build-audio.py
Dependencies: numpy, scipy, soundfile, ffmpeg. Timeline frames are authoritative.
"""
from pathlib import Path
import json, hashlib, re, subprocess, math
import numpy as np
import scipy.signal as sig
import scipy.ndimage as ndi
import soundfile as sf
SR=48000; FPS=30
T=json.load(open('data/timeline.json')); N=T['durationInFrames']*SR//FPS
rng=np.random.default_rng(5072026)

def time(d): return np.arange(max(1,round(d*SR)),dtype=np.float64)/SR

def env(t,a=.008,r=.08): return np.minimum(1,t/max(a,1e-5))*np.clip((t[-1]-t)/max(r,1e-5),0,1)
def noise(t,lo,hi):
    x=rng.standard_normal(len(t)); sos=sig.butter(2,[lo,hi],btype='bandpass',fs=SR,output='sos'); y=sig.sosfilt(sos,x);return y/max(np.sqrt(np.mean(y*y)),1e-8)
def hz(n): return 440*2**((n-69)/12)
def sweep(t,a,b): return np.sin(2*np.pi*(a*t+(b-a)*t*t/(2*max(t[-1],1e-5))))
def stereo(x,pan=0):
    return np.column_stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)])
def put(buf,x,at,level=1,pan=0):
    k=round(at*SR); x=stereo(x,pan) if x.ndim==1 else x; a=max(k,0); b=min(N,k+len(x));
    if b>a:buf[a:b]+=x[a-k:b-k]*level

def note(n,d,kind):
    t=time(d); f=hz(n); p=2*np.pi*f*t
    if kind=='pluck': y=(np.sin(p)+.28*np.sin(2*p)+.1*np.sin(3*p))*np.exp(-5*t)
    elif kind=='bell': y=(np.sin(p)+.27*np.sin(2.01*p)*np.exp(-3*t)+.13*np.sin(3.99*p)*np.exp(-6*t))*np.exp(-2.9*t)
    elif kind=='keys': y=(np.sin(p)+.20*np.sin(2*p)+.07*np.sin(3*p))*np.exp(-1.7*t)
    elif kind=='pad': y=(np.sin(p+.10*np.sin(2*np.pi*4*t))+.19*np.sin(p*1.003)+.11*np.sin(2*p))*.65
    else: y=(np.sin(p)+.2*np.sin(2*p))*np.exp(-2.5*t)
    return y*env(t,.13 if kind=='pad' else .009,min(.22,d*.3))

# 7 independently arranged sections: original motif, no external composition.
# chords: root, third, fifth, seventh (MIDI). Transitions never time-stretch the VO.
sections=[
 (0,162,'Curiosity / reveal',108,[[60,64,67,71],[57,60,64,67]],'bell'),
 (162,708,'Domestic comedy',120,[[60,64,67,69],[65,69,72,76],[67,71,74,77],[57,60,64,67]],'pluck'),
 (708,1032,'Pregnancy montage',116,[[57,60,64,67],[53,57,60,64],[60,64,67,71],[55,59,62,65]],'keys'),
 (1032,1580,'World changes / sport',128,[[60,64,67,71],[65,69,72,76],[62,65,69,72],[67,71,74,77]],'pluck'),
 (1580,1794,'Anticipation',82,[[57,60,64,67],[53,57,60,64],[55,59,62,65]],'pad'),
 (1794,2384,'Birth / empathy',76,[[60,64,67,71],[57,60,64,67],[65,69,72,76],[67,71,74,77]],'keys'),
 (2384,2598,'Playful outro',112,[[60,64,67,69],[65,69,72,76],[67,71,74,77],[60,64,67,71]],'bell')]
music=np.zeros((N,2)); section_manifest=[]
for start,end,name,bpm,chords,kind in sections:
    a=start*SR//FPS;b=end*SR//FPS; d=(b-a)/SR; beat=60/bpm; tmp=np.zeros((b-a,2))
    def mput(x,at,amp,pan=0):
        k=round(at*SR); l=min(len(x),len(tmp)-k)
        if l>0:tmp[k:k+l]+=stereo(x[:l],pan)*amp
    for bar in range(math.ceil(d/(4*beat))):
        off=bar*4*beat; c=chords[bar%len(chords)]
        if kind in ('pad','keys'):
            for i,n in enumerate(c[:3]):mput(note(n,4*beat,'pad'),off,.018,(-.45+i*.45))
        for j in range(4):
            x=off+j*beat
            if j in (0,2):mput(note(c[0]-12,beat*1.2,'bass'),x,.047 if kind!='pad' else .028)
            if kind!='pad':
                order=[0,2,1,3]; nn=c[order[j]]+(12 if j in (1,3) else 0)
                mput(note(nn,beat*1.4,kind),x,.044,-.22 if j%2==0 else .22)
                if kind=='pluck':mput(note(c[(j+1)%4]+12,beat*.55,'pluck'),x+beat*.5,.024,.35)
            if kind=='pluck':
                t=time(.10);mput(noise(t,3500,9000)*np.exp(-42*t)*env(t,.001,.02),x+beat*.5,.013,.42)
                if j in (0,2):
                    t=time(.18);mput(sweep(t,95,40)*np.exp(-20*t)*env(t,.003,.04),x,.039)
    # Soft stereo room reflection, fades protect editorial transitions.
    delay=int(.095*SR);tmp[delay:]+=tmp[:-delay,::-1]*.10
    f=np.minimum(1,np.arange(len(tmp))/max(1,int(.14*SR)))*np.minimum(1,np.arange(len(tmp))[::-1]/max(1,int(.26*SR)))
    if start==1794: # space for first baby reveal; score enters gently
        f*=np.clip((np.arange(len(tmp))/SR-.6)/1.3,0,1)
    music[a:b]+=tmp*f[:,None]
    section_manifest.append(dict(startFrame=start,endFrame=end,name=name,bpm=bpm,instrument=kind,chords=chords))

# Reconcile graphic cue replacements with action events, leaving gait cues intact.
actions=json.load(open('data/action-cues-P04.json'))['events']; graphics=json.load(open('data/graphics-cues-P06.json'))['events']
replace={('S01','test_reveal_sting'),('S09','calendar_flip_start'),('S09','calendar_flip_end'),('S17','phone_notification'),('S17','comedy_reaction'),('S19','exercise_accent')}
removed=[e for e in actions if (e['shot'],e['type']) in replace]
events=[dict(e,origin='P04') for e in actions if (e['shot'],e['type']) not in replace]+[dict(e,origin='P06') for e in graphics]
for shot,frame,typ in [('S02',102,'belly_reveal'),('S05',337,'water_trickle'),('S08',630,'mango_shimmer'),('S14',1035,'scene_swish'),('S22',1770,'tension_heartbeat')]:
    events.append(dict(shot=shot,frame=frame,type=typ,origin='P07 editorial addition',actor=None))
events.sort(key=lambda e:e['frame'])

def sfx(kind):
    # Each family uses a physically motivated synthetic texture and individual seeded variation.
    if kind.startswith('footstep'):
        t=time(rng.uniform(.11,.18)); tile=kind.endswith('tile'); y=(.64*sweep(t,125,48)*np.exp(-25*t)+.22*noise(t,700,4300 if tile else 2100)*np.exp(-26*t)); return y*env(t,.003,.025),.073 if tile else .059
    if kind in ('bed_rustle_adam','bed_rustle_wife','bed_shift','blanket_rustle','pillow_shift','fabric_pull','hand_hold_fabric'):
        d=.46 if kind=='fabric_pull' else .32;t=time(d); y=noise(t,220,2800)*(.45+.55*np.sin(2*np.pi*(4.7+rng.random())*t)**2)*env(t,.035,.12);return y,.022 if kind=='hand_hold_fabric' else .036
    if kind in ('cup_lift','sink_contact','workshop_tool_clink'):
        t=time(.28);freqs={'cup_lift':[1420,2310,3070],'sink_contact':[370,940,1640],'workshop_tool_clink':[730,1850,2930]}[kind]; y=sum(np.sin(2*np.pi*f*t)*np.exp(-(12+i*8)*t)/(i+1) for i,f in enumerate(freqs));return y*env(t,.002,.07),.070
    if kind in ('nausea_recoil','soft_gag_non_graphic'):
        t=time(.38); y=.68*sweep(t,275,105)*(.4+.6*np.sin(2*np.pi*8*t)**2)+.12*noise(t,180,1100);return y*env(t,.025,.10),.037
    if kind in ('calendar_flip','calendar_final_tick'):
        t=time(.18);return (.35*noise(t,550,4600)+.4*sweep(t,1100,370))*env(t,.002,.10),.037
    if kind in ('chair_creak','stand_finish'):
        t=time(.41);return (sweep(t,140,245)*.5+noise(t,100,1000)*.12)*env(t,.06,.13),.043
    if kind.startswith('chat_ping') or kind=='phone_notification':
        n={'chat_ping_1':76,'chat_ping_2':79,'chat_ping_3':81}.get(kind,74);t=time(.28);return (.65*note(n,.28,'bell')+.35*note(n+7,.28,'bell')),.075
    if kind in ('ball_bounce',):
        t=time(.24);return (.8*sweep(t,155,55)*np.exp(-19*t)+.18*noise(t,170,1400)*np.exp(-27*t))*env(t,.003,.04),.115
    if kind=='whistle':
        t=time(.34);return (np.sin(2*np.pi*1700*t+.8*np.sin(2*np.pi*12*t))+.12*np.sin(2*np.pi*3400*t))*env(t,.025,.08),.045
    if kind in ('pov_whoosh','scene_swish'):
        t=time(.40);return (.65*noise(t,350,5500)+.18*sweep(t,330,940))*env(t,.14,.13),.029
    if kind=='water_trickle':
        t=time(.65);return noise(t,700,6400)*env(t,.10,.16)*(.65+.35*np.sin(2*np.pi*12*t)**2),.016
    if kind in ('tension_accent','tension_heartbeat'):
        t=time(.68);y=np.zeros_like(t)
        for off in (0,.17):
            k=int(off*SR);tt=t[:len(t)-k];y[k:]+=sweep(tt,73,42)*np.exp(-18*tt)*env(tt,.01,.04)
        return y,.092
    if kind=='baby_cry':
        # Stylized synthetic vocal-like cry, not a recording of a real baby.
        t=time(1.55);f=465+140*np.sin(2*np.pi*.64*t)+22*np.sin(2*np.pi*6*t);p=2*np.pi*np.cumsum(f)/SR
        y=sum(np.sin(h*p)/h**1.25 for h in range(1,7));amp=(.62+.38*np.sin(2*np.pi*1.7*t)**2)*env(t,.13,.32);return y*amp,.080
    if kind in ('mango_shimmer','test_reveal_sting','senam_reveal'):
        d=.46;t=time(d);y=np.zeros_like(t)
        for j,n in enumerate([72,76,79]):
            k=int(j*.065*SR);y[k:]+=note(n,(len(t)-k)/SR,'bell')[:len(t)-k]*.42
        return y,.088 if kind=='test_reveal_sting' else .058
    if kind in ('comic_pov_pluck','belly_reveal','comedy_sting','cta_soft_pop','outro_accent'):
        t=time(.23);return (.55*sweep(t,540,180)+.35*note(72,.23,'pluck'))*env(t,.005,.07),.065
    raise ValueError('unimplemented effect '+kind)

fx=np.zeros_like(music); cue_manifest=[]; shots={s['id']:s for s in T['shots']}
for e in events:
    frame=e['frame'];s=shots[e['shot']]; assert s['startFrame']<=frame<s['endFrame']
    x,amp=sfx(e['type']); actor=e.get('actor') or ''; pan=(-.25 if actor.startswith('adam') else .25 if actor.startswith('wife') else float(rng.uniform(-.25,.25)))
    if actor.startswith('wife') or actor.startswith('clinician'):amp*=.67
    # No sound spills beyond the final frame; preserve tails elsewhere for natural cuts.
    if frame*1600+len(x)>N:
        x=x[:N-frame*1600];x*=env(np.arange(len(x))/SR,.002,.04)
    put(fx,x,frame/FPS,amp,pan)
    cue_manifest.append(dict(shot=e['shot'],frame=frame,seconds=frame/FPS,type=e['type'],origin=e['origin'],actor=e.get('actor'),gain=amp,pan=pan,durationSeconds=len(x)/SR))

# 15 location-specific ambience profiles; contiguous repeated locations share bed.
amb=np.zeros_like(music); amb_manifest=[]
profiles={'rumah-pagi':(150,1700,.012,'birds'),'teras-rumah':(250,4200,.017,'birds'),'kamar-mandi':(120,2300,.010,'room'),'kamar-tengah-malam':(180,3600,.010,'crickets'),'pasar-subuh':(180,2300,.020,'market'),'ruang-ganti':(130,1500,.010,'room'),'ruang-keluarga':(100,1600,.011,'room'),'jalan-kampung':(100,2700,.017,'birds'),'bengkel-motor':(90,1500,.019,'motor'),'warung-kopi':(180,2200,.017,'market'),'lapangan-futsal':(120,1800,.017,'arena'),'rumah-sore':(110,1700,.011,'room'),'koridor-bersalin':(90,1300,.011,'vent'),'ruang-bersalin':(90,1600,.009,'vent'),'teras-senja':(160,3800,.013,'crickets')}
groups=[]
for s in T['shots']:
    if groups and groups[-1][2]==s['location']:groups[-1][1]=s['endFrame']
    else:groups.append([s['startFrame'],s['endFrame'],s['location']])
for a,b,loc in groups:
    d=(b-a)/FPS;t=time(d);lo,hi,amp,style=profiles[loc]; y=noise(t,lo,hi)*.24
    if style in ('market','arena'):y*=.75+.25*np.sin(2*np.pi*.5*t);y+=.08*noise(t,300,950)*np.sin(2*np.pi*1.1*t)**2
    if style in ('vent','motor'):y+=.12*np.sin(2*np.pi*(57 if style=='motor' else 96)*t)
    if style in ('birds','crickets'):
        for off in np.arange(.45,d-.15,1.7 if style=='birds' else .65):
            tt=time(.18 if style=='birds' else .09);k=int(off*SR);l=min(len(tt),len(y)-k);y[k:k+l]+=.19*sweep(tt[:l],1600 if style=='birds' else 3600,2400 if style=='birds' else 4100)*env(tt[:l],.01,.04)
    y*=env(t,.16,.24);put(amb,y,a/FPS,amp,-.13 if a%2 else .12)
    amb_manifest.append(dict(startFrame=a,endFrame=b,location=loc,style=style,gain=amp))

# VO-first mix: high pass, block-RMS compressor, smooth gain, lookahead ducking.
vo,sr=sf.read('public/audio/voice-original.wav');assert sr==24000 and len(vo)==N//2
v=sig.resample_poly(vo,2,1);v=sig.sosfilt(sig.butter(2,75,btype='highpass',fs=SR,output='sos'),v)
block=960; rms=np.sqrt(np.mean(np.pad(v,(0,(-len(v))%block)).reshape(-1,block)**2,axis=1)+1e-12); db=20*np.log10(rms)
centers=np.arange(len(rms))*block+block/2
comp=np.minimum(0,(-19-db)*.54); comp=ndi.gaussian_filter1d(comp,1.5); vg=np.interp(np.arange(N),centers,10**(comp/20));v*=vg*1.48
voice=np.column_stack([v,v]); activity=np.clip((db+43)/19,0,1);activity=ndi.maximum_filter1d(activity,size=9);activity=ndi.gaussian_filter1d(activity,3)
duck=np.interp(np.arange(N),centers,activity);music*=10**(-5.0*duck[:,None]/20);fx*=10**(-1.8*duck[:,None]/20);amb*=10**(-3*duck[:,None]/20)
# Global score bus lift, then linked peak envelope across every stem.
music*=1.65;fx*=2.05;amb*=2.1
stems=[voice,music,fx,amb]

def measure(path):
    r=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(path),'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True,check=True).stderr
    return dict(lufs=float(re.findall(r'\bI:\s*(-?[\d.]+) LUFS',r)[-1]),truePeakDbtp=float(re.findall(r'Peak:\s*(-?[\d.]+) dBFS',r)[-1]))
def balance(gain):
    raw=sum(stems)*gain; peaks=np.max(np.abs(raw),axis=1); p=np.max(np.pad(peaks,(0,(-len(peaks))%240)).reshape(-1,240),axis=1)
    p=ndi.maximum_filter1d(p,size=15); ctrl=np.minimum(1,.82/np.maximum(p,1e-10));ctrl=ndi.minimum_filter1d(ctrl,size=5);ctrl=ndi.gaussian_filter1d(ctrl,1.4)
    return gain*np.interp(np.arange(N),np.arange(len(ctrl))*240+120,ctrl)
path=Path('public/audio/master-P07.wav');gain=1.0
for _ in range(3):
    g=balance(gain);sf.write(path,sum(stems)*g[:,None],SR,subtype='PCM_24');m=measure(path);gain*=10**((-15.2-m['lufs'])/20)
# Keep true peak below -1 dBTP, with margin.
g=balance(gain);sf.write(path,sum(stems)*g[:,None],SR,subtype='PCM_24');m=measure(path)
if m['truePeakDbtp']> -1.2:g*=10**((-1.2-m['truePeakDbtp'])/20)
for name,x in zip(['voice','music','sfx','ambience'],stems):sf.write('audio/stems/'+name+'.flac',x*g[:,None],SR,subtype='PCM_24')
sf.write(path,sum(stems)*g[:,None],SR,subtype='PCM_24');m=measure(path)
manifest=dict(status='procedural original audio; review alignment and subjective timbre',sampleRate=SR,fps=FPS,durationFrames=T['durationInFrames'],sections=section_manifest,events=cue_manifest,removedDuplicateCues=removed,ambience=amb_manifest,mix=dict(musicDuckingMaxDb=5,sfxDuckingMaxDb=1.8,ambienceDuckingMaxDb=3,voiceHighPassHz=75,**m),note='All sounds synthesized. Baby cry is a stylized synthetic vocal cue, not a real recording. No externally licensed recordings. Timing follows authored frame cues, not forced speech alignment.')
Path('data/audio-cues-P07.json').write_text(json.dumps(manifest,indent=2));print(json.dumps(dict(events=len(events),removed=len(removed),sections=len(sections),ambience=len(groups),**m),indent=2))
