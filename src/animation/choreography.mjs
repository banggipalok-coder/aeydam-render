// P04: frame-pure actions, no state accumulated from previous frames.
// Iteration EP05 (Adam): natural gait, segmented wake/restless acting,
// varied exercise, baby-reveal handover, anti-identical-loop gestures.
import {frameState} from '../characters/choreography.mjs';
import {carryBundle,cradleTargets,bundlePoint} from '../characters/cradle.mjs';
import {actorState,clamp,smooth,mix,add,sub,mul,localPoint} from '../characters/rig.mjs';
const tau=2*Math.PI;
const wave=(x)=>Math.sin(tau*x);
const frac=(x)=>x-Math.floor(x);
const step=(p,a,b)=>smooth((p-a)/(b-a));
// Keyframe track over t in [0,1]; flat segments = deliberate pauses (anti loop).
function keys(t,pts){
 if(t<=pts[0][0])return pts[0][1];
 for(let i=1;i<pts.length;i++){if(t<=pts[i][0]){const [t0,v0]=pts[i-1],[t1,v1]=pts[i];return mix(v0,v1,smooth((t-t0)/(t1-t0)));}}
 return pts[pts.length-1][1];
}
// Non-periodic-feeling idle: two incommensurate frequencies, never repeats
// exactly inside a shot, so gestures stop reading as one identical cycle.
const drift=(p,seed=0)=>.62*wave(p+seed)+.38*wave(2.618*p+seed*1.73+.31);
const bump=(p,a,b,c,d)=>step(p,a,b)*(1-step(p,c,d));
const pose=(a,patch)=>{const q=actorState({...a,...patch});return {...q,prop:patch.prop===undefined?a.prop:patch.prop,seat:patch.seat??a.seat,mode:patch.mode??a.mode,rotation:patch.rotation??a.rotation??0,rootOffset:patch.rootOffset??a.rootOffset??[0,0,0]};};
// Hand goals relative to the recalculated shoulder, bounded by the fixed rig lengths.
function arms(a,offsets,patch={}){let q=pose(a,patch);return pose(q,{hands:q.shoulders.map((s,i)=>add(s,offsets[i]))});}
// Reach toward stage-space targets (null = keep authored hand). Targets are
// clamped to reachable arm length so IK error stays ~0 while the hand still
// stretches toward the goal (baby bundle, partner, blanket edge).
function reach(a,patch,targets){
 let q=pose(a,patch);
 const hands=q.hands.map((h,i)=>{
  if(!targets[i])return h;
  let local=localPoint(q,targets[i]);
  const v=sub(local,q.shoulders[i]),d=Math.hypot(...v),max=184;
  if(d>max)local=add(q.shoulders[i],mul(v,max/d));
  return local;
 });
 return pose(q,{hands});
}
// Replace only the free hand(s); joined hands keep authored local targets so
// shared-hand contact in S20/S22/S26 stays exact.
function freeHands(a,patch,offsets){
 let q=pose(a,patch);
 const hands=q.hands.map((h,i)=>offsets[i]?add(q.shoulders[i],offsets[i]):h);
 return pose(q,{hands});
}

// Absolute local hand targets, clamped to reachable arm length (IK-safe).
function localHands(a,patch,targets){
 let q=pose(a,patch);
 const hands=targets.map((tg,i)=>{
  const v=sub(tg,q.shoulders[i]),d=Math.hypot(...v);
  return d>184?add(q.shoulders[i],mul(v,184/d)):tg;
 });
 return pose(q,{hands});
}

/* ---------------- gait ----------------
   One cycle = two steps. Stance foot travels LINEARLY from heel-strike
   (+stride) to toe-off (-stride): constant stance speed, matched to root
   travel speed so the planted foot does not slide:
     stanceSpeed(units/s) = 2*stride / (stanceFrac/cycles)
     rootSpeed(units/s)   = travel(m)/duration(s) * 345 units/m (655u=1.9m)
   => stride = rootSpeed * stanceFrac / (2*cycles).
   Run stance 0.37 < 0.5 gives a real flight phase (both feet off ground).
   Swing foot: knee-drive lift peaking early-mid swing, overshoot past the
   strike point then retract, so contact is not a forward slap. */
