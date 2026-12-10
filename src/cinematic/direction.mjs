// P05 camera and lighting, deterministic for random access / parallel render.
import {camera,add,mul,unit,sub,screen} from '../spatial/geometry.mjs';
import {shotCamera} from '../spatial/world.mjs';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const ease=p=>p*p*(3-2*p);
const lerp=(a,b,t)=>a+(b-a)*t;
// mode, start/end crop, lateral metric offset, elevation, focus bias, tilt degrees.
// Physical changes reserved for shots where contact geometry does not depend on projection.
const D={
 S01:['reveal',1.35,1.62,-.45,.05,'pair',0],S02:['reaction',2.12,2.28,.25,-.08,'lead',-1.2],
 S03:['coffee close',1.50,1.72,.65,-.14,'lead',0],S04:['tracking close',1.10,1.17,0,0,'action',0],
 S05:['sink medium',1.26,1.42,0,0,'action',0],S06:['bed close',1.32,2.18,0,0,'pair',0],
 S07:['night two-shot close',1.80,2.12,0,0,'pair',0],S08:['market reveal',1.05,1.30,-.82,.25,'action',0],
 S09:['growth reveal',1.36,1.60,.45,-.18,'action',0],S10:['fabric struggle',1.55,1.72,-.45,.10,'action',-1],
 S11:['bed overhead feel',1.28,1.36,0,0,'bed',0],S12:['stand medium',1.20,1.40,0,0,'action',0],
 S13:['belly low detail',1.45,1.62,.35,.30,'lower',0],S14:['street lateral',1.06,1.17,-.85,.10,'pair',0],
 S15:['garage two shot',1.18,1.35,0,0,'pair',0],S16:['chat two shot',1.25,1.40,0,0,'pair',0],
 S17:['phone reaction',2.05,2.20,0,0,'lead',1.2],S18:['arena action close',2.48,2.62,.35,.30,'action',0],
 S19:['exercise medium wide',1.02,1.13,-.35,.08,'action',0],S20:['contraction medium',1.35,1.60,0,0,'pair',-1],
 S21:['corridor tracking',1.58,1.48,0,0,'pair',0],S22:['hand and face',1.10,1.18,0,0,'pair',0],
 S23:['baby reveal close',1.58,1.78,0,0,'pair',0],S24:['cradle two-shot',1.22,1.38,0,0,'pair',0],
 S25:['sunset family',1.20,1.35,0,0,'pair',0],S26:['quiet two shot',1.32,1.52,0,0,'pair',0],
 S27:['audience address',1.25,1.45,.42,-.05,'pair',0],S28:['final pullback',1.40,1.18,-.28,.05,'pair',0]
};
const P={
 morning:{key:[1.13,1.03,.89],fill:[.68,.77,.86],dir:[-.8,.85,-.42],fog:'#c6d5ce',density:.008,glow:'#ffe2a3',shade:'#334b67',strength:.07,exposure:1.04},
 bath:{key:[1.06,1.16,1.18],fill:[.70,.84,.90],dir:[.5,1,-.6],fog:'#c4ded9',density:.006,glow:'#b7f2ee',shade:'#29495a',strength:.10,exposure:1.07},
 night:{key:[1.18,.90,.70],fill:[.50,.60,.90],dir:[-.9,.55,-.3],fog:'#3e4965',density:.007,glow:'#ffcb80',shade:'#202849',strength:.09,exposure:1.00},
 outdoor:{key:[1.18,1.08,.95],fill:[.76,.88,.95],dir:[-.75,1,-.45],fog:'#c7dace',density:.01,glow:'#fff1bf',shade:'#385967',strength:.09,exposure:1.12},
 garage:{key:[1.16,1.02,.86],fill:[.66,.76,.80],dir:[.25,1,-.5],fog:'#a0ada6',density:.008,glow:'#ffdc9b',shade:'#293c43',strength:.09,exposure:1.08},
 arena:{key:[1.05,1.18,1.10],fill:[.64,.86,.88],dir:[-.2,1,-.45],fog:'#9cbbb7',density:.008,glow:'#d3fff0',shade:'#233c50',strength:.08,exposure:1.10},
 hospital:{key:[1.08,1.14,1.14],fill:[.78,.86,.92],dir:[.4,1,-.75],fog:'#cbdedb',density:.006,glow:'#e3fcff',shade:'#355668',strength:.08,exposure:1.08},
 sunset:{key:[1.28,1.08,.80],fill:[.70,.72,.92],dir:[-.9,.4,.25],fog:'#efbb91',density:.01,glow:'#ffb674',shade:'#4b3e65',strength:.08,exposure:1.10}
};
export function profile(s){let l=s.shot.location;let k=l==='kamar-tengah-malam'?'night':l==='kamar-mandi'?'bath':l==='lapangan-futsal'?'arena':l.includes('bersalin')?'hospital':l==='teras-senja'||l==='rumah-sore'?'sunset':l==='bengkel-motor'||l==='warung-kopi'?'garage':['pasar-subuh','jalan-kampung','teras-rumah'].includes(l)?'outdoor':'morning';return {...P[k],name:k,dir:unit(P[k].dir)};}
export function cinematicCamera(s){let d=D[s.shot.id],b=shotCamera(s),p=ease(s.phase),target=add(b.eye,mul(b.f,7.5));let x=d[3]*(.45+.95*p),y=d[4];let id=s.shot.id,pan=id==='S02'?-.22:id==='S04'?.43:id==='S05'?.28:0;const sweep={S01:[.16,.04],S02:[.25,-.03],S03:[.22,.05],S04:[.18,.04],S05:[.14,-.03],S08:[.42,.14],S09:[.24,-.04],S14:[.42,.03],S18:[.60,.18],S19:[.46,.10],S15:[.26,.05],S16:[-.24,.04],S21:[.16,.05],S22:[-.14,.03],S23:[.29,.08],S24:[-.26,.06],S25:[.31,.07],S26:[-.24,.04],S28:[.22,.05]}[id]||[0,0];x+=sweep[0]*(2*p-1);y+=sweep[1]*Math.sin(Math.PI*p);let lens=id==='S04'?.88:id==='S05'?.94:1;let c=camera(add(b.eye,[x,y,0]),add(target,mul(b.r,pan)),b.focal*lens);return {...c,lighting:profile(s)};}
// Frame the authored action, not a single static centre. The underlying world camera
// and actor projection are unchanged by editorial crops; this preserves contact targets.
// Conservative projected head envelope, including neck rotation, actor mirror and bed rotation.
const rot=(v,a)=>{let r=a*Math.PI/180;return [v[0]*Math.cos(r)-v[1]*Math.sin(r),v[0]*Math.sin(r)+v[1]*Math.cos(r)];};
export function headBounds(e,b){let a=e.a,k=e.k*a.scale,pts=[];let w=a.cast==='adam'?176:142,h=a.cast==='adam'?320:316;
 for(let x of [-w,w])for(let y of [-h,12]){let q=rot([x,y],a.lean+a.headTilt);q=[(q[0]+a.neck[0])*a.facing,(q[1]+a.neck[1])];if(b.night)q=[q[0]-a.hip[0]*a.facing,q[1]-a.hip[1]];q=rot(q,e.rotation||0);pts.push([e.x+q[0]*k,e.y+q[1]*k]);}return pts;}
