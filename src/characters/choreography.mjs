import {actorState,CAST,add,rotate,mix,smooth,clamp,handWorld,localPoint,dist,renderActor,propMarkup,babyMarkup} from './rig.mjs';
// All times are inherited editorial cuts. Dialogue/phoneme alignment is deferred.
// Stage positions are rehearsal coordinates, not final environmental blocking.
export const SHOT_POSES=[
 ['test reveal','adam','wife'],['belly reveal','adam','wife'],['coffee nausea','adam'],['hurry','adam','wife'],['sink lean','adam'],['wake','adam','wife'],['request mango','adam','wife'],['mango vendor','mechanic'],['month progression','adam'],['trousers','adam'],['sleep discomfort','adam'],['stand support','adam'],['shoe reveal','adam'],['street walk','father','mechanic'],['workshop rest','mechanic','father'],['phone chat','father','mechanic'],['chat reaction','father','mechanic'],['sport switch','father','mechanic'],['exercise','adam','father','mechanic'],['contraction','adam','wife'],['assisted walk','adam','wife','clinician'],['hand hold','adam','wife'],['baby reveal','adam','wife','clinician'],['cradle','adam','wife'],['family walk','adam','wife'],['gratitude','adam','wife'],['outro','adam','wife'],['audience question','adam','wife']
];
const breath=(f,i=0)=>Math.sin(f*.105+i*1.1);
const blink=(f,i=0)=>{const t=((f+i*23+27)%103);return t<7?Math.sin(t/7*Math.PI):0;};
function base(cast,x,y,scale,opts={}){return {cast,x,y,scale,month:0,view:'front',facing:1,expression:'neutral',...opts};}
function make(config,f,phase,action,i){
 let a={...config};const b=breath(f,i),p=phase;let hip=[0,-228+1.5*b],lean=0,headTilt=1.6*b,expression=a.expression,view=a.view,gestures=['relaxed','relaxed'],foot=[[-48,-24],[48,-24]],mode='idle',armOffsets=[[-12,181],[12,181]];let outfit=a.outfit||'home';let prop=null;let seat=false;
 const pregnant=a.month>=5; if(pregnant){hip[1]+=4;foot=[[-59,-24],[59,-24]];lean=-3;}
 if(a.cast==='adam')switch(action){
 case 'test reveal':expression='surprised';armOffsets=[[-35,125],[-35,76]];gestures[1]='open';prop={type:'test',hand:1};headTilt=-5;break;
 case 'belly reveal':expression='confused';armOffsets=[[35,141],[-35,139]];gestures=['open','open'];break;
 case 'coffee nausea':expression=p<.36?'happy':'worried';armOffsets=[[-18,105],[-70,45]];prop={type:'cup',hand:0};lean=6*smooth(p);break;
 case 'hurry':expression='worried';mode='run';lean=12;break;
 case 'sink lean':hip[1]+=3;expression='worried';view='side';lean=32;armOffsets=[[61,102],[56,109]];headTilt=18;gestures=['open','open'];break;
 case 'wake':expression='worried';hip=[0,-130];seat=true;lean=8;armOffsets=[[18,138],[-31,90]];outfit='night';break;
 case 'request mango':expression='speaking';hip=[0,-130];seat=true;outfit='night';armOffsets=[[24,141],[61,-27]];gestures[1]='point';headTilt=-7;break;
 case 'month progression':a.month=mix(1,7,smooth(p));expression='surprised';armOffsets=[[35,140],[-35,139]];gestures=['open','open'];break;
 case 'trousers':hip=[0,-135];seat=true;expression='embarrassed';lean=12;armOffsets=[[33,165],[-33,165]];prop={type:'fabric',hand:0};break;
 case 'sleep discomfort':hip=[0,-132];seat=true;outfit='night';expression='worried';lean=mix(-16,12,smooth(p));armOffsets=[[5,155],[-12,155]];break;
 case 'stand support':hip=[0,mix(-130,-224,smooth(p))];seat=p<.75;view='side';expression='worried';lean=mix(23,-8,smooth(p));armOffsets=[[-55,143],[68,140]];gestures=['open','open'];break;
 case 'shoe reveal':view='threequarter';expression='confused';lean=10;headTilt=16;armOffsets=[[54,134],[-48,148]];break;
 case 'exercise':outfit='sport';expression='laugh';hip[1]+=12+12*Math.sin(p*2*Math.PI);armOffsets=[[-96,25+48*Math.sin(p*2*Math.PI)],[96,25-48*Math.sin(p*2*Math.PI)]];gestures=['open','open'];break;
 case 'contraction':expression='worried';lean=11;armOffsets=[[34,143],[-34,140]];gestures=['open','open'];break;
 case 'assisted walk':expression='worried';outfit='hospital';mode='walk';lean=7;armOffsets=[[20,141],[-15,146]];break;
 case 'hand hold':hip=[0,-131];seat=true;outfit='hospital';expression='worried';armOffsets=[[34,132],[54,91]];gestures=['open','open'];break;
 case 'baby reveal':hip=[0,-132];seat=true;outfit='hospital';expression='surprised';armOffsets=[[44,105],[-44,105]];gestures=['open','open'];break;
 case 'cradle':case 'family walk':expression='happy';outfit=action==='cradle'?'hospital':'home';if(action==='cradle'){hip=[0,-132];seat=true;}armOffsets=[[39,130],[-39,130]];gestures=['open','open'];break;
 case 'gratitude':expression='happy';armOffsets=[[-18,159],[50,108]];gestures[1]='open';headTilt=6;break;
 case 'outro':expression='laugh';armOffsets=[[-20,161],[72,30]];gestures[1]='open';break;
 case 'audience question':expression='happy';armOffsets=[[-65,92],[65,92]];gestures=['open','open'];break;
 }
 if(a.cast==='wife'){
 expression=['test reveal','belly reveal','wake'].includes(action)?'surprised':['contraction','assisted walk','hand hold'].includes(action)?'worried':['request mango','hurry'].includes(action)?'confused':'happy';
 if(action==='wake'||action==='request mango'||action==='cradle'){hip=[0,-135];seat=true;outfit=action==='cradle'?'home':'night';}
 if(action==='hurry'||action==='assisted walk')mode='walk';
 if(action==='test reveal'||action==='belly reveal'){armOffsets=[[-35,74],[35,140]];gestures[0]='open';}
 if(action==='contraction'||action==='hand hold'||action==='baby reveal'||action==='gratitude'){armOffsets=[[-65,110],[20,145]];gestures[0]='open';}
 }
 if(['mechanic','father'].includes(a.cast)){
 expression=action==='chat reaction'?'surprised':action==='exercise'?'laugh':'happy';
 if(action==='street walk')mode='walk';
 if(action==='mango vendor'){prop={type:'mango',hand:1};armOffsets[1]=[-18,84];}
 if(['workshop rest','phone chat','chat reaction'].includes(action)){hip=[0,-133];seat=true;armOffsets=[[-20,149],[-20,99]];if(action!=='workshop rest')prop={type:'phone',hand:1};}
 if(action==='exercise'||action==='sport switch'){hip[1]+=12+12*Math.sin(p*6.283+i);armOffsets=[[-98,58+30*Math.sin(p*6.283+i)],[98,58-30*Math.sin(p*6.283+i)]];gestures=['open','open'];}
 }
 if(a.cast==='clinician'){expression='happy';if(action==='assisted walk')mode='walk';else armOffsets=[[35,124],[-35,124]];}
 if(mode!=='idle'){
 // Cycle provides local stance/lift phases; in-place preview, actual world root travel is P04.
 const cyc=f*(mode==='run'?.27:.17)+i*1.5;const step=mode==='run'?58:35;hip[1]=-199+5*Math.sin(cyc*2);foot=[[-43+step*Math.sin(cyc),-24-Math.max(0,Math.cos(cyc))*32],[43-step*Math.sin(cyc),-24-Math.max(0,-Math.cos(cyc))*32]];armOffsets=[[-20+36*Math.sin(cyc+Math.PI),145],[20+36*Math.sin(cyc),145]];
 }
 if(seat){foot=[[-56,-24],[56,-24]];}
 const half=view==='front'?70:view==='side'?32:54;const shoulders=[add(hip,rotate([-half,-188],lean)),add(hip,rotate([half,-188],lean))];
 const hands=shoulders.map((q,j)=>add(q,rotate(add(armOffsets[j],[1.5*b,2*b]),lean*.35)));
 return {...actorState({...a,hip,lean,headTilt,expression,view,gestures,hands,feet:foot,blink:blink(f,i),look:[2*Math.sin(f*.04+i),1],outfit}),prop,seat,mode};
}
export function frameState(timeline,f){
 if(!Number.isInteger(f)||f<0||f>=timeline.durationInFrames)throw Error('Invalid frame');const idx=timeline.shots.findIndex(s=>f>=s.startFrame&&f<s.endFrame);const shot=timeline.shots[idx];const [action,...ids]=SHOT_POSES[idx],phase=(f-shot.startFrame)/Math.max(1,shot.endFrame-shot.startFrame-1);const size=ids.length===1?1.05:ids.length===2?.79:.58;let xs=ids.length===1?[540]:ids.length===2?[310,765]:[218,540,865];
 if(action==='hand hold'||action==='contraction'||action==='gratitude')xs=[384,696];
 const actors=ids.map((cast,i)=>{let month=cast==='adam'?(idx<8?1:idx<22?7:0):['mechanic','father'].includes(cast)?(idx===7?0:5+i):0; if(idx>=19&&idx<=21&&cast==='adam')month=9;const view=cast==='adam'&&[3,4,11,12,20].includes(idx)?'threequarter':'front';let facing=1;if(cast==='wife'&&view!=='front')facing=-1;return make(base(cast,xs[i],1420,size*CAST[cast].scale,{month,view,facing}),f,phase,action,i);});
 let shared=null;let baby=null;
 if(['hand hold','contraction','gratitude'].includes(action)){
 const [a,w]=actors;const x=(a.x+w.x)/2;const y=action==='hand hold'?a.y+(a.hip[1]-157)*a.scale:a.y+(a.hip[1]-68)*a.scale;const target=[x,y];
 const updated=(v,j)=>{const hands=v.hands.map((p,i)=>i===j?localPoint(v,target):p);return {...actorState({...v,hands}),prop:v.prop,seat:v.seat,mode:v.mode};};
 actors[0]=updated(a,1);actors[1]=updated(w,0);shared={target,error:dist(handWorld(actors[0],1),handWorld(actors[1],0))};
 }
 if(['baby reveal','cradle','family walk'].includes(action)){
 const i=action==='baby reveal'?2:0;const a=actors[i];const center=[a.x,a.y+(a.hip[1]-72)*a.scale];const offsets=[[-55,27],[55,27]];const hands=offsets.map(p=>localPoint(a,add(center,p.map(v=>v*a.scale))));actors[i]={...actorState({...a,hands}),prop:a.prop,seat:a.seat,mode:a.mode};baby={actor:i,center,scale:a.scale,contacts:offsets.map((p,j)=>dist(handWorld(actors[i],j),add(center,p.map(v=>v*a.scale))))};
 }
 return {f,shot,action,phase,actors,shared,baby};
}
export function stageSVG(s,{labels=true}={}){
 const seat=a=>a.seat?`<g transform="translate(${a.x} ${a.y}) scale(${a.scale})"><rect x="-105" y="${a.hip[1]+20}" width="210" height="27" rx="9" fill="#b39d86" stroke="#8a7662" stroke-width="3"/><path d="M-83 ${a.hip[1]+47} V0 M83 ${a.hip[1]+47} V0" stroke="#8a7662" stroke-width="12"/></g>`:'';
 let props=s.actors.map(a=>a.prop?`<g transform="translate(${a.x} ${a.y}) scale(${a.scale*a.facing} ${a.scale})">${propMarkup(a.prop.type,a.arms[a.prop.hand].end,-12,{skin:a.p.skin,shade:a.p.shade})}</g>`:'').join('');
 const baby=s.baby?`<g transform="translate(${s.baby.center.join(' ')}) scale(${s.baby.scale})">${babyMarkup([0,0],0)}</g>`:'';
 const contacts=s.baby? s.actors[s.baby.actor].arms.map((arm,i)=>{const a=s.actors[s.baby.actor],p=handWorld(a,i);return `<ellipse cx="${p[0]}" cy="${p[1]+7*a.scale}" rx="${15*a.scale}" ry="${20*a.scale}" fill="${a.p.skin}" stroke="${a.p.shade}" stroke-width="${2*a.scale}"/>`;}).join(''):'';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920"><defs><linearGradient id="bg" x2=".2" y2="1"><stop stop-color="#f6eee3"/><stop offset="1" stop-color="#d8d8cb"/></linearGradient></defs><rect width="1080" height="1920" fill="url(#bg)"/><path d="M0 1420 H1080 V1920 H0Z" fill="#d2c9b8"/><path d="M0 1420 H1080" stroke="#9d9a8e" stroke-width="3"/>${s.actors.map(seat).join('')}${s.actors.map((a,i)=>renderActor(a,`actor-${i}`)).join('')}${props}${baby}${contacts}${labels?`<g font-family="Arial,sans-serif" fill="#394a52"><text x="60" y="100" font-size="28" letter-spacing="3">AEYDAM / EP05 / CHARACTER LAB</text><text x="60" y="165" font-size="46" font-weight="bold">${s.shot.id} · ${s.action}</text><text x="60" y="210" font-size="27">Frame ${s.f} · ${ (s.f/30).toFixed(2)} s · rehearsal only</text>${s.actors.map(a=>`<text x="${a.x}" y="1490" text-anchor="middle" font-size="28">${a.cast}${a.month?' · '+a.month.toFixed(1)+' bln':''}</text>`).join('')}<text x="60" y="1830" font-size="26">P02 • Environment, final camera &amp; sound design pending</text></g>`:''}</svg>`;
}
