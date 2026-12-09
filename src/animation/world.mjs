// P04 uses unchanged P03B metric sets. Individual projected actor anchors and
// authored contact groups are explicit; this is not rigid-body physics.
import {animationState,extraActor} from './choreography.mjs';
import {renderActor,propMarkup,babyMarkup,handWorld,handMarkup,actorState} from '../characters/rig.mjs';
import {camera,screen,depth,facesSVG,groupSVG,Scene,add,mul} from '../spatial/geometry.mjs';
import {shotCamera,staging} from '../spatial/world.mjs';
import {createSet,ENVIRONMENTS,furniture} from '../spatial/sets.mjs';
const cache=new Map();const getSet=l=>{if(!cache.has(l))cache.set(l,createSet(l));return cache.get(l);};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmt=n=>n.toFixed(3);
const SINK=[.60,.94,.56];
const rim=[ [.46,.97,.37],[.72,.97,.39] ];
function atHeight(c,x,y,h=0){const ray=add(c.f,add(mul(c.r,(x-540)/c.focal),mul(c.u,(960-y)/c.focal)));return add(c.eye,mul(ray,(h-c.eye[1])/ray[1]));}
function actorMarkup(a,id){let m=renderActor({...a,hideLocalShadow:true},id);if(a.prop?.type==='fabric'){const [l,r]=a.arms.map(x=>x.end);m+=`<g transform="translate(${a.x} ${a.y}) scale(${a.scale*a.facing} ${a.scale})"><path d="M${l.join(' ')} Q${(l[0]+r[0])/2} ${Math.max(l[1],r[1])+15} ${r.join(' ')} L${r[0]-7} ${r[1]+68} L${(l[0]+r[0])/2+12} ${Math.max(l[1],r[1])+68} L${(l[0]+r[0])/2} ${Math.max(l[1],r[1])+33} L${(l[0]+r[0])/2-12} ${Math.max(l[1],r[1])+68} L${l[0]+7} ${l[1]+68}Z" fill="#8092a5" stroke="#45586b" stroke-width="3"/></g>`;}else if(a.prop)m+=`<g transform="translate(${a.x} ${a.y}) scale(${a.scale*a.facing} ${a.scale})">${propMarkup(a.prop.type,a.arms[a.prop.hand].end,-12,{skin:a.p.skin,shade:a.p.shade})}</g>`;return m;}
function projected(a,c,p,k,id,{hip=null,rotation=0}={}){let [x,y,z]=screen(c,p);let h=hip||[a.x,a.y];return {name:id,z,x,y,p,k,a,rotation,markup:()=>`<g data-blocking="${id}" transform="translate(${fmt(x)} ${fmt(y)}) rotate(${fmt(rotation)}) scale(${fmt(k)}) translate(${-h[0]} ${-h[1]})">${actorMarkup(a,id)}</g>`};}
function shadow(c,p,k=.3){let pts=[];for(let i=0;i<20;i++){let q=i*2*Math.PI/20;pts.push(screen(c,[p[0]+k*Math.cos(q),.031,p[2]+.60*k*Math.sin(q)]).slice(0,2).map(fmt).join(','));}return `<polygon points="${pts.join(' ')}" fill="#24343c" opacity=".17"/>`;}
function sharedMarkup(s,st){const order=s.shot.id==='S23'?[1,2,0]:s.actors.map((_,i)=>i);let actors=order.map(i=>actorMarkup(s.baby&&i===s.baby.actor?{...s.actors[i],hideHands:[0,1]}:s.actors[i],'p04-main-'+i)).join('');if(s.baby){let b=s.baby,a=s.actors[b.actor];actors+=`<g transform="translate(${b.center.join(' ')}) scale(${b.scale})">${babyMarkup([0,0],0)}</g>`+a.arms.map((_,i)=>handMarkup(handWorld(a,i),i===0?-128:128,a.p,'open',i===0?-1:1,a.scale*.78)).join('');}return `<g transform="translate(${st.cx} ${st.cy}) scale(${st.k}) translate(-540 -1420)">${actors}</g>`;}
// Fixed screen reference per shot is inverted into world anchors. During motion the
// world point travels independently of the camera; scaling follows perspective.
export function blocking(s,c=shotCamera(s)){
 const ref=shotCamera({...s,phase:.5}),st=staging(s,ref),base=staging(s,c);let entries=[];const shared=Boolean(s.shared||s.baby),night=['S06','S07','S11'].includes(s.shot.id);
 if(night){
   // Bed oriented across image plane; pelvis remains on mattress during lying-to-sit rotation.
   let p=[0,.61,.8];let center=screen(c,p);let count=s.actors.length;let k=Math.min(base.k,c.lighting?(count===2?.70:.96):(count===2?.79:1.05));
   for(let i=0;i<count;i++){let a=s.actors[i],hip=[a.x+a.hip[0]*a.scale*a.facing,a.y+a.hip[1]*a.scale];let x=count===1?center[0]+(c.lighting?45:120):center[0]+(i?1:-1)*(c.lighting?175:205);let y=center[1]-12;let world=atHeight(c,x,y,.61);entries.push(projected(a,c,world,k,'p04-main-'+i,{hip,rotation:a.rotation}));}
   return {entries,base,shared:false,night:true,bedCenter:p};
 }
 if(shared){let dx=s.actors[0].rootOffset?.[0]||0;if(dx){let center=screen(c,add(base.anchor,[dx,0,0]));base.cx+=center[0]-screen(c,base.anchor)[0];}for(let i=0;i<base.actors.length;i++){let a=base.actors[i];entries.push({a:s.actors[i],p:atHeight(c,a.screenX+(base.cx-staging(s,c).cx),a.screenY),x:a.screenX,y:a.screenY,k:base.k,name:'p04-main-'+i,z:depth(c,base.anchor)});}return {entries,base,shared:true,night:false};}
 for(let i=0;i<s.actors.length;i++){let a=s.actors[i],q=st.actors[i],p0=atHeight(ref,q.screenX,q.screenY),p=add(p0,a.rootOffset||[0,0,0]);let k=st.k*depth(ref,p0)/depth(c,p);let xy=screen(c,p);
  // Preserve usable vertical portrait framing. Bound endpoints before projecting back to a metric floor anchor.
  let margin=155*a.scale*k;let x=clamp(xy[0],margin+20,1060-margin);if(x!==xy[0])p=atHeight(c,x,xy[1]);
  if(s.shot.id==='S05'){const [x,y]=screen(c,p);const blend=Math.min(1,s.phase/.20);let goals=rim.map((v,j)=>{let [hx,hy]=screen(c,v);let target=[(hx-x)/(k*a.scale*a.facing),(hy-y)/(k*a.scale)];return a.hands[j].map((n,k)=>n+(target[k]-n)*blend);});let fixed=actorState({...a,hands:goals,armBend:[1,1]});a={...fixed,prop:a.prop,seat:a.seat,mode:a.mode};}
  entries.push(projected(a,c,p,k,'p04-main-'+i));}
 return {entries,base,shared:false,night:false};
}
function crowd(s,c){let out=[],sec=s.f/30;let id=s.shot.id;
 const addActor=(p,i,active,cast,month=0,kScale=1,direction)=>{let q=screen(c,p);if(q[2]<.5||q[0]<-220||q[0]>1300||q[1]<-100||q[1]>2120)return;let a=extraActor(cast,i,sec,{active,month,direction}),k=c.focal/q[2]*1.77/720*kScale;out.push(projected(a,c,p,k,'p04-extra-'+i));};
 if(id==='S18'||id==='S19'){
  // S18 futsal crowd pulled nearer/tighter (was z 9-15.3, figures ~5% of frame):
  // with the closer S18 crop the front rows read as people, not miniatures.
  let pts=id==='S18'?Array.from({length:18},(_,i)=>[(-2.5+(i%6))*2.05,0,7.4+Math.floor(i/6)*2.7]):Array.from({length:12},(_,i)=>[(-1.5+i%4)*2.1,0,5.8+Math.floor(i/4)*2.7]);
  pts.forEach((p,i)=>addActor(p,i,'exercise',['mechanic','father','wife','clinician'][i%4],4+i%5,.97+(i%3)*.035));
  addActor([id==='S18'?-1.7:0,0,id==='S18'?5.4:4.4],30,'exercise','wife',0,1.0);
  // Spectators on authored bleacher top surfaces, distributed by row and side.
  for(let side of [-1,1])for(let i=0;i<8;i++){let row=i%3,p=[side*(11.2+row*.8),.48+row*.42,2+Math.floor(i/3)*6+i%3*1.45];addActor(p,40+(side===1?16:0)+i,'cheer',i%3===0?'wife':i%2?'father':'mechanic',0,.83);}
 }
 if(id==='S08'){for(let i=0;i<4;i++)addActor([-3.3+i*2.1+.30*Math.sin(sec+i),0,3.4+i%2*.4],70+i,'walk',i%2?'wife':'father',0,.92,Math.cos(sec+i)>=0?1:-1);}
 if(id==='S14'){for(let i=0;i<3;i++)addActor([-2.8+i*2.8+.45*Math.sin(sec*.8+i),0,4+i*1.3],80+i,'walk',i%2?'mechanic':'wife',i===1?5:0,.94,Math.cos(sec*.8+i)>=0?1:-1);}
 if(id==='S15'){addActor([-2.2,0,3.6],90,'idle','mechanic',0,.95);}
 if(id==='S16'||id==='S17'){addActor([2.5,0,3.75],92,'idle','wife',0,.93);}
 return out;
}
function furnitureScene(s,c,b){let scene=new Scene(),id=s.shot.id,loc=s.shot.location;
 if(b.night){furniture.bed(scene,0,.8,3.35,.48,false);return scene.groups;}
 let fixed=s.shot.id==='S12';let reference=shotCamera({...s,phase:.5});let refStage=staging(s,reference);
 for(let i=0;i<s.actors.length;i++){let a=s.actors[i],e=b.entries[i];if(!a.seat&&!fixed)continue;
  let p=fixed?atHeight(reference,refStage.actors[i].screenX,refStage.actors[i].screenY):e.p;
  if(loc==='ruang-bersalin'){if(i===0){furniture.bed(scene,p[0],p[2]+.62,1.65,.43,true);}continue;}
  let h=clamp(-(fixed?-130:a.hip[1]+16)*a.scale*e.k*depth(c,p)/c.focal,.27,.65);
  scene.group('seat',[p[0],h*.5,p[2]+.2],()=>{scene.box(p[0]-.40,h-.09,p[2]-.16,.80,.10,.72,'#b59b7c');scene.box(p[0]-.39,h,p[2]+.47,.78,.45,.09,'#977d66');for(let x of [-.31,.31])for(let z of [-.07,.47])scene.box(p[0]+x-.035,0,p[2]+z,.07,h,.07,'#79634d');});
 }
 if(id==='S05'){let p=SINK;scene.group('sink',[p[0],.65,p[2]],()=>{scene.box(p[0]-.25,0,p[2]-.25,.5,.83,.5,'#e5e8de');const ring=(a,rx,rz,y)=>[p[0]+rx*Math.cos(a),y,p[2]+rz*Math.sin(a)];for(let i=0;i<24;i++){let a=i*2*Math.PI/24,b=(i+1)*2*Math.PI/24;scene.face([ring(a,.27,.23,.83),ring(b,.27,.23,.83),ring(b,.49,.38,.98),ring(a,.49,.38,.98)],'#eceee6');scene.face([ring(a,.49,.38,.98),ring(b,.49,.38,.98),ring(b,.34,.26,.98),ring(a,.34,.26,.98)],'#f7f5ee');scene.face([ring(a,.34,.26,.98),ring(b,.34,.26,.98),ring(b,.16,.12,.90),ring(a,.16,.12,.90)],'#a7c4bf');scene.face([ring(a,.16,.12,.90),ring(b,.16,.12,.90),[p[0],.90,p[2]]],'#98b3b0');}scene.beam([p[0]+.28,.96,p[2]+.20],[p[0]+.28,1.19,p[2]+.20],.042,'#7b9b99');scene.beam([p[0]+.28,1.19,p[2]+.20],[p[0]+.13,1.19,p[2]+.11],.038,'#7b9b99');});
 }
 return scene.groups;
}
function ball(s){let scene=new Scene();if(s.shot.id==='S18'){let x=-2.4+4.8*s.phase,z=4.6+1.0*s.phase,y=.19+.22*Math.abs(Math.sin(s.phase*3*Math.PI))*(1-s.phase);scene.group('ball',[x,y,z],()=>{scene.ellipsoid(x,y,z,.19,.19,.19,'#f4efe0',14,7);for(let i=0;i<3;i++){let a=s.phase*9+i*2.1;scene.ellipsoid(x+.105*Math.sin(a),y+.085*Math.cos(a*1.3),z-.148,.052,.052,.016,'#2e4a4e',6,3);}});}return scene.groups;}
export function animatedSVG(s,options={}){let loc=s.shot.location,e=ENVIRONMENTS[loc],set=getSet(loc),c=options.camera||shotCamera(s),b=blocking(s,c),extras=crowd(s,c),ambient=e.ambient||1;
 let groups=[...set.groups,...furnitureScene(s,c,b),...ball(s)].map(g=>({name:g.name,z:depth(c,g.anchor),markup:()=>groupSVG(c,g,ambient)}));
 // Furniture staging approximates support. Keep mattress and seat behind actor group,
 // sink in foreground; full per-pixel mesh/actor contact is deferred.
 const closest=Math.min(...b.entries.map(v=>v.z));for(let g of groups){if(['bed','seat'].includes(g.name))g.z=Math.max(g.z,...b.entries.map(v=>v.z))+.08;if(g.name==='sink')g.z=closest-.12;}
 if(b.shared)groups.push({name:'shared',z:depth(c,b.base.anchor),markup:()=>sharedMarkup(s,b.base)});else groups.push(...b.entries);
 groups.push(...extras);groups.sort((a,b)=>b.z-a.z);
 let shadows=[...b.entries.filter(x=>!b.night),...extras.filter(x=>x.p[1]<.1)].map(x=>options.shadow?options.shadow(c,x):shadow(c,x.p,.29)).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${e.sky}"/><stop offset="1" stop-color="#efe6d3"/></linearGradient><radialGradient id="p04-vignette"><stop offset=".55" stop-color="#252d35" stop-opacity="0"/><stop offset="1" stop-color="#252d35" stop-opacity=".15"/></radialGradient></defs><rect width="1080" height="1920" fill="url(#sky)"/>${facesSVG(c,set.shell,ambient)}${facesSVG(c,set.decals,ambient)}${shadows}${groups.map(g=>g.markup()).join('')}<rect width="1080" height="1920" fill="url(#p04-vignette)"/></svg>`;
}
export {animationState,crowd};