// Per-shot tightening (EP05 iterasi): the conservative head envelope is far wider
// than the drawn head, so its clamp kept S04/S06/S07/S11/S23 miniature with 40-50%
// empty floor. `head` shrinks only the horizontal envelope used for the zoom/x
// clamp (faces verified in stills, vertical head protection unchanged), `spread`
// raises the action-spread allowance, `yShift` moves the crop centre in source px
// (negative = scene lower / less floor, positive = scene higher / feet above subtitle).
const TIGHT={
 S04:{spread:1240,head:.62,yShift:-55},
 // S06/S07: tighter crop + scene lower so the empty tiled floor under the bed
 // shrinks from ~28% to ~23% of frame height; feet stay above the subtitle
 // panel top (y~1367) while a cue is on screen, heads keep >700px headroom.
 S06:{spread:1240,head:.76,yShift:22,xShift:0},
 S07:{spread:1240,head:.76,yShift:25,xShift:0},
 S11:{spread:1240,head:.76,yShift:38,xShift:0},
 // S18: zoom 2.12-2.26 -> 2.66-2.82 pushes the hall roof/wall band out of the
 // top (~34% -> ~31% to the court line, heads ~770 -> ~740) and enlarges the
 // crowd ~25%; feet/ball stay at/above the subtitle panel top. Edge crowd
 // members crop naturally (arena close-up), front row stays whole.
 S18:{spread:1240,head:.70,yShift:-30,xShift:-30},
 // S21: characters walk toward camera (k .57 -> .73), so the crop starts
 // tighter (1.20) and eases to 1.10; yShift +145 lifts the action out of the
 // lower third (heads ~950-970 -> ~740-810, feet ~1300-1415, above the
 // subtitle panel while cues run) without cutting heads/feet at the sides.
 S21:{spread:1320,head:.74,yShift:145,xShift:4},
 S22:{spread:1180,head:.75,yShift:-67},
 S23:{spread:1210,head:.72,yShift:125}
};
export function framing(s,b){let [mode,a,z,dx,dy,focus,tilt]=D[s.shot.id],p=ease(s.phase),zoom=lerp(a,z,p),es=b.entries;const punch={S02:[.18,.11],S03:[.14,.08],S05:[.23,.07],S10:[.42,.10],S12:[.44,.07],S17:[.35,.09],S20:[.40,.07],S23:[.62,.08],S24:[.54,.05],S25:[.28,.06],S26:[.30,.05],S27:[.22,.05],S28:[.18,.05]}[s.shot.id];if(punch)zoom+=punch[1]*Math.exp(-Math.pow((s.phase-punch[0])/.095,2));let x=540,y=960;const tight=TIGHT[s.shot.id]||{};
 if(focus!=='arena'){
  let relevant=focus==='lead'?[es[0]]:es;let minX=Math.min(...relevant.map(e=>e.x)),maxX=Math.max(...relevant.map(e=>e.x));
  x=(minX+maxX)/2;let midY=relevant.reduce((sum,e)=>sum+e.y,0)/relevant.length;
  let k=relevant.reduce((sum,e)=>sum+e.k*e.a.scale,0)/relevant.length;
  y=focus==='bed'?midY-35:focus==='lower'?midY-290*k:focus==='lead'?midY-490*k:midY-340*k;
  if(b.night){y=focus==='lead'?midY-100:midY-60;}
  y+=tight.yShift||0;x+=tight.xShift||0;
  if(focus==='action'||focus==='pair'){
    let spread=maxX-minX+Math.max(...relevant.map(e=>e.k*e.a.scale))*330;
    zoom=Math.max(1,Math.min(zoom,Math.min(tight.spread||1010,1010)/Math.max(1,spread)));
  }
  // Protect heads (and hands/feet on the bed) without forcing every shot to be a wide shot.
  const points=relevant.flatMap(e=>headBounds(e,b));
  if(b.night&&focus!=='lead'){for(let e of relevant){let a=e.a;for(let foot of a.feet){let q=rot([(foot[0]-a.hip[0])*a.facing,foot[1]-a.hip[1]],e.rotation||0);points.push([e.x+q[0]*e.k*a.scale,e.y+q[1]*e.k*a.scale]);}}}
  let left=Math.max(0,Math.min(...points.map(q=>q[0]))-26),right=Math.min(1080,Math.max(...points.map(q=>q[0]))+26),top=Math.max(0,Math.min(...points.map(q=>q[1]))-32),bottom=Math.min(1920,Math.max(...points.map(q=>q[1]))+32);
  // Never shrink the head envelope to force a tighter crop. Protect the full envelope.
  zoom=Math.max(1,Math.min(zoom,1080/Math.max(1,right-left),1920/Math.max(1,bottom-top)));
  const w=1080/zoom,h=1920/zoom;
  x=clamp(x,Math.max(w/2,right-w/2),Math.min(1080-w/2,left+w/2));
  y=clamp(y,Math.max(h/2,bottom-h/2),Math.min(1920-h/2,top+h/2));
 }
 let w=1080/zoom,h=1920/zoom;
 // Rotation only when the crop has enough overscan in all four directions.
 let pad=tilt?Math.ceil(Math.abs(tilt)*Math.PI/180*960)+3:0;
 if(x-w/2<pad||x+w/2>1080-pad||y-h/2<pad||y+h/2>1920-pad)tilt=0;
 x=clamp(x,w/2,1080-w/2);y=clamp(y,h/2,1920-h/2);
 return {mode,zoom,x,y,w,h,tilt};
}
export const shotDirections=D;
