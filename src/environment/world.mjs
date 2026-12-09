import {frameState} from '../characters/choreography.mjs';
import {renderActor,propMarkup,babyMarkup,handWorld} from '../characters/rig.mjs';
import {SETS,seating} from './sets.mjs';
import {R,P,E,G,L,T} from './props.mjs';
export function worldState(t,f){const s=frameState(t,f);if(!SETS[s.shot.location])throw Error('Missing set '+s.shot.location);return s;}
// Compositing in explicit layers: background, furniture, actor-depth order, attached props, held baby, foreground detail.
export function worldSVG(s,{debug=false}={}){
 const loc=s.shot.location,night=loc==='kamar-tengah-malam';
 const props=s.actors.map(a=>a.prop?`<g transform="translate(${a.x} ${a.y}) scale(${a.scale*a.facing} ${a.scale})">${propMarkup(a.prop.type,a.arms[a.prop.hand].end,-12,{skin:a.p.skin,shade:a.p.shade})}</g>`:'').join('');
 const baby=s.baby?`<g transform="translate(${s.baby.center.join(' ')}) scale(${s.baby.scale})">${babyMarkup([0,0],0)}</g>`:'';
 const contacts=s.baby?s.actors[s.baby.actor].arms.map((arm,i)=>{const a=s.actors[s.baby.actor],p=handWorld(a,i);return E(p[0],p[1]+7*a.scale,15*a.scale,20*a.scale,a.p.skin,`stroke="${a.p.shade}" stroke-width="${2*a.scale}"`)}).join(''):'';
 // This is an environment rehearsal framing, deliberately not final P05 camera.
 const zoom=s.actors.length===1?1.13:s.actors.length===2?1.10:1.02; const dy= s.actors.length===1?-65:-55;
 const scene=SETS[loc](s);
 const front=s.shot.id==='S05'?E(773,1420,92,16,'#304c4a22')+P('M730 1168 H809 L800 1418 H738Z','#e5eae0')+E(770,1160,121,39,'#f4f2e8','stroke="#9caca5" stroke-width="3"')+E(775,1154,90,24,'#a7c3bf')+P('M822 1153 V1111 Q822 1090 798 1090 H781','none','stroke="#7d9291" stroke-width="10" stroke-linecap="round"')+P('M650 1160 Q770 1197 891 1160 L881 1183 Q770 1220 661 1183Z','#d9e1d9'):' ';
 const cast=s.actors.map((a,i)=>({a,i})).sort((a,b)=>a.a.y-b.a.y||a.i-b.i);
 const shadows=cast.map(({a})=>E(a.x,a.y+5,110*a.scale,17*a.scale,'#25332f30')).join('');
 const vignette=night?'#24304d':'#73563c';
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920"><defs><linearGradient id="wallwash" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="#ffffff" stop-opacity=".23"/><stop offset="1" stop-color="#746658" stop-opacity=".13"/></linearGradient><radialGradient id="setvignette"><stop offset=".52" stop-color="${vignette}" stop-opacity="0"/><stop offset="1" stop-color="${vignette}" stop-opacity=".18"/></radialGradient></defs>${R(0,0,1080,1920,night?'#303b50':'#d5c8b4')}<g transform="translate(540 ${960+dy}) scale(${zoom}) translate(-540 -960)">${scene}${shadows}${seating(s)}${cast.map(({a,i})=>renderActor(a,`p03-actor-${i}`)).join('')}${props}${baby}${contacts}${front}</g>${R(0,0,1080,1920,'url(#setvignette)')}${debug?T(540,100,`${s.shot.id} • ${loc}`,30,night?'#eee7d7':'#3b5354'):''}</svg>`;
 // CairoSVG and browser both support rgba(); eight-digit hex is not portable across rasterizers.
 return svg.replace(/#([0-9a-fA-F]{8})(?=["\'])/g,(_,h)=>`rgba(${parseInt(h.slice(0,2),16)},${parseInt(h.slice(2,4),16)},${parseInt(h.slice(4,6),16)},${(parseInt(h.slice(6,8),16)/255).toFixed(4)})`);
}