const UNITS_PER_M=345;
function gaitFeet(phase,{run=false,stride=44,lift=30}={}){
 const stance=run?.30:.62; // sprint stance .30 => flight .20 of every half-cycle
 return [0,.5].map((d,i)=>{
  const q=frac(phase+d);let x,y;
  if(q<stance){
   const t=q/stance;
   x=mix(stride,-stride,t); // linear: planted foot, constant speed
   // heel plant then toe-off roll (ankle rises at the very end of stance)
   y=-24-(t<.12?7*(1-t/.12):0)-(t>.82?13*smooth((t-.82)/.18):0);
  }else if(run){
   // Sprint swing: heel tucks up fast under the hip, knee drives high and
   // early, shin overshoots then retracts so contact lands under the body.
   const t=(q-stance)/(1-stance);
   x=keys(t,[[0,-stride],[.26,-stride*.16],[.52,stride*.62],[.80,stride*1.22],[1,stride]]);
   y=-24-keys(t,[[0,16],[.16,lift*.80],[.38,lift],[.70,lift*.55],[.9,12],[1,7]]);
  }else{
   const t=(q-stance)/(1-stance);
   x=keys(t,[[0,-stride],[.32,-stride*.30],[.58,stride*.55],[.82,stride*1.14],[1,stride]]);
   y=-24-keys(t,[[0,13],[.18,lift*.62],[.42,lift],[.72,lift*.52],[.9,10],[1,7]]);
  }
  return [x+(i?4:-4),y]; // slight depth separation of far/near foot
 });
}
// Arm swing opposite the same-side leg, elbow bent: hand rises to chest
// height in front, drops to the hip behind (never a straight pendulum).
// Sprint drive is bigger: fist pumps to cheek/chest height in front and
// drives well behind the hip, elbows locked near 90deg.
// Front gait for walking toward/away from camera (street S14, corridor
// S21, family S25): feet stay under their own hips, alternate lift with a
// small lateral sway, shoes toe-to-camera. The old depthTravel walk reused
// the PROFILE gait (feet crossing sideways, squat knees) under a 3/4 torso
// and front head -- Adam: "masih agak menyamping apalagi bapak-bapak di
// jalan". One consistent orientation: front head/torso/legs/arms.
export function frontGaitFeet(phase,{wide=47,lift=34}={}){
 return [0,.5].map((d,i)=>{
  const q=frac(phase+d),swing=q>=.5;
  const t=swing?(q-.5)/.5:q/.5;
  const liftY=swing?lift*Math.sin(Math.PI*t):0;
  const sway=(i?1:-1)*7*Math.sin(tau*phase)+(swing?5*Math.sin(Math.PI*t)*(i?1:-1):0);
  return [(i?wide:-wide)+sway,-24-liftY];
 });
}
function frontArmSwing(phase){
 return [0,1].map(i=>{
  const s=(i?1:-1)*Math.cos(tau*phase); // opposite same-side leg
  return [(i?62:-62)+(i?1:-1)*6*s,148-26*Math.max(0,s)+8*Math.max(0,-s)];
 });
}
function armSwing(phase,run){
 return [0,1].map(i=>{
  const s=(i?1:-1)*Math.cos(tau*phase); // leg0 fwd at phase 0 => arm0 back
  const fwd=run?80:44,back=run?64:36,base=run?144:152,rise=run?82:30;
  return [s>=0?fwd*s:back*s,base-rise*Math.max(0,s)+6*Math.max(0,-s)];
 });
}
function walk(a,f,p,{run=false,direction=1,travel=1.2,depthTravel=0,offset=0,duration=90,stride:strideOverride,expression}={}){
 const cycles=run?1.62:.92; // cycles/s (sprint ~194 steps/min, walk 110)
 const phase=f/30*cycles+offset;
 const stance=run?.30:.62;
 const rootSpeed=Math.hypot(travel,depthTravel)/(duration/30); // m/s
 // Clamp bounds wide enough that sprint stride is never clamped: stance
 // foot speed then equals root speed exactly (measurable anti-sliding).
 const stride=strideOverride??clamp(rootSpeed*UNITS_PER_M*stance/(2*cycles),run?30:24,run?72:52);
 const feet=gaitFeet(phase,{run,stride,lift:run?74:30});
 const peakF=run?.40:.25,bobF=-(run?8:4.5)*Math.cos(2*tau*(phase-peakF));
 if(depthTravel&&!run){
  // Toward/away from camera: front orientation throughout (see above).
  return arms(a,frontArmSwing(phase),{
   view:'front',facing:1,
   hip:[6*Math.sin(tau*phase),-214+bobF],
   lean:2+1.2*Math.cos(2*tau*(phase-peakF)),
   headTilt:-2*Math.sin(tau*phase),
   feet:frontGaitFeet(phase,{wide:47,lift:36}),
   look:[direction*1.5,0],
   ...(expression?{expression}:{}),
   rootOffset:[direction*travel*(p-.5),0,depthTravel*(p-.5)],
   mode:'walk',
  });
 }
 // Vertical bob 2x per cycle. Walk: highest mid-stance (vault), lowest at
 // double support/contact. Sprint: lowest mid-stance, highest in flight
 // (flight spans phase .30-.50 and .80-1.00, peak ~.40/.90).
 const peak=run?.40:.25,bobAmp=run?8:4.5;
 const bob=-bobAmp*Math.cos(2*tau*(phase-peak)); // +y = lower
 const leanBase=run?21:8;
 const leanOsc=(run?3.2:1.4)*Math.cos(2*tau*(phase-peak))+1.6*Math.sin(tau*phase);
 return arms(a,armSwing(phase,run),{
  view:depthTravel?'threequarter':'side',facing:direction,
  hip:[(run?7:5)*Math.sin(tau*phase-.6),(run?-205:-213)+bob], // pelvis sway + bob; tall hip = no squat-run
  lean:leanBase+leanOsc,
  headTilt:-leanOsc-(run?7:2), // head stabilised against torso oscillation
  ...(run?{gestures:['grip','grip']}:{}), // sprint fists, not open jog hands
  feet,armBend:[1,1], // elbows point back in profile
  look:[direction*(depthTravel?3:4),0], // gaze along travel (no side head asset for wife)
  ...(expression?{expression}:{}),
  rootOffset:[direction*travel*(p-.5),0,depthTravel*(p-.5)],
  mode:run?'run':'walk',
 });
}
// Small stepping feet for actors who translate by x (baby reveal, approach):
// lift only while the move envelope is active, planted otherwise.
function stepFeet(p,cycles,envelope,{wide=48,lift=30}={}){
 const s=Math.sin(tau*p*cycles);
 return [[-wide+16*s,-24-lift*envelope*Math.max(0,Math.cos(tau*p*cycles))],
         [wide-16*s,-24-lift*envelope*Math.max(0,-Math.cos(tau*p*cycles))]];
}

/* ---------------- S06 segmented wake ----------------
   Not a rigid rotation: head/shoulders lift first, then prop on one arm,
   torso follows, support arm releases, legs swing down one at a time.
   Whole-body rotation is only -14deg at the start (torso lean does the
   lying), both sleepers head-left (no more head-to-feet). Night blocking
   anchors the hip on the mattress, so hip travel is expressed through
   lean/feet/hands rather than screen translation. */
