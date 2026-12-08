import {manifest,cast} from './assets.mjs';
import {track,clamp,legIK,cue} from './rig.mjs';
import {renderSecondaryRig,secondaryAt} from './secondary.mjs';
export const FPS=30;
export const clips=[
 {id:'walk',label:'BERJALAN',note:'Contact · passing · foot plant',frames:120},
 {id:'run',label:'BERLARI',note:'Langkah cepat · fase melayang',frames:90},
 {id:'sit',label:'DUDUK & BERDIRI',note:'Antisipasi · penurunan pinggul',frames:120},
 {id:'talk',label:'BERBICARA',note:'Viseme dari audio · gestur terarah',frames:165},
 {id:'point',label:'MENJELASKAN',note:'Tatapan mendahului gestur',frames:90},
 {id:'think',label:'BERPIKIR',note:'Jeda · arah pandangan',frames:90},
 {id:'surprise',label:'TERKEJUT',note:'Antisipasi · reaksi · pemulihan',frames:90},
 {id:'object',label:'MEMEGANG OBJEK',note:'Ponsel mengikuti pergelangan tangan',frames:105},
];
export const DURATION=clips.reduce((s,c)=>s+c.frames,0);
export const mod=(x,n)=>((x%n)+n)%n;
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const blinkAt=(f,points)=>Math.max(0,...points.map(t=>{const x=Math.max(0,1-Math.abs(f-t)/4);return x*x*(3-2*x)}))*.92;
const p=manifest.side.pivots;
// Continuous root travel. Each planted shoe is a stationary world-space target;
// lift and horizontal recovery are separate curves. Both legs use real side art.
export function gait(f,run=false){
 const cycle=run?24:36, stance=run?.46:.62, speed=run?9.0:4.3, root=f*speed;
 const span=cycle*speed*stance, half=cycle/2;
 // Lower pelvis at contact, raise it at passing/flight. No root rotation on legs.
 const q=mod(f,half)/half;
 const y=run?10+20*Math.pow(Math.sin(Math.PI*clamp(q/.65)),2):13+6*(1-Math.cos(2*Math.PI*q))/2;
 const shift=[0,y], angles={}, feet={};
 for(const [side,offset] of [['near',0],['far',half]]){
  const phase=mod(f+offset,cycle)/cycle;
  const on=phase<stance, swing=clamp((phase-stance)/(1-stance));
  // A linear backward path relative to moving root is world-stationary.
  const x=span/2-speed*cycle*phase;
  // Swing must finish at +span/2: subtract root travel already in relative target.
  const dx=on?x:-span/2+span*smooth(swing)+(cycle*speed*(1-stance))*(smooth(swing)-swing);
  const lift=on?0:(run?62:34)*Math.pow(Math.sin(Math.PI*swing),2);
  const ankle=p[`foot-${side}`], target=[ankle[0]+dx,ankle[1]-lift];
  const sol=legIK(p[`leg-${side}-upper`],p[`leg-${side}-lower`],ankle,shift,target,-1);
  const pitch=on?0:clamp(track(swing,[[0,0],[.22,-13],[.6,9],[1,0]]),-lift*.65,lift*.65);
  angles[`leg-${side}-upper`]=sol.upper;angles[`leg-${side}-lower`]=sol.lower;angles[`foot-${side}`]=sol.foot+pitch;
  // Arms counterbalance their same-side leg. Elbows flex in the direction of travel.
  const arm=track(phase,[[0,run?26:19],[stance*.52,0],[stance,run?-27:-17],[stance+(1-stance)*.5,0],[1,run?26:19]]);
  angles[`arm-${side}-upper`]=arm; angles[`arm-${side}-lower`]=-(run?57:13)-Math.max(0,-arm)*.25;
  feet[side]={...sol,on,cycleIndex:Math.floor((f+offset)/cycle),world:[root+sol.actual[0],sol.actual[1]],pitch};
 }
 angles['upper-body']=run?-7:-2.3;angles.head=run?3:1;
 return {pose:{view:'side',shift,angles,blink:blinkAt(f,[39,102])},feet,root,run};
}
export function seated(f){
 const a=track(f,[[0,0],[10,0],[18,-.04],[45,1],[76,1],[104,0],[119,0]]),s=clamp(a),shift=[-34*s,14+72*s],angles={};
 for(const side of ['near','far']){const ankle=p[`foot-${side}`]; const actual=[ankle[0]+30,ankle[1]]; // stationary foot after initial staging
  const sol=legIK(p[`leg-${side}-upper`],p[`leg-${side}-lower`],ankle,shift,actual,-1);
  angles[`leg-${side}-upper`]=sol.upper;angles[`leg-${side}-lower`]=sol.lower;angles[`foot-${side}`]=sol.foot;
 }
 const lean=track(f,[[0,0],[18,-12],[34,-14],[45,1],[76,1],[86,-15],[104,0],[119,0]]);
 angles['upper-body']=lean;angles.head=-lean*.45;angles['arm-near-upper']=-25*s;angles['arm-near-lower']=-34*s;angles['arm-far-upper']=-20*s;angles['arm-far-lower']=-30*s;
 return {view:'side',shift,angles};
}
function act(id,f){
 const wave=track(f,[[0,0],[8,-3],[25,1],[61,1],[80,0],[165,0]]),present=track(f,[[0,0],[86,0],[110,1],[147,1],[164,0]]);
 const p={view:'front',plantFeet:true,shift:[0,1.5],angles:{},hands:{},expression:'neutral',look:[0,0],blink:blinkAt(f,[8,65,126])};
 const A=p.angles;
 if(id==='talk'){
  const a=clamp(wave,0,1);p.expression='happy';p.speech=true;A['arm-R-upper']=52*a;A['arm-R-lower']=63*a;A['arm-L-upper']=-28*present;A['arm-L-lower']=-44*present;A['upper-body']=track(f,[[0,0],[23,-2],[70,0],[111,2.3],[164,0]]);A.head=track(f,[[0,0],[23,3],[72,0],[117,-2],[164,0]]);p.hands={R:{pose:a>.35?'wave':'relaxed',rotation:12+track(f,[[0,0],[30,-12],[40,15],[50,-10],[60,0]])*a},L:{pose:present>.4?'open_palm':'relaxed',rotation:-12}};p.shift=[2*present-2*a,2];
 }else if(id==='point'){
  const a=track(f,[[0,0],[9,0],[14,-.07],[33,1],[65,1],[85,0]]);p.expression='happy';p.look=[3*cue(f,4,15),-1*cue(f,4,15)];A['arm-L-upper']=-44*a;A['arm-L-lower']=-26*a;A.head=3*a;A['upper-body']=2*a;p.hands.L={pose:a>.4?'point':'relaxed',rotation:-12};p.shift=[2*a,2];
 }else if(id==='think'){
  const a=track(f,[[0,0],[8,0],[25,1],[68,1],[88,0]]);p.expression=f<12?'neutral':f<70?'thinking':'happy';p.look=[-3*a,-2*a];A['arm-R-upper']=-45*a;A['arm-R-lower']=-137*a;A.head=-5*a;A['upper-body']=-1.5*a;p.hands.R={pose:a>.5?'pinch':'relaxed',rotation:0};p.foreground=['R'];p.shift=[-2*a,2];
 }else if(id==='surprise'){
  const a=track(f,[[0,0],[13,0],[18,-.16],[25,1],[33,.75],[50,.6],[80,0]]);p.expression=f<20?'neutral':f<56?'surprised':'happy';A['arm-R-upper']=52*a;A['arm-R-lower']=43*a;A['arm-L-upper']=-52*a;A['arm-L-lower']=-43*a;A.head=-4*a;A['upper-body']=-2*a;p.shift=[0,2+4*a];p.hands={R:{pose:a>.3?'open_palm':'relaxed'},L:{pose:a>.3?'open_palm':'relaxed'}};
 }else if(id==='object'){
  const a=track(f,[[0,0],[8,0],[28,1],[69,1],[98,.3]]),u=-28*a,l=-38*a,wr=-12,body=2*a;p.expression='happy';p.look=[3*a,1*a];A['arm-L-upper']=u;A['arm-L-lower']=l;A['upper-body']=body;A.head=2*a;p.hands.L={pose:'hold_phone',rotation:wr,objectRotation:0};p.foreground=['L'];p.shift=[2*a,2];
 }
 return p;
}
export function state(id,f,character='Adam'){
 const clip=clips.find(c=>c.id===id);if(!clip)throw Error('Unknown clip');f=clamp(f,0,clip.frames-1);
 const poseAt=j=>id==='walk'||id==='run'?gait(j,id==='run').pose:id==='sit'?seated(j):act(id,j);
 const pose=poseAt(f), g=id==='walk'||id==='run'?gait(f,id==='run'):null;
 const motion=secondaryAt(f,{headDriver:j=>poseAt(j).angles.head??0,bodyDriver:j=>(poseAt(j).angles['upper-body']??0)+.45*poseAt(j).shift[1],windDriver:j=>g?(id==='run'?8:4):0});
 motion.hair*=.55;motion.coat*=.45;return {pose:{...pose,frame:f,prefix:'actor',character},motion,root:g?.root??0,feet:g?.feet??{},clip};
}
export function locate(f){f=clamp(f,0,DURATION-1);let start=0;for(const c of clips){if(f<start+c.frames)return {id:c.id,local:f-start,start};start+=c.frames;}throw Error('frame');}
