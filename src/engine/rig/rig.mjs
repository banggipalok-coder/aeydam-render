import {cast,cues} from './assets.mjs';
import {handMarkup,attachmentPoint,GESTURES} from './gesture-renderer.mjs';
import {renderSpeech} from './mouth.mjs';
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
export const cue=(f,a,b)=>ease((f-a)/(b-a));
export const track=(f,keys)=>{if(f<=keys[0][0])return keys[0][1];for(let i=1;i<keys.length;i++){const [b,y]=keys[i],[a,x]=keys[i-1];if(f<=b)return x+(y-x)*cue(f,a,b)}return keys.at(-1)[1]};
const rad=x=>x*Math.PI/180,deg=x=>x*180/Math.PI;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
export function rotatePoint(p,c,a){const x=p[0]-c[0],y=p[1]-c[1],r=rad(a);return [c[0]+x*Math.cos(r)-y*Math.sin(r),c[1]+x*Math.sin(r)+y*Math.cos(r)]}
const angle=p=>Math.atan2(p[1],p[0]);
const dist=(a,b)=>Math.hypot(...sub(a,b));
const norm=a=>((a+180)%360+360)%360-180;
// IK from actual artwork bone lengths; bend outward for front stance.
export function legIK(hip,knee,ankle,shift,target,branch){
 const h=add(hip,shift),v=sub(target,h),a=dist(hip,knee),b=dist(knee,ankle),d=dist(target,h);
 const reach=clamp(d,Math.abs(a-b)+1e-7,a+b-1e-7),phi=angle(v),alpha=Math.acos(clamp((a*a+reach*reach-b*b)/(2*a*reach),-1,1));
 const k=add(h,[a*Math.cos(phi+branch*alpha),a*Math.sin(phi+branch*alpha)]);
 const u=norm(deg(angle(sub(k,h))-angle(sub(knee,hip))));
 const l=norm(deg(angle(sub(target,k))-angle(sub(ankle,knee)))-u);
 const actual=add(rotatePoint(rotatePoint(ankle,knee,l),hip,u),shift);
 return {upper:u,lower:l,foot:-u-l,actual,error:dist(actual,target),reachable:d<=a+b&&d>=Math.abs(a-b)};
}
function bounds(svg,id){const re=new RegExp(`<g\\b[^>]*\\bid="${id}"[^>]*>`);const m=re.exec(svg);if(!m)throw Error('Missing group '+id);const tags=/<\/?g\b[^>]*>/g;tags.lastIndex=m.index;let depth=0,t;while((t=tags.exec(svg))){if(t[0].startsWith('</'))depth--;else if(!t[0].endsWith('/>'))depth++;if(depth===0)return [m.index,m.index+m[0].length,t.index,tags.lastIndex];}throw Error('Unclosed '+id)}
function contents(svg,id,markup){const [a,b,c,d]=bounds(svg,id);return svg.slice(0,b)+markup+svg.slice(c)}
function transform(svg,id,tr){const [a,b]=bounds(svg,id),tag=svg.slice(a,b);const old=/\btransform="([^"]*)"/.exec(tag);return svg.slice(0,a)+tag.replace(/\s+transform="[^"]*"/,'').slice(0,-1)+` transform="${tr}${old?' '+old[1]:''}">`+svg.slice(b)}
const rot=(p,a)=>`rotate(${a} ${p[0]} ${p[1]})`;
export function renderRig({character='Adam',view='front',expression='neutral',frame=0,fps=30,angles={},shift=[0,0],hands={},blink=0,look=[0,0],speech=false,plantFeet=false,prefix='actor',speechCues=cues,foreground=[]}={}){
 const data=cast[character];if(!data)throw Error('Unknown character '+character);const {views,expressions,manifest}=data;
 if(!views[view])throw Error('Unknown view');
 if(view!=='front'&&(speech||Object.keys(hands).length||expression!=='neutral'))throw Error('Face/hand packs currently support front only');
 if(!/^[a-zA-Z][\w-]*$/.test(prefix))throw Error('Invalid prefix');
 const p=manifest[view].pivots;let svg=view==='front'?expressions[expression]:views[view];if(!svg)throw Error('Unknown expression');
 let a={...angles},feet={};
 if(plantFeet){if(view!=='front')throw Error('Foot IK demo supports front only');for(const s of ['R','L']){const h=p[`leg-${s}-upper`],k=p[`leg-${s}-lower`],ank=p[`foot-${s}`];const sol=legIK(h,k,ank,shift,ank,s==='R'?1:-1);if(!sol.reachable)throw Error('Unreachable planted stance');a[`leg-${s}-upper`]=sol.upper;a[`leg-${s}-lower`]=sol.lower;a[`foot-${s}`]=sol.foot;feet[s]=sol;}}
 if(speech)svg=renderSpeech(svg,speechCues,frame,fps,expression);
 const pts={};for(const s of Object.keys(hands)){const h=hands[s];let markup=handMarkup(h.pose,s,h).replaceAll('#ffc7a0',data.palette.skin_light).replaceAll('#d78f70',data.palette.skin_dark);if(character==='Raka'&&s==='L'){markup+='<rect x="350" y="531" width="30" height="12" rx="4" fill="#333A39"/><rect x="357" y="528" width="16" height="17" rx="4" fill="#252D2D" stroke="#89958D" stroke-width="2"/>';}svg=contents(svg,'hand-'+s,markup);const pt=attachmentPoint(h.pose,s,h.rotation);if(pt){let w=pt;for(const id of [`arm-${s}-lower`,`arm-${s}-upper`,'upper-body'])w=rotatePoint(w,p[id],a[id]??0);pts[s]=add(w,shift)}}
 for(const [id,val] of Object.entries(a)){if(!p[id]||!Number.isFinite(val))throw Error('Invalid joint '+id);if(id==='character'||id.startsWith('eye-')||id.startsWith('hand-')||id==='mouth')throw Error('Use dedicated controller for '+id);svg=transform(svg,id,rot(p[id],val));}
 if(shift[0]||shift[1])svg=transform(svg,'character',`translate(${shift.join(' ')})`);
 for(const side of view==='front'?['R','L']:view==='side'?['near']:view==='threequarter'?['near','far']:[]){const id='eye-'+side;const q=p[id];if(blink>0)svg=transform(svg,id,`translate(0 ${q[1]*clamp(blink,0,.96)}) scale(1 ${1-clamp(blink,0,.96)})`);if((look[0]||look[1])&&svg.includes(`id="iris-${side}"`))svg=transform(svg,'iris-'+side,`translate(${clamp(look[0],-3,3)} ${clamp(look[1],-2,2)})`)}
 for(const side of foreground){const id='arm-'+side+'-upper';const [a,b,c,d]=bounds(svg,id),arm=svg.slice(a,d);svg=svg.slice(0,a)+svg.slice(d);const [, ,end]=bounds(svg,'upper-body');svg=svg.slice(0,end)+arm+svg.slice(end);}
 svg=svg.replace(/\bid="([^"]+)"/g,(_,id)=>`id="${prefix}-${id}"`).replace(/url\(#([^)]*)\)/g,(_,id)=>`url(#${prefix}-${id})`);
 return {svg,feet,attachments:pts};
}
