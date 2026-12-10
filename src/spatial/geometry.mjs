// Perspective scene graph in metres. All surfaces have world-space vertices.
export const add=(a,b)=>a.map((x,i)=>x+b[i]);
export const sub=(a,b)=>a.map((x,i)=>x-b[i]);
export const mul=(a,k)=>a.map(x=>x*k);
export const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit=a=>mul(a,1/(Math.hypot(...a)||1));
const n=x=>Number(x.toFixed(2));
export const camera=(eye,target,focal=1250)=>{const f=unit(sub(target,eye)),r=unit(cross([0,1,0],f)),u=cross(f,r);return {eye,f,r,u,focal};};
export const view=(c,p)=>{let v=sub(p,c.eye);return [dot(v,c.r),dot(v,c.u),dot(v,c.f)]};
export const screen=(c,p)=>{const [x,y,z]=view(c,p);return [540+c.focal*x/z,960-c.focal*y/z,z]};
export const fmt=p=>p.map(n).join(',');
const near=.22;
function clip(v){let out=[];for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length],ai=a[2]>=near,bi=b[2]>=near;if(ai)out.push(a);if(ai!==bi)out.push(add(a,mul(sub(b,a),(near-a[2])/(b[2]-a[2]))));}return out;}
function tint(hex,k){const v=hex.replace('#','');return '#'+[0,2,4].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(v.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('');}
const light=unit([-0.45,0.9,-0.55]);
export class Scene {
 constructor(){this.shell=[];this.decals=[];this.groups=[];this.current=null;}
 group(name,anchor,fn){const g={name,anchor,faces:[],marks:[]};this.groups.push(g);let prev=this.current;this.current=g;fn();this.current=prev;}
 face(v,color,opts={}){let p={v,color,flat:opts.flat||false,stroke:opts.stroke};(opts.layer==='shell'?this.shell:opts.layer==='decal'?this.decals:this.current?.faces||this.shell).push(p);}
 box(x,y,z,w,h,d,color,opts={}){const p=[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]];for(let idx of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])this.face(idx.map(i=>p[i]),color,opts);}
 quad(x,y,z,w,h,color,opts={}){this.face([[x,y,z],[x,y+h,z],[x+w,y+h,z],[x+w,y,z]],color,opts);}
 floor(x,z,w,d,color,y=0,opts={}){this.face([[x,y,z],[x,y,z+d],[x+w,y,z+d],[x+w,y,z]],color,opts);}
 line(a,b,width,color){let v=sub(b,a),r=unit([-v[2],0,v[0]]);if(Math.hypot(...r)<.1)r=[1,0,0];r=mul(r,width/2);this.face([add(a,r),sub(a,r),sub(b,r),add(b,r)],color,{flat:true,layer:'decal'});}
 cylinder(x,y,z,r,h,color,steps=12){for(let i=0;i<steps;i++){let a=i*2*Math.PI/steps,b=(i+1)*2*Math.PI/steps;let p=[x+r*Math.cos(a),y,z+r*Math.sin(a)],q=[x+r*Math.cos(b),y,z+r*Math.sin(b)];this.face([p,add(p,[0,h,0]),add(q,[0,h,0]),q],color);}this.face(Array.from({length:steps},(_,i)=>[x+r*Math.cos(-i*2*Math.PI/steps),y+h,z+r*Math.sin(-i*2*Math.PI/steps)]),color);}
 ellipsoid(x,y,z,rx,ry,rz,color,steps=10,rings=5){for(let j=0;j<rings;j++){let a=-Math.PI/2+j*Math.PI/rings,b=a+Math.PI/rings;const pt=(t,k)=>[x+rx*Math.cos(t)*Math.cos(k),y+ry*Math.sin(t),z+rz*Math.cos(t)*Math.sin(k)];for(let i=0;i<steps;i++){let p=i*2*Math.PI/steps,q=p+2*Math.PI/steps;this.face([pt(a,p),pt(b,p),pt(b,q),pt(a,q)],color);}}}
 beam(a,b,w,color){let v=unit(sub(b,a)),r=mul(unit(cross(v,Math.abs(v[1])>.94?[0,0,1]:[0,1,0])),w/2),u=mul(unit(cross(v,r)),w/2);let p=[add(add(a,r),u),add(sub(a,r),u),sub(sub(a,r),u),sub(add(a,r),u)],q=p.map(x=>add(x,sub(b,a)));for(let i=0;i<4;i++)this.face([p[i],q[i],q[(i+1)%4],p[(i+1)%4]],color);this.face(p,color);this.face(q.slice().reverse(),color);}
 label(p,text,size=.18,color='#f4e7cb'){if(!this.current)throw Error('label must be in group');this.current.marks.push({p,text,size,color});}
}
function faceSVG(c,p,ambient){const v=clip(p.v.map(x=>view(c,x)));if(v.length<3)return '';const pts=v.map(([x,y,z])=>[540+c.focal*x/z,960-c.focal*y/z]);if(pts.every(a=>a[0]<0)||pts.every(a=>a[0]>1080)||pts.every(a=>a[1]<0)||pts.every(a=>a[1]>1920))return '';const normal=unit(cross(sub(p.v[1],p.v[0]),sub(p.v[2],p.v[0])));const k=p.flat?1:(.76+.24*Math.max(0,dot(normal,light)))*ambient;let fill=tint(p.color,k);
 if(c.lighting){const l=c.lighting,d=Math.max(0,dot(normal,l.dir)),rgb=h=>[0,2,4].map(i=>parseInt(h.replace('#','').slice(i,i+2),16));const base=rgb(p.color),fog=rgb(l.fog),z=v.reduce((sum,q)=>sum+q[2],0)/v.length;const haze=Math.min(.25,1-Math.exp(-Math.max(0,z-5)*l.density));fill='#'+base.map((b,i)=>{let diffuse=p.flat?1:(l.fill[i]*.77+l.key[i]*(.25+.48*d));let lit=b*diffuse*l.exposure;lit=lit>215?215+40*(1-Math.exp(-(lit-215)/40)):lit;return Math.round(Math.max(0,Math.min(255,lit*(1-haze)+fog[i]*haze))).toString(16).padStart(2,'0');}).join('');}return `<polygon points="${pts.map(fmt).join(' ')}" fill="${fill}" stroke="${fill}" stroke-width="0.55" stroke-linejoin="round"/>`;}
const avg=(p,c)=>p.v.reduce((s,x)=>s+view(c,x)[2],0)/p.v.length;
export function facesSVG(c,faces,ambient=1,sort=false){return (sort?faces.slice().sort((a,b)=>avg(b,c)-avg(a,c)):faces).map(p=>faceSVG(c,p,ambient)).join('');}
export function groupSVG(c,g,ambient){return facesSVG(c,g.faces,ambient,true)+g.marks.map(m=>{let [x,y,z]=screen(c,m.p);if(z<near)return '';return `<text x="${n(x)}" y="${n(y)}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="${n(m.size*c.focal/z)}" fill="${m.color}">${m.text.replaceAll('&','&amp;').replaceAll('<','&lt;')}</text>`;}).join('');}
export const depth=(c,p)=>view(c,p)[2];