function wake(a,p,{delay=0,support=0,finalLean=6,expr='worried',lookX=3}={}){
 const q=clamp((p-delay)/(1-delay));
 const head=step(q,.06,.24),prop=step(q,.19,.44),rise=step(q,.38,.76),release=step(q,.55,.86);
 // One orientation, one body axis, from left-side lying to seated. No
 // front-facing torso hidden under a side-facing head; pelvis stays on bed.
 const lean=-69+12*head+19*prop+(finalLean+38)*rise;
 const headTilt=9+9*head-20*rise+1.1*drift(p,delay*3);
 const hipY=mix(-145,-132,rise)+1.1*Math.sin(p*18+delay*9)*(1-rise);
 const legA=step(q,.44,.78),legB=step(q,.58,.90);
 const foot=(t,from,to)=>[mix(from[0],to[0],t),mix(from[1],to[1],t)-22*Math.sin(Math.PI*t)];
 const feet=[foot(legA,[118,-115],[28,-34]),foot(legB,[150,-102],[65,-28])];
 const supportX=mix(mix(-174,-100,prop),-25,release),supportY=mix(mix(-137,-145,prop),-90,release);
 const bellyX=mix(-42,45,rise),bellyY=mix(-162,-105,rise);
 const hands=support===0?[[supportX,supportY],[bellyX,bellyY]]:[[bellyX,bellyY],[supportX,supportY]];
 return localHands(a,{rotation:0,footwear:'sock',view:'side',facing:1,seat:true,
  hip:[0,hipY],lean,headTilt,feet,armBend:[1,1],
  blink:mix(.94,a.blink,head),expression:q<.10?'neutral':expr,look:[lookX*rise,1-rise],
  gestures:support===0?['support','relaxed']:['relaxed','support'],
  handAngle:support===0?[mix(-12,4,release),null]:[null,mix(-12,4,release)],
 },hands);
}

/* ---------------- S11 restless sleep ----------------
   Beat tracks with pauses, not a continuous sine: shoulders roll first,
   hips follow late (twist), knees bend alternately, hands trade pillow /
   belly, head turns against the roll, brief glance, then settle. */
function restless(a,p){
 const lean=keys(p,[[0,-72],[.18,-72],[.34,-51],[.48,-54],[.62,-72],[.78,-70],[.92,-61],[1,-64]]);
 const rotation=0;
 const headTilt=keys(p,[[0,9],[.2,11],[.36,4],[.5,6],[.66,12],[.82,10],[1,7]]);
 const feet=[
  [keys(p,[[0,80],[.3,52],[.55,88],[.8,58],[1,70]]),keys(p,[[0,-96],[.3,-128],[.55,-92],[.8,-122],[1,-108]])],
  [keys(p,[[0,128],[.3,132],[.55,96],[.8,126],[1,116]]),keys(p,[[0,-108],[.3,-100],[.55,-126],[.8,-104],[1,-112]])],
 ];
 const hands=[
  [keys(p,[[0,-198],[.3,-214],[.55,-72],[.8,-196],[1,-150]]),keys(p,[[0,-126],[.3,-108],[.55,-182],[.8,-120],[1,-140]])],
  [keys(p,[[0,-96],[.3,-64],[.5,-80],[.68,-186],[.82,-92],[1,-120]]),keys(p,[[0,-136],[.3,-186],[.5,-170],[.68,-114],[.82,-140],[1,-146]])],
 ];
 return localHands(a,{
  rotation,footwear:'sock',view:'side',facing:1,seat:true,
  hip:[0,-146+1.5*Math.sin(p*20)],lean:lean+1.2*drift(p,.7),headTilt,feet,
  blink:keys(p,[[0,.9],[.45,.9],[.55,.15],[.65,.85],[1,.8]]),
  expression:'worried',
  look:[keys(p,[[0,0],[.5,3],[.62,-3],[1,0]]),1],
  gestures:['open','relaxed'],
 },hands);
}

/* ---------------- exercise variants ----------------
   v0 step-touch, v1 knee-lift march, v2 sway + alternating reach,
   v3 instructor (bigger, symmetric arms, leads). Phase/tempo differ per
   participant so the class never moves as one identical gesture. */
export function exercise(a,sec,offset=0,variant=0){
 const freq=[.62,.55,.70,.60][variant];
 const q=frac(sec*freq+offset),s=Math.sin(tau*q);
 let feet,offsets,hipY,lean;
 if(variant===1){ // knee lift: foot drives up in front, arms swing opposite
  const up0=Math.max(0,s),up1=Math.max(0,-s);
  feet=[[-52+34*up0,-24-80*up0],[52-34*up1,-24-80*up1]];
  offsets=[[58*Math.cos(tau*q),150-56*Math.max(0,Math.cos(tau*q))],
           [-58*Math.cos(tau*q),150-56*Math.max(0,-Math.cos(tau*q))]];
  hipY=-204+7*Math.abs(Math.cos(tau*q));lean=6*s;
 }else if(variant===2){ // sway, heel lifts, one arm reaches up at a time
  feet=[[-68,-24-16*Math.max(0,-s)],[68,-24-16*Math.max(0,s)]];
  offsets=[[-72-14*Math.max(0,s),118-118*Math.max(0,s)],
           [72+14*Math.max(0,-s),118-118*Math.max(0,-s)]];
  hipY=-202+5*Math.abs(s);lean=9*s;
 }else{ // step-touch (v0) / instructor (v3, wider + both arms)
  const wide=variant===3?98:92;
  const o0=clamp(s*1.5,0,1),o1=clamp(-s*1.5,0,1);
  const lift0=q<.5?22*Math.abs(Math.sin(2*tau*q)):0;
  const lift1=q>=.5?22*Math.abs(Math.sin(2*tau*q)):0;
  feet=[[-52-(wide-52)*o0,-24-lift0],[52+(wide-52)*o1,-24-lift1]];
  if(variant===3){
   const up=.5+.5*Math.sin(tau*q-Math.PI/2);
   offsets=[[-80,104-122*up],[80,104-122*up]];
  }else{
   offsets=[[-66-26*o1,116-78*o1],[66+26*o0,116-78*o0]];
  }
  hipY=-203+8*Math.abs(s);lean=(variant===3?4:7)*s;
 }
 return arms(a,offsets,{
  outfit:'sport',hip:[variant===2?13*s:5*s,hipY],feet,lean,
  headTilt:-5*s+2*drift(sec*.23,offset),expression:variant===3?'laugh':'happy',
  gestures:['open','open'],
 });
}

