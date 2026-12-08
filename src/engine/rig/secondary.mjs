import {renderRig,track,clamp} from './rig.mjs';
// Frame-pure damped response: finite history of the *authored* local motion.
// A step change induces a lagging, decaying oscillation, no persistent state.
export function lag(frame,driver,{fps=30,frequency=2.8,decay=7,history=1.4}={}) {
 let out=0;
 for(let i=0;i<Math.ceil(history*fps);i++){
  const j=frame-i;if(j<=0)break;
  const t=i/fps,delta=driver(j)-driver(j-1);
  out-=delta*Math.exp(-decay*t)*Math.cos(2*Math.PI*frequency*t);
 }
 return out;
}
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const fmt=x=>String(Number(x.toFixed(3)));
// Apply a smooth anchored deformation to control points, not a raster crop.
// The approved assets use absolute M/L/H/V/Q/C/Z commands only.
export function warpPath(d,warp){
 const tokens=d.match(/[A-Za-z]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?/g)||[];
 let i=0,cmd='',x=0,y=0,start=[0,0],out=[];
 const sizes={M:2,L:2,H:1,V:1,Q:4,C:6};
 while(i<tokens.length){
  if(/^[A-Za-z]$/.test(tokens[i])){cmd=tokens[i++];if(cmd==='Z'){out.push('Z');[x,y]=start;cmd='';continue;}}
  const n=sizes[cmd];if(!n||i+n>tokens.length)throw Error('Unsupported SVG path command '+cmd);
  const a=tokens.slice(i,i+n).map(Number);i+=n;if(a.some(v=>!Number.isFinite(v)))throw Error('Invalid path');
  if(cmd==='H'||cmd==='V'){if(cmd==='H')x=a[0];else y=a[0];out.push('L'+warp(x,y).map(fmt).join(' '));continue;}
  const coords=[];for(let k=0;k<n;k+=2)coords.push(...warp(a[k],a[k+1]).map(fmt));
  x=a[n-2];y=a[n-1];out.push(cmd+coords.join(' '));if(cmd==='M'){start=[x,y];cmd='L';}
 }
 return out.join(' ');
}
function group(svg,id,fn){
 const m=new RegExp(`<g\\b[^>]*\\bid="${id}"[^>]*>`).exec(svg);if(!m)return svg;
 const tags=/<\/?g\b[^>]*>/g;tags.lastIndex=m.index;let depth=0,t;
 while((t=tags.exec(svg))){if(t[0].startsWith('</'))depth--;else if(!t[0].endsWith('/>'))depth++;if(depth===0)return svg.slice(0,m.index)+fn(svg.slice(m.index,tags.lastIndex))+svg.slice(tags.lastIndex);}
 throw Error('Unclosed group '+id);
}
function warpGroup(svg,id,warp){return group(svg,id,s=>s.replace(/<path\b[^>]*>/g,tag=>tag.replace(/\bd="([^"]+)"/,(_,d)=>`d="${warpPath(d,warp)}"`)).replace(/<(circle|ellipse)\b[^>]*>/g,tag=>{
 const x=/\bcx="([^"]+)"/.exec(tag),y=/\bcy="([^"]+)"/.exec(tag);if(!x||!y)return tag;
 const [nx,ny]=warp(+x[1],+y[1]);return tag.replace(/\bcx="[^"]+"/,`cx="${fmt(nx)}"`).replace(/\bcy="[^"]+"/,`cy="${fmt(ny)}"`);
 }));}
export const coatIds={front:'hoodie-torso',threequarter:'coat-threequarter',side:'coat-side',back:'coat-back'};
export function hairWarp(x,y,sway,view){const w=smooth((y-65)/(view==='back'||view==='side'?245:155));return [x+sway*w,y-0.12*Math.abs(sway)*w];}
export function coatWarp(x,y,sway,view){const w=smooth((y-500)/140),center=view==='side'?235:view==='threequarter'?230:212;return [x+sway*w,y-0.16*Math.abs(sway)*w-0.035*sway*(x-center)*w/10];}
export function applySecondary(svg,{view='front',prefix='actor',hair=0,coat=0}={}){
 if(!/^[a-zA-Z][\w-]*$/.test(prefix)||!coatIds[view])throw Error('Invalid rig target');
 if(!Number.isFinite(hair)||!Number.isFinite(coat))throw Error('Invalid motion');
 hair=clamp(hair,-12,12);coat=clamp(coat,-25,25);
 if(hair){const ids=view==='back'?['hair-back']:['hair-back','hair-main','bang-R','bang-L','bang-near','bang-far'];for(const id of ids)svg=warpGroup(svg,`${prefix}-${id}`,(x,y)=>hairWarp(x,y,hair,view));}
 if(coat)svg=warpGroup(svg,`${prefix}-${coatIds[view]}`,(x,y)=>coatWarp(x,y,coat,view));
 return svg;
}
export function secondaryAt(frame,{headDriver=()=>0,bodyDriver=()=>0,windDriver=()=>0,fps=30}={}){
 const h=lag(frame,headDriver,{fps,frequency:3.0,decay:9});
 const c=lag(frame,bodyDriver,{fps,frequency:1.65,decay:4.6});
 const w=windDriver(frame);
 return {hair:clamp(h*1.8+0.6*w+0.55*lag(frame,windDriver,{fps,frequency:2.4,decay:6}),-12,12),coat:clamp(c*3.2+1.35*w+0.85*lag(frame,windDriver,{fps,frequency:1.5,decay:4}),-25,25)};
}
export function renderSecondaryRig(pose={},motion={}){const result=renderRig(pose);return {...result,svg:applySecondary(result.svg,{view:pose.view,prefix:pose.prefix,...motion})};}
