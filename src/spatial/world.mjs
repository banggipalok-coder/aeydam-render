import {frameState} from '../characters/choreography.mjs';
import {renderActor,propMarkup,babyMarkup,handWorld} from '../characters/rig.mjs';
import {camera,screen,depth,facesSVG,groupSVG,Scene,add,mul} from './geometry.mjs';
import {createSet,ENVIRONMENTS,furniture,COURT} from './sets.mjs';
const cache=new Map();const getSet=loc=>{if(!cache.has(loc))cache.set(loc,createSet(loc));return cache.get(loc);};
export const spatialState=(t,f)=>frameState(t,f);
// All camera positions are metric; small deterministic moves are environment previews, final staging P04/P05.
export function shotCamera(s){let q=s.phase,dx=.40*(q-.5),loc=s.shot.location;
 if(loc==='lapangan-futsal'){if(s.shot.id==='S18')return camera([8.0+1.5*(q-.5),5.4,-11.0],[0,1.1,13],1390);return camera([1.2+dx,2.4,-3.0],[0,1.05,4.0],1680);}
 if(loc==='koridor-bersalin')return camera([.14+dx,1.8,-4.4],[0,1.15,4],1580);
 if(loc==='pasar-subuh'||loc==='jalan-kampung')return camera([.55+dx,2.05,-5.8],[0,1.2,3.5],1600);
 const close=s.actors.length===1;let x=(['S05','S10','S12'].includes(s.shot.id)?.65:-.38)+dx;return camera([x,1.85,close?-4.35:-5.0],[0,1.05,1.6],close?1530:1580);
}
// A whole cast is projected as a group to preserve the P02 shared-hand anchors. Each actor remains a 2D articulated billboard.
function staging(s,c){const court=s.shot.location==='lapangan-futsal',wide=s.shot.id==='S18';let anchor=wide?[0,0,5]:court?[0,0,1.5]:[0,0,0];let [cx,cy,z]=screen(c,anchor);const rigHeight=655;let k=(c.focal/z)*1.9/rigHeight; // native character design is approximately 1.9m at unit scale
 // Two-person/three-person rehearsal scales should not shrink the cast physically. Keep relative contact sizes consistent.
 if(!court)k*=s.actors.length===1?1.20:s.actors.length===2?1.45:1.76;else if(!wide)k*=1.62;
 const left=Math.min(...s.actors.map(a=>a.x-165*a.scale))-540,right=Math.max(...s.actors.map(a=>a.x+165*a.scale))-540;
 k=Math.min(k,920/(right-left));cx=Math.max(50-left*k,Math.min(1030-right*k,cx));
 return {anchor,cx,cy,k,actors:s.actors.map(a=>({...a,screenX:cx+(a.x-540)*k,screenY:cy+(a.y-1420)*k}))};
}
function groundAt(c,x,y){let ray=add(c.f,add(mul(c.r,(x-540)/c.focal),mul(c.u,(960-y)/c.focal)));let t=-c.eye[1]/ray[1];return add(c.eye,mul(ray,t));}
function castSVG(s,stage){const actors=s.actors.map((a,i)=>renderActor(a,'p03b-actor-'+i)).join('');const props=s.actors.map(a=>a.prop?`<g transform="translate(${a.x} ${a.y}) scale(${a.scale*a.facing} ${a.scale})">${propMarkup(a.prop.type,a.arms[a.prop.hand].end,-12)}</g>`:'').join('');const baby=s.baby?`<g transform="translate(${s.baby.center.join(' ')}) scale(${s.baby.scale})">${babyMarkup([0,0],0)}</g>`:'';const hands=s.baby?s.actors[s.baby.actor].arms.map((arm,i)=>{let a=s.actors[s.baby.actor],p=handWorld(a,i);return `<ellipse cx="${p[0]}" cy="${p[1]+7*a.scale}" rx="${15*a.scale}" ry="${20*a.scale}" fill="${a.p.skin}" stroke="${a.p.shade}" stroke-width="${2*a.scale}"/>`;}).join(''):'';return `<g transform="translate(${stage.cx} ${stage.cy}) scale(${stage.k}) translate(-540 -1420)">${actors}${props}${baby}${hands}</g>`;}
function furnitureFor(s,c,st){const scene=new Scene();let seated=st.actors.filter(a=>a.seat),loc=s.shot.location;if(seated.length){if(loc==='kamar-tengah-malam'||loc==='ruang-bersalin'){let p=groundAt(c,st.cx,st.cy);let min=Math.min(...seated.map(a=>a.screenX)),max=Math.max(...seated.map(a=>a.screenX));let w=Math.max(1.65,(max-min+220*st.k)*depth(c,p)/c.focal);furniture.bed(scene,p[0],p[2]+.64,w,.43,loc==='ruang-bersalin');}else{for(let a of seated){let p=groundAt(c,a.screenX,a.screenY);let h=Math.max(.25,-(a.hip[1]+20)*a.scale*st.k*depth(c,p)/c.focal);scene.group('seat',p,()=>{scene.box(p[0]-.38,h-.08,p[2]-.13,.76,.10,.6,'#ad957b');scene.box(p[0]-.38,h,p[2]+.38,.76,.48,.10,'#9c8873');for(let x of [-.3,.3])for(let z of [-.06,.35])scene.box(p[0]+x-.035,0,p[2]+z,.07,h,.07,'#766653');});}}}
 if(s.shot.id==='S05'){let a=st.actors[0];let p=groundAt(c,a.screenX+90*st.k,a.screenY);scene.group('sink foreground',[p[0],.7,p[2]-.43],()=>{scene.box(p[0]-.25,0,p[2]-.55,.5,.83,.45,'#e5e8de');scene.ellipsoid(p[0],.89,p[2]-.40,.47,.12,.36,'#f1f1e8',16,6);scene.ellipsoid(p[0],.99,p[2]-.4,.33,.025,.24,'#9fbdbb',16,4);scene.beam([p[0]+.28,1,p[2]-.19],[p[0]+.28,1.22,p[2]-.19],.045,'#7b9b99');scene.beam([p[0]+.28,1.22,p[2]-.19],[p[0]+.11,1.22,p[2]-.27],.04,'#7b9b99');});}return scene.groups;}