function rawAnimationState(t,f){
 let s=frameState(t,f),p=s.phase,id=s.shot.id;
 let as=s.actors.map(a=>({...a,rotation:0,rootOffset:[0,0,0]}));
 const a=as[0],u=f-s.shot.startFrame,dur=s.shot.endFrame-s.shot.startFrame;
 let baby=s.baby;
 switch(id){
 case 'S01':{
  // Test-pack reveal: Adam's holding hand (prop hand 1) GRIPS the pack and
  // lifts it in a small arc to in front of his chest, tilting as it rises
  // (x drifts across the body), then holds it up with a tiny tremble.
  // Free hand opens toward his wife ("ini?"); wife: one hand flies to her
  // chest then mouth in shock, the other hangs down — no hands-on-hips.
  const q=step(p,.12,.48),hold=step(p,.48,.62);
  as[0]=arms(a,[
   [mix(-8,36,q)+3*drift(p,.3),mix(160,106,q)+4*drift(p,.6)], // open palm up, questioning
   [mix(-16,-48,q)+5*hold+1.6*drift(p*2.2,.15),mix(128,76,q)-7*hold+1.6*drift(p*2.2,.7)], // grip, raised to chest
  ],{expression:p<.23?'thinking':'surprised',headTilt:mix(11,-8,q)+2*drift(p,.45),lean:3*q,
     look:[mix(1,-2,q),2],gestures:['open','grip']});
  const shock=step(p,.30,.52),mouth=step(p,.52,.68)*(1-step(p,.86,1));
  as[1]=arms(as[1],[
   [mix(-14,54,shock)+4*mouth,mix(162,-34,shock)-72*mouth], // chest -> mouth, shocked
   [20+5*drift(p,.25),168+4*drift(p,.7)], // hangs down, slight sway
  ],{view:'front',facing:-1,headTilt:6-2*drift(p,.5),lean:2*shock,expression:p<.3?'happy':'surprised',
     look:[-3,1],gestures:['open','relaxed']});
  break;}
 case 'S02':{
  // Adam still grips the test pack up at chest height (small lift/tilt
  // following the reveal) while his free hand cradles his belly; wife
  // reaches one open hand toward the pack, other hand clutched to chest.
  const lift=step(p,.08,.42),settle=step(p,.7,.95);
  as[0]=arms(a,[
   [32+5*drift(p,.2),134+5*drift(p,.55)], // belly cradle, slow rub arc
   [-28+5*lift-3*settle+1.5*drift(p*1.8,.8),60-12*lift+6*settle+1.5*drift(p*1.8,.1)], // frontal grip, chest height
  ],{view:'front',lean:-2+2.2*drift(p,.35),headTilt:6*drift(p,.15),
     expression:p<.45?'confused':'worried',look:[p<.5?2:-3,1],
     gestures:['open','grip'],prop:{type:'test',hand:1}});
  const reachW=step(p,.18,.5);
  as[1]=arms(as[1],[
   [mix(-16,-52,reachW)+4*drift(p,.9),mix(150,92,reachW)+5*drift(p,.4)], // open hand toward pack
   [-54+4*drift(p,.25),-26+5*drift(p,.7)], // clutched to her chest
  ],{view:'front',facing:-1,headTilt:4*drift(p,.5),lean:1.5*drift(p,.85)+2*reachW,expression:'surprised',
     look:[-3+drift(p,.3),1],gestures:['open','relaxed']});
  break;}
 case 'S03':{let q=step(p,.12,.36),r=step(p,.48,.82);as[0]=arms(a,[[mix(-8,36,q),mix(132,10,q)+114*r],[-8,152-30*r]],{view:'front',lean:1+7*r,expression:p<.40?'happy':'worried',headTilt:5*r,prop:a.prop,gestures:['grip','open']});break;}
 case 'S04': // both SPRINT in profile toward +x; wife trails (slower root
  // speed + shorter stride) but with the same sprint mechanics, diff. phase
  as[0]=walk({...a,x:640},u,p,{run:true,direction:1,travel:4.4,duration:dur,offset:0,expression:'worried'});
  as[1]=walk({...as[1],x:350},u,p,{run:true,direction:1,travel:3.85,duration:dur,offset:.37,expression:'worried'});
  break;
 case 'S05':{let q=step(p,0,.23),b=wave(p*2.5);as[0]=arms(a,[[88,78],[70,84]],{view:'side',lean:mix(14,35,q)+2*b,headTilt:13+4*b,hip:[0,-223+3*b],expression:'worried',gestures:['support','support']});break;}
 case 'S06':
  as[0]=wake(a,p,{delay:0,support:0,finalLean:6,expr:'worried',lookX:3});
  as[1]=wake(as[1],p,{delay:.34,support:1,finalLean:2,expr:p<.72?'surprised':'worried',lookX:-3});
  break;
 case 'S07':{
  const point=step(p,.16,.48);
  as[0]=arms({...a,footwear:'sock'},
   [[28+4*drift(p,.3),140+3*drift(p,.6)],[mix(-20,67,point)+3*drift(p,.75),mix(130,7,point)+5*drift(p,.2)]],
   {view:'threequarter',facing:1,headTilt:-3+4*drift(p,.45),lean:3+2*drift(p,.1),gestures:['relaxed','point'],look:[3,0]});
  as[1]=arms({...as[1],footwear:'sock'},
   [[-23+5*drift(p,.85),128+6*drift(p,.5)],[40+4*drift(p,.15),145+3*drift(p,.65)]],
   {view:'threequarter',facing:-1,headTilt:7*drift(p,.55),lean:2+2.5*drift(p,.95),expression:p<.4?'confused':'worried',look:[3,0]});
  break;}
 case 'S08':{ // vendor presents the mango: free hand open in a sales gesture, not on hip
  const present=step(p,.08,.4);
  as[0]=arms(a,[[mix(-12,-42,present)+4*drift(p,.3),mix(150,112,present)+5*drift(p,.65)],[-12,mix(132,72,step(p,.1,.54))]],
   {view:'front',headTilt:4*wave(p),lean:2*present+1.5*drift(p,.5),expression:'happy',gestures:['open','grip']});break;}
 case 'S09':{ // month montage: one hand stays on the growing belly, the
  // other travels hip -> lower-back support -> belly side (never both parked)
  const back=step(p,.3,.55),side=step(p,.68,.9);
  as[0]=arms(a,[
   [35+5*drift(p,.25),136-10*p+4*drift(p,.6)],
   [mix(mix(-30,-2,back),-38,side),mix(mix(140,126,back),118,side)+4*drift(p,.85)],
  ],{month:mix(1,7,step(p,.06,.92)),headTilt:7*wave(p),lean:-6*p,expression:p<.4?'happy':'surprised',gestures:['support','support']});break;}
 case 'S10':{let pull=.5+.5*wave(p*2.4);as[0]=arms(a,[[32,150-33*pull],[-32,150-33*pull]],{lean:8+10*pull,headTilt:12,expression:p<.5?'embarrassed':'worried',gestures:['grip','grip']});break;}
 case 'S11':as[0]=restless(a,p);break;
 case 'S12':{ // standing up: ONE hand braces the lower back (story beat),
  // the other pushes off the thigh, then swings forward to cradle the belly
  let q=step(p,.12,.86),push=step(p,.3,.62),cradle=step(p,.62,.92);
  as[0]=arms(a,[
   [-58+4*drift(p,.4),128-8*q], // back support, stays planted
   [mix(mix(30,52,push),44,cradle),mix(mix(148,158,push),112,cradle)+3*drift(p,.75)], // thigh push -> belly
  ],{hip:[0,mix(-130,-218,q)],lean:mix(25,-5,q),view:'side',feet:[[-48,-24],[48,-24]],headTilt:mix(10,-4,q),seat:p<.68,rootOffset:[.22*q,0,-.2*q],gestures:['open','open']});break;}
 case 'S13':as[0]=arms(a,[[48,129],[-40,144]],{view:'front',lean:6+5*wave(p*.5),headTilt:12,look:[0,2]});break;
 case 'S14':{ // street walk: actor 0 swings both arms; actor 1 keeps one
  // hand cradling his belly while walking (pregnant gait, not arm-to-hip)
  as=as.map((x,i)=>walk(x,u,p,{travel:.9-i*.18,depthTravel:-.35,offset:i*.37,duration:dur}));
  as[1]=freeHands(as[1],{gestures:[as[1].gestures[0],'open']},
   [null,[-34+5*drift(p,.45),124+5*drift(p,.8)]]);
  break;}
 case 'S15': // workshop chat: speaker gestures open-handed, listener
  // cradles belly then scratches head — no mirrored hands-on-hips
  as[0]=arms(a,[[-46+7*drift(p,.25),104+12*drift(p,.6)],[30+5*drift(p,.8),126+5*drift(p,.05)]],
   {headTilt:6*drift(p,.4),lean:2.5*drift(p,.9),expression:p<.4?'worried':'happy',look:[2*drift(p,.7),1],gestures:['open','open']});
  as[1]=arms(as[1],[[-42+4*drift(p,.55),88+7*drift(p,.2)],
    [keys(p,[[0,28],[.45,28],[.62,-38],[.8,-38],[1,24]]),keys(p,[[0,140],[.45,140],[.62,-58],[.8,-58],[1,132]])+3*drift(p,.75)]],
   {view:'side',facing:-1,headTilt:4*drift(p,.65),lean:2*drift(p,.15),look:[3,1],gestures:['relaxed','open']});
  break;
 case 'S16':case 'S17':
  // Phone in hand 1 (grip); free hand differs per man: belly cradle vs
  // open talking gesture, on incommensurate drift so no identical cycle.
  as=as.map((x,i)=>arms(x,
   [i?[-52+8*drift(p,.57),102+14*drift(p,.89)]:[34+5*drift(p,.2),130+5*drift(p,.6)],
    [-12+3*drift(p,.45+i*.41),85-9*drift(p,.1+i*.53)]],
   {view:i? 'front':'front',headTilt:7+4*drift(p,.3+i*.47),lean:(i?-1.5:1.5)+1.7*drift(p,.8+i*.31),
    expression:id==='S17'?(i?'confused':'surprised'):'happy',look:[i?-3:3,2],
    gestures:['open','grip']}));
  break;
 case 'S18':case 'S19':
  as=as.map((x,i)=>exercise(x,u/30,i*.382+(id==='S19'?.13:0),(i+(id==='S19'?1:0))%3));
  break;
 case 'S20':case 'S22':case 'S26':{
  // Partner hand contact preserved exactly (joined hands untouched);
  // acting comes from lean-in, hip weight shift, free hands, expressions.
  const squeeze=id==='S26'?.5+.5*drift(p,.4):bump(p,.3,.52,.72,.94);
  // S26 gratitude: free hands tell the story in beats with pauses —
  // Adam points at his belly, then opens his palm to his wife; she
  // touches her chest, then opens her hand back. Different timing each.
  const adamFree=id==='S26'
    ?[keys(p,[[0,-30],[.3,-30],[.48,-58],[.72,-58],[.9,-40],[1,-40]])+4*drift(p,.3),
      keys(p,[[0,128],[.3,128],[.48,104],[.72,104],[.9,118],[1,118]])+5*drift(p,.65)]
    :[-38+8*squeeze,142-26*squeeze+4*drift(p,.2)]; // hand presses belly/knee
  const wifeFree=id==='S26'
    ?[keys(p,[[0,-46],[.38,-46],[.56,56],[.8,56],[1,40]])+4*drift(p,.7),
      keys(p,[[0,-18],[.38,-18],[.56,108],[.8,108],[1,122]])+5*drift(p,.15)]
    :[42-6*squeeze,138-30*squeeze+4*drift(p,.55)]; // hand to his back/arm
  as[0]=freeHands(a,{
   view:'front',
   lean:(id==='S26'?4:6)+4*squeeze+1.4*drift(p,.25),
   hip:[3*drift(p,.5),(a.hip[1])+3*squeeze+1.5*drift(p,.8)],
   headTilt:a.headTilt+6*drift(p,.35)-4*squeeze,
   feet:[[-52+4*squeeze,-24],[52-4*squeeze,-24]],
   expression:id==='S26'?(p>.55?'laugh':'happy'):squeeze>.55?'surprised':'worried',
   look:[3,0],gestures:[id==='S26'&&p<.4?'point':'open',a.gestures[1]],
  },[adamFree,null]);
  as[1]=freeHands(as[1],{
   view:'front',
   lean:-(3+4*squeeze)+1.4*drift(p,.75),
   hip:[-3*drift(p,.15),as[1].hip[1]+2*squeeze],
   headTilt:as[1].headTilt+6*drift(p,.85)-3*squeeze,
   feet:[[-48,-24],[48+4*squeeze,-24]],
   expression:id==='S26'?'happy':squeeze>.6?'worried':'happy',
   look:[-3,0],gestures:[as[1].gestures[0],'open'],
  },[null,wifeFree]);
  break;}
 case 'S21':as=as.map((x,i)=>walk(x,u,p,{travel:0,depthTravel:-1.25,offset:i*.22,duration:dur}));break;
 case 'S23':{
  // Real handover: clinician presents infant, both adults support it during
  // transfer, then Adam takes the weight. The same bundle path spans ownership.
  const approach=step(p,.08,.48),transfer=step(p,.54,.88),release=step(p,.82,.98);
  const meet=bump(p,.44,.63,.79,.98),adamX=mix(405,530,approach)+24*meet,clinX=mix(865,723,approach)-20*meet+65*release,wifeX=180+16*step(p,.12,.65);
  as[0]=pose(a,{x:adamX,seat:false,hip:[0,mix(-213,-219,approach)],lean:mix(3,8,approach)-6*transfer,
    feet:stepFeet(p,2.2,bump(p,.04,.13,.44,.54),{wide:47,lift:21}),headTilt:6+7*transfer,expression:p<.22?'surprised':'happy',look:[3,2],gestures:['support','support']});
  as[2]=pose(as[2],{x:clinX,lean:-5*approach+4*release,feet:stepFeet(p,2.4,Math.max(bump(p,.04,.12,.44,.54),bump(p,.81,.86,.96,1)),{wide:45,lift:20}),headTilt:-6,expression:'happy',look:[-3,2],gestures:['support','support']});
  as[1]=arms(as[1],[[20,148],[-24,112-34*approach]],{x:wifeX,lean:5,headTilt:8,expression:'happy',look:[3,2],gestures:['relaxed','relaxed']});
  const c=carryBundle(as[2],p*.7),d=carryBundle(as[0],p*.7);
  baby={actor:transfer<.5?2:0,center:[mix(c.center[0],d.center[0],transfer),mix(c.center[1],d.center[1],transfer)],scale:mix(c.scale,d.scale,transfer),angle:mix(c.angle,d.angle,transfer)};
  const targets=cradleTargets(baby),r=step(p,.29,.65);
  // Free hands approach the shared support points; only the active carrier's
  // two exact contacts are solved below. The other adult withdraws smoothly.
  as[0]=reach(as[0],{},targets.map((q,i)=>[mix(as[0].x+(i?44:-44),q[0],r),mix(1315,q[1],r)]));
  as[2]=reach(as[2],{},targets.map((q,i)=>[mix(q[0],as[2].x+(i?44:-44),release),mix(q[1],1320,release)]));
  break;}
 case 'S24':{
  // Cradle: Adam (baby actor) rocks with authored cradle hands untouched,
  // baby.center follows his small scoot; wife steps in and touches blanket.
  const adamX=mix(310,352,step(p,.1,.5));
  const center=[s.baby.center[0]+(adamX-310),s.baby.center[1]-6];
  baby={...s.baby,center};
  as[0]=pose(a,{
   x:adamX,lean:4.5*drift(p,.2)+3*step(p,.55,.85),
   hip:[0,a.hip[1]+2*drift(p,.55)],
   headTilt:10+3.5*drift(p,.45)-5*step(p,.6,.9),
   expression:p>.58&&p<.82?'laugh':'happy',look:[p>.6?3:1,2],
  });
  const approach=step(p,.08,.55);
  const wifeX=mix(685,606,approach);
  as[1]=reach(as[1],{
   x:wifeX,lean:-9*approach+1.8*drift(p,.7),
   headTilt:8*approach+3*drift(p,.35),
   feet:stepFeet(p,3,clamp(bump(p,.06,.16,.48,.62)),{wide:46,lift:28}),
   view:'front',expression:p>.5?'laugh':'happy',look:[-3,1],gestures:['open','open'],
  },[
   [mix(wifeX-30,center[0]+104,approach),mix(1290,center[1]+30,approach)],
   [mix(wifeX+30,adamX+98,approach),mix(1300,1246,approach)],
  ]);
  break;}
 case 'S25':{
  // Family walk: Adam carries the baby (hands authored, center follows),
  // wife walks in beside him, then touches the blanket; group travels.
  const adamX=mix(310,438,step(p,.05,.8));
  const center=[s.baby.center[0]+(adamX-310),s.baby.center[1]];
  baby={...s.baby,center};
  const gaitEnv=bump(p,.02,.12,.78,.95);
  as[0]=pose(a,{
   x:adamX,lean:5+2*drift(p,.3),hip:[3*Math.sin(tau*p*2.2),-206+6*Math.abs(Math.sin(tau*p*2.2))],
   feet:frontGaitFeet(p*2.2,{wide:48,lift:32}),
   headTilt:keys(p,[[0,10],[.4,12],[.65,2],[1,6]])+2*drift(p,.5),
   expression:'happy',look:[2,1],rootOffset:[.14*(p-.5),0,0],
  });
  const approach=step(p,.05,.55),touch=step(p,.55,.85);
  const wifeX=mix(765,648,approach)+26*step(p,.55,.9);
  const wifeBase=pose(as[1],{
   x:wifeX,lean:-6*touch+2*drift(p,.75),hip:[3*Math.sin(tau*(p*2.2+.5)),-208+6*Math.abs(Math.sin(tau*(p*2.2+.5)))],
   feet:frontGaitFeet(p*2.2+.5,{wide:46,lift:30}),
   view:'front',headTilt:6*touch+3*drift(p,.4),expression:p>.6?'laugh':'happy',look:[-3,1],
   gestures:['open','relaxed'],
  });
  // Swinging arm gives way to a blanket touch as she arrives.
  const swing=[-40+34*Math.cos(tau*(p*2.2+.5)),142-26*Math.max(0,Math.cos(tau*(p*2.2+.5)))];
  const swingWorld=[wifeX+(wifeBase.shoulders[0][0]+swing[0])*wifeBase.scale,
                    1420+(wifeBase.shoulders[0][1]+swing[1])*wifeBase.scale];
  as[1]=reach(wifeBase,{},[
   [mix(swingWorld[0],center[0]+108,touch),mix(swingWorld[1],center[1]+28,touch)],
   null,
  ]);
  break;}
 case 'S27':{ // CTA: Adam waves with one hand, other pats his belly then
  // opens toward camera; wife laughs with a hand to her chest, other open
  const pat=step(p,.45,.7);
  as[0]=arms(a,[
   [mix(34,-44,pat)+4*drift(p,.35),mix(130,108,pat)+5*drift(p,.7)],
   [65+8*wave(p*2.2),mix(130,20,step(p,.1,.5))+6*wave(p*2.2+.25)],
  ],{view:'front',headTilt:4*wave(p),lean:1.2*drift(p,.3),gestures:['open','open'],expression:'laugh',look:[0,0]});
  as[1]=arms(as[1],[
   [50+5*drift(p,.55),-14+6*drift(p,.2)], // hand to chest, laughing
   [52+6*drift(p,.85),112+10*drift(p,.4)], // open toward camera
  ],{view:'front',headTilt:-4*wave(p)+2*drift(p,.6),lean:-1.2*drift(p,.45),gestures:['open','open'],expression:'laugh',look:[0,0]});
  break;}
 case 'S28':{ // audience question: asymmetric talking beats with pauses —
  // Adam points at camera, then shrugs both palms up; wife answers with
  // an open hand, then touches her chest. No mirrored identical cycle.
  as[0]=arms(a,[
   [keys(p,[[0,-58],[.34,-58],[.52,-72],[.78,-72],[1,-60]])+4*drift(p,.2),
    keys(p,[[0,112],[.34,112],[.52,148],[.78,148],[1,132]])+5*drift(p,.55)],
   [keys(p,[[0,6],[.3,6],[.48,68],[.74,68],[1,54]])+4*drift(p,.8),
    keys(p,[[0,58],[.3,58],[.48,146],[.74,146],[1,130]])+5*drift(p,.1)],
  ],{view:'front',headTilt:5*drift(p,.35),lean:2.2*drift(p,.65),
     gestures:['open',p<.34?'point':'open'],expression:'happy',look:[1.5*drift(p,.45),0]});
  as[1]=arms(as[1],[
   [keys(p,[[0,-64],[.42,-64],[.6,48],[1,48]])+4*drift(p,.6),
    keys(p,[[0,96],[.42,96],[.6,-10],[1,-10]])+5*drift(p,.25)],
   [54+6*drift(p,.05),116+9*drift(p,.85)],
  ],{view:'front',headTilt:4.5*drift(p,.75),lean:-2*drift(p,.4),gestures:['open','open'],expression:'happy',look:[-1.5*drift(p,.3),0]});
  break;}
 }
 // Bundle and wrists now share one coordinate frame. Solve from the final
 // animated pelvis (including gait bob and scoot), not the stale P02 pose.
 if(id==='S26'){
   as[0]=pose(as[0],{month:0,view:'front',facing:1,headTilt:8,look:[1,3],expression:'happy'});
   as[1]=arms(as[1],[[8,170],[-9,160]],{view:'front',facing:-1,headTilt:5,look:[3,2],expression:'happy',gestures:['relaxed','relaxed']});
   baby={...carryBundle(as[0],p*.85),actor:0};
 }
 if(baby){
   const carrier=as[baby.actor];
   if(id!=='S23')baby={...carryBundle(carrier,p*.85),actor:baby.actor};
   const targets=cradleTargets(baby);
   as[baby.actor]=reach(carrier,{gestures:['support','support'],armBend:[1,-1]},targets);
   baby.targets=targets;
   if(id==='S24'||id==='S25'||id==='S26'){
     const touch=id==='S24'?step(p,.16,.70):id==='S25'?step(p,.55,.85):step(p,.15,.55),edge=bundlePoint(baby,[86,21]);
     const w=arms(as[1],[[10,167],[-10,157]],{x:mix(as[1].x,Math.min(as[1].x,carrier.x+220),touch),view:'threequarter',facing:-1,headTilt:5+4*touch,look:[3,2],gestures:['relaxed','support'],handAngle:[null,mix(0,-90,touch)]});
     // Wrist stays outside blanket, curled fingertips meet its edge.
     const wrist=[edge[0]+21*w.scale,edge[1]];
     as[1]=reach(w,{},[null,[mix(w.x-42,wrist[0],touch),mix(1305,wrist[1],touch)]]);
     baby.wifeTouch={amount:touch,edge,wrist};
   }
 }
 if(s.shared&&id!=='S26'){
   // Authored wrists meet at a shared anchor. Separate the visual wrists by
   // one hand radius so palms, rather than wrist centers, meet.
   const m=s.shared.target,sep=17;
   as[0]=reach(as[0],{gestures:[as[0].gestures[0],'grip'],handAngle:[null,-90]},[null,[m[0]-sep,m[1]]]);
   as[1]=reach(as[1],{gestures:['grip',as[1].gestures[1]],handAngle:[90,null]},[[m[0]+sep,m[1]],null]);
   s.shared={...s.shared,wristTargets:[[m[0]-sep,m[1]],[m[0]+sep,m[1]]]};
 }
 return {...s,actors:as,baby,shared:id==='S26'?null:s.shared};
}
// Frame-pure transition over four frames for discrete gesture switches.
export function animationState(t,f){
 const s=rawAnimationState(t,f),n=Math.min(5,f-s.shot.startFrame);if(!n)return s;
 const old=rawAnimationState(t,f-n);
 s.actors=s.actors.map((a,i)=>({...a,handBlend:a.gestures.map((g,j)=>{const prev=old.actors[i]?.gestures[j];if(!prev||prev===g)return undefined;let elapsed=n;for(let k=1;k<n;k++){if(rawAnimationState(t,f-k).actors[i]?.gestures[j]!==g){elapsed=k-1;break;}}return {from:prev,t:elapsed/5};})}));return s;
}

const colors=['#ad7564','#6c8e9b','#8c9567','#8a789d','#b28a57','#548989'];
export function extraActor(cast,i,sec,{active='exercise',month=6,direction}={}){
 const base=actorState({cast,x:0,y:0,scale:1,month,hip:[0,-218],hands:[[-89,-245],[89,-245]],expression:'happy',blink:Math.max(0,Math.cos(sec*2.2+i*1.3)-.97)*22,look:[2*Math.sin(sec+i),0]});
 // i=30 is the authored instructor in the crowd; everyone else rotates
 // through the three participant variants with golden-ratio phase offsets.
 let a=active==='exercise'?exercise(base,sec,i*.382,i===30?3:i%3)
  :active==='walk'?walk(base,sec*30,.5,{travel:0,stride:44,offset:i*.27,direction:direction??(i%2?1:-1)})
  :arms(base,active==='cheer'
    ?[[-35,63+16*drift(sec*.31,i*.43)],[35,63+16*drift(sec*.29,i*.61+.4)]]
    // Idle crowd: four rotating gesture families (belly cradle / open talk /
    // one hand on hip + other belly / chest + open) so nobody mirrors the
    // same hands-on-hips pose; drift phases differ per person.
    :[[-35,128+5*drift(sec*.27,i*.37)],[35,128+5*drift(sec*.33,i*.53)],
      [-54+7*drift(sec*.23,i*.41),104+12*drift(sec*.29,i*.59)],[30,132+5*drift(sec*.31,i*.47)],
      [-62,132+4*drift(sec*.25,i*.43)],[-32+5*drift(sec*.35,i*.67),124+5*drift(sec*.27,i*.51)],
      [46+5*drift(sec*.29,i*.57),-8+6*drift(sec*.33,i*.73)],[56+6*drift(sec*.21,i*.61),112+10*drift(sec*.37,i*.79)],
     ].slice((i%4)*2,(i%4)*2+2),
        {expression:'happy',headTilt:4*drift(sec*.21,i*.47),lean:2*drift(sec*.19,i*.71),
         gestures:['open','open']});
 return {...a,p:{...a.p,shirt:colors[i%colors.length],shirtLight:colors[(i+1)%colors.length],pants:i%2?'#4c505c':'#475c60',skin:['#e1ac85','#c99570','#f0b58d'][i%3]},scale:1};
}