function sphereBall(s){let scene=new Scene();if(s.shot.id==='S18'){let x=-2+4*s.phase,z=8;scene.group('ball',[x,.12,z],()=>{scene.ellipsoid(x,.13,z,.13,.13,.13,'#eee9d9',12,6);scene.ellipsoid(x,.13,z-.122,.05,.05,.014,'#344e50',6,3);});}return scene.groups;}
export function spatialSVG(s,{empty=false}={}){let loc=s.shot.location,e=ENVIRONMENTS[loc],set=getSet(loc),c=shotCamera(s),st=staging(s,c),ambient=e.ambient||1;
 let groups=[...set.groups,...(empty?[]:furnitureFor(s,c,st)),...sphereBall(s)].map(g=>({z:['seat','bed'].includes(g.name)?Math.max(depth(c,g.anchor),depth(c,st.anchor)+.15):depth(c,g.anchor),markup:()=>groupSVG(c,g,ambient)}));
 if(!empty){let castDepth=depth(c,st.anchor);groups.push({z:castDepth,markup:()=>castSVG(s,st)});}
 groups.sort((a,b)=>b.z-a.z);
 const shadow=empty?'':st.actors.map(a=>{const p=groundAt(c,a.screenX,a.screenY),v=[];for(let i=0;i<24;i++){let t=i*2*Math.PI/24;v.push(screen(c,[p[0]+.34*Math.cos(t),.035,p[2]+.20*Math.sin(t)]).slice(0,2).join(','));}return `<polygon points="${v.join(' ')}" fill="#263b3e" opacity=".13"/>`;}).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${e.sky}"/><stop offset="1" stop-color="#efe6d3"/></linearGradient><radialGradient id="p03b-vignette"><stop offset=".55" stop-color="#252d35" stop-opacity="0"/><stop offset="1" stop-color="#252d35" stop-opacity=".15"/></radialGradient></defs><rect width="1080" height="1920" fill="url(#sky)"/>${facesSVG(c,set.shell,ambient)}${facesSVG(c,set.decals,ambient)}${shadow}${groups.map(g=>g.markup()).join('')}<rect width="1080" height="1920" fill="url(#p03b-vignette)"/></svg>`;
}
export {staging};
