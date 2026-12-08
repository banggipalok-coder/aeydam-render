import {createRaster,renderWorld,compositeActor,postprocessFrame,depthFocus,project,cameraBasis,dot,sub,clamp,ease,mix} from './engine/raster.mjs';
import {renderRig} from './engine/rig/rig.mjs';
import {gait} from './engine/rig/motion.mjs';
import {applySecondary} from './engine/rig/secondary.mjs';
import {lettering} from './lettering.mjs';
const names=['street','monas','beach','park','rice','banana','power','roomcold','bedroom','market','movingcar']; const shadowNames=new Set(['street','monas','beach','park','rice','banana','power']);
const rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};const mod=(a,b)=>((a%b)+b)%b;const V=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
const A=(point,expression='neutral',action='idle',height=1.63,character='Adam')=>({point,expression,action,height,character});
// camera coordinates are metres, not screen-space pan/zoom.
const S=(set,eye0,eye1,look0,look1,fov,focus,actors=[],weather=1,grade='wonder')=>({set,eye0,eye1,look0,look1,fov,focus,actors,weather,grade});
export const shots=[
 S('street',[2.85,1.7,8.1],[2.4,1.85,7.9],[-.1,.79,3.9],[-.1,.85,3.8],[43,43],[-.38,1.0,4.15],[A([-.38,0,4.15],'surprised','reveal',1.76)],1.25),
 S('roomcold',[1.8,1.72,2.43],[1.35,1.64,2.25],[-.7,1.40,-1.7],[-.85,1.42,-1.8],[47,44],[-.8,1.6,-1.6],[A([-.75,0,-1.85],'neutral','back',1.68)],0),
 S('street',[8.1,6.5,14.5],[3.4,4.3,11.0],[0,1.5,-12],[0,1.5,-15],[51,48],[0,1,-8],[A([3.8,.24,.6],'happy','walk',1.55,'Nara'),A([-3.9,.24,-2.6],'happy','walk',1.66,'Dimas')],1.15),
 S('monas',[16,9,37],[10,7,31],[0,12,-2],[0,12.4,-2],[47,47],[0,11,-2],[],.85),
 S('beach',[5.8,3.8,12],[2.8,3.0,9],[0,2.2,-8],[0,2.3,-9],[49,49],[0,2,-8],[A([-.55,0,.7],'happy','walk',1.58,'Nara')],.9),
 S('beach',[-1.5,3.2,5.4],[-2.4,3.7,3.8],[-4.35,4.1,1.3],[-4.45,4.7,1.3],[47,44],[-4.3,4.7,1.3],[],.8),
 S('park',[.2,1.9,6.6],[-.7,1.75,6.1],[-.72,1.05,.5],[-.67,1.05,.5],[49,47],[0,1,.6],[A([-.45,0,.8],'excited','throw'),A([.30,0,-.35],'happy','catch',1.58,'Nara')],1.0),
 S('park',[3.7,3.3,8.5],[2.2,2.7,7.0],[-.4,1.2,-2],[-.35,1.2,-1.7],[49,48],[-.5,1,-1],[A([-.4,0,1.2],'laugh','wave'),A([.95,0,.1],'happy','walk',1.58,'Nara'),A([-2.1,0,-1.6],'happy','wave',1.69,'Dimas')],1.1),
 S('street',[.1,1.6,6.9],[-.05,1.52,6.22],[-.18,1.08,3.8],[-.18,1.15,3.8],[45,40],[-.32,1.15,3.8],[A([-.32,0,3.8],'serious','concern',1.72)],1.5,'crisis'),
 S('street',[1.1,2.15,8.6],[-.5,1.85,7.7],[-.15,1.02,1.2],[-.2,1.02,1.2],[51,48],[-.45,1.0,4.4],[A([-.45,0,4.4],'worried','cold',1.72)],2.5,'crisis'),
 S('beach',[6.6,2.4,10.5],[4.7,2.15,9],[0,2.2,-7],[0,2.2,-7],[49,48],[0,2.3,-7],[],1.3,'cold'),
 S('roomcold',[.3,1.85,2.65],[-.3,1.66,2.30],[-.35,1.15,-1.2],[-.4,1.15,-1.15],[51,48],[-.4,1,-1],[A([-.45,0,-.70],'worried','cold',1.65)],0,'cold'),
 S('rice',[.8,.80,5.6],[.3,.70,4.9],[.8,.35,2.2],[.8,.37,2.2],[47,44],[.8,.43,3],[],1.5,'cold'),
 S('banana',[2.9,2.2,8.6],[2.1,2.0,7.9],[.75,1.05,2.4],[.75,1.05,2.4],[49,48],[.75,1.4,4],[],1.3,'cold'),
 S('street',[5.5,2.3,9.5],[4.9,1.8,7.9],[0,1.0,1],[0,.9,-1.4],[49,47],[0,1,1],[],1.8,'crisis'),
 S('power',[7.3,4.4,13],[4.8,3.8,11],[0,3,-4],[0,3.3,-4],[50,48],[0,2.5,-4],[],1.5,'crisis'),
 S('street',[7.1,7.2,14.5],[7.8,9.4,18.5],[0,2,-11],[0,2,-11],[50,50],[0,1,-8],[],2.6,'crisis'),
 S('rice',[5,4.0,9],[3.9,3.3,8],[0,.5,-3],[0,.5,-3],[48,47],[0,.5,-3],[],1.2,'crisis'),
 S('market',[.7,1.9,3.9],[.6,1.65,3.0],[-.6,1.05,-1.4],[-.6,1.05,-1.6],[48,46],[-.6,1.1,-1.5],[],0,'crisis'),
 S('monas',[-14,7.3,33],[-9,8.9,30],[0,12.2,-2],[0,12.3,-2],[49,48],[0,12,-2],[],.7,'reflect'),
 S('street',[-.6,1.7,7.2],[.1,1.85,7.8],[-.15,1.1,3.6],[-.15,1.15,3.5],[46,48],[-.34,1,3.6],[A([-.34,0,3.6],'thinking','explain',1.7)],1.2,'reflect'),
 S('park',[.9,1.8,5.7],[-.1,1.66,5.3],[.2,1.1,.8],[.2,1.1,.8],[48,45],[.2,1.1,.8],[A([.2,0,.8],'happy','wave'),A([-2.7,0,-2],'happy','walk',1.55,'Nara')],1,'wonder'),
 S('roomcold',[.8,1.6,2.55],[.45,1.5,2.45],[.05,1.1,-.85],[.05,1.1,-.85],[49,48],[.05,1.1,-.9],[A([0,0,-.9],'thinking','explain',1.65)],0,'wonder'),
 S('park',[.3,1.7,4.9],[-.3,1.62,4.6],[0,1.2,1],[0,1.2,1],[47,46],[0,1.2,1],[A([0,0,1],'excited','wave',1.7)],1.1,'wonder')
];
export function state(frame,T,w=1080,h=1920){const i=T.shots.findIndex(s=>frame>=s.start&&frame<s.end),s=T.shots[i],d=shots[i];if(!s||!d)throw Error('Invalid frame '+frame);const u=(frame-s.start)/Math.max(1,s.end-s.start-1),p=ease(u),t=frame/T.fps,eye=V(d.eye0,d.eye1,p),look=V(d.look0,d.look1,p);const amp=d.weather>1.5?1.7:d.weather===0?.55:1;eye[0]+=.015*amp*Math.sin(t*1.8);eye[1]+=.008*amp*Math.sin(t*2.2);const c=cameraBasis(eye,look,w,h,mix(...d.fov,p));const actors=d.actors.map((a,j)=>({...a,point:[...a.point],tint:d.grade==='crisis'?[.88,.96,1.05]:[.99,1,1.04],phase:j*.8}));for(const a of actors)if(a.action==='walk'){a.point[0]+=u*.75;a.point[2]-=.1*u}return {frame,i,s,d,u,p,t,c,actors,focus:Math.max(.3,dot(sub(d.focus,eye),c.f))};}
export async function loadAssets(url){const get=async p=>{const r=await fetch(url('sets/'+p));if(!r.ok)throw Error(p+' '+r.status);return r};let meshes={},shadows={},motions={};await Promise.all(names.map(async n=>{meshes[n]=new Float32Array(await (await get(n+'.bin')).arrayBuffer());if(shadowNames.has(n))shadows[n]={data:new Float32Array(await (await get(n+'.shadow')).arrayBuffer()),meta:await (await get(n+'.json')).json()};if(['beach','rice','banana','roomcold'].includes(n))motions[n]=await (await get(n+'.motion.json')).json()}));// Mobil baked di set street berorientasi melintang jalan: buang segitiganya
// (kotak mobil, di atas permukaan jalan), diganti instance searah jalan.
const carBoxes=[[-5.2,-.4,-9.4,-6.6],[.3,5.0,-19.4,-16.6],[-5.2,-.4,-31.4,-28.6]];
const sm=meshes.street,keep=[];
for(let i=0;i<sm.length;i+=16){const cx=(sm[i]+sm[i+3]+sm[i+6])/3,cy=(sm[i+1]+sm[i+4]+sm[i+7])/3,cz=(sm[i+2]+sm[i+5]+sm[i+8])/3;
 if(cy>.03&&cy<1.75&&carBoxes.some(b=>cx>b[0]&&cx<b[1]&&cz>b[2]&&cz<b[3]))continue;keep.push(i);}
const filtered=new Float32Array(keep.length*16);keep.forEach((src,j)=>filtered.set(sm.subarray(src,src+16),j*16));
meshes.street=filtered;
return {meshes,shadows,motions};}
export const meshNames=names;export const hasShadow=n=>shadowNames.has(n);
// Wind bends coherent world-space leaf groups and water ripples. CPU-only; shadow maps are static approximations.
// Buffer baru tiap panggilan: draw() berjalan konkuren (decode SVG async),
// buffer bersama membuat segitiga tertarik/ngeglitch antar-frame.
const scratch=n=>new Float32Array(n);function windMesh(mesh,ranges,t,storm,st){if(!ranges?.length)return mesh;
const out=scratch(mesh.length);out.set(mesh);for(const {group,start,count} of ranges){for(let i=start*16;i<(start+count)*16;i+=16){for(let j=0;j<9;j+=3){let x=mesh[i+j],y=mesh[i+j+1],z=mesh[i+j+2];if(group==='sash'){out[i+j]=x-(st.i===1?.88*ease(st.u):.65);continue;}if(group==='foam'){out[i+j+2]=z+.18*Math.sin(t*1.65+x*.12);continue;}let a=(group==='rice'||group==='grain'?.13:.06)*Math.min(1.7,storm)*clamp(y*.8,0,1);out[i+j]=x+a*Math.sin(t*2.7+z*.45+x*.15);out[i+j+2]=z+a*.5*Math.sin(t*2.1+x*.5);}}}return out;}
function moving(mesh,base,list){const items=Array.isArray(list[0])?list:[list];const out=scratch(base.length+mesh.length*items.length);out.set(base);items.forEach(([x,z,angle],k)=>{const off=base.length+k*mesh.length;out.set(mesh,off);const co=Math.cos(angle),si=Math.sin(angle);for(let i=off;i<off+mesh.length;i+=16){for(let j=0;j<9;j+=3){let a=out[i+j],b=out[i+j+2];out[i+j]=co*a+si*b+x;out[i+j+2]=-si*a+co*b+z;}let a=out[i+12],b=out[i+14];out[i+12]=co*a+si*b;out[i+14]=-si*a+co*b;}});return out;}
const parkedCars=[]; // tanpa mobil parkir: tidak ada tabrakan tembus / dobel
const pulse=(u,a,b)=>ease(clamp((u-a)/(b-a)));
export function pose(a,st,j){const t=st.t+a.phase,u=st.u,p=Math.sin(Math.PI*u),hold=ease(clamp(u*2.4))*(1-.18*ease(clamp((u-.84)/.16))),blink=clamp(1-Math.abs(mod(t+1.3+a.phase,3.7)-.2)/.09)*.9;let angles={'upper-body':1.1*Math.sin(t*2.1),head:1.5*Math.sin(t*1.6)},hands={},shift=[0,0],view='front';switch(a.action){case'back':return {character:a.character,view:'back',angles:{head:2*Math.sin(t),'arm-L-upper':40*ease(u),'arm-L-lower':35*ease(u),'arm-R-upper':-18*ease(u),'arm-R-lower':-22*ease(u)},prefix:'a'+j};case'walk':return {character:a.character,...gait(st.frame-st.s.start+j*11).pose,prefix:'a'+j};case'reveal':angles['arm-R-upper']=12+32*hold;angles['arm-R-lower']=18+28*hold;hands.R={pose:'open_palm',rotation:8};angles['arm-L-upper']=-12-25*hold;angles['arm-L-lower']=-20-23*hold;hands.L={pose:'open_palm',rotation:-8};angles.head=-4*hold;break;case'throw':{let k=pulse(u,.08,.42),f=pulse(u,.42,.78);angles['arm-R-upper']=35+62*k-26*f;angles['arm-R-lower']=40-34*k+18*f;hands.R={pose:'open_palm'};angles['upper-body']=-5+10*k-6*f;angles.head=-3*p;break;}case'catch':{let k=pulse(u,.5,.82);angles['arm-L-upper']=-14-34*k;angles['arm-L-lower']=-30-34*k;hands.L={pose:'open_palm'};angles.head=-2*k;break;}case'wave':angles['arm-R-upper']=45+23*p;angles['arm-R-lower']=36+18*Math.sin(t*7);hands.R={pose:'wave',rotation:8};break;case'cold':angles['arm-R-upper']=-13;angles['arm-R-lower']=-55;angles['arm-L-upper']=13;angles['arm-L-lower']=55;angles.head=3*Math.sin(t*8)*.4;angles['upper-body']=1.7*Math.sin(t*9);shift=[0,2+1.5*Math.sin(t*9)];break;case'concern':angles.head=-3*hold;angles['arm-L-upper']=-18*hold;angles['arm-L-lower']=-33*hold;hands.L={pose:'open_palm'};break;case'explain':angles['arm-L-upper']=-18-18*hold+3*Math.sin(t*2.2);angles['arm-L-lower']=-25-15*hold;hands.L={pose:'open_palm'};angles.head=3*hold;break;}
angles.head+=a.expression==='worried'||a.expression==='sad'?2.2:a.expression==='excited'||a.expression==='laugh'?-1.6:0;
return {character:a.character,expression:a.expression,angles,hands,shift,blink,look:[Math.sin(t*.7+a.phase)*1.6,.4*Math.sin(t*.9+a.phase)],plantFeet:true,foreground:Object.keys(hands),prefix:'a'+j};}
function snowfield(ctx,g,st){const {c,d,t}=st,w=c.w,h=c.h;if(!d.weather)return;const ratio=w/1080;let n=Math.round(1300*d.weather);for(let j=0;j<n;j++){const i=j+2101;let z=-36+rnd(i*3+2)*54,x=-20+mod(rnd(i)*40+t*(d.weather*.55+.35)*(1+rnd(i+6)),40),y=mod(rnd(i*7)*16-t*(.52+rnd(i+11)*1.4),16);x+=.22*Math.sin(t*2+j);const [px,py,depth]=project(c,[x,y,z]);if(depth<.3||px<0||px>=w||py<0||py>=h)continue;const di=Math.floor(py)*w+Math.floor(px);if(g.depth[di]>0&&1/g.depth[di]<depth-.12)continue;let r=clamp(c.focal*(.013+rnd(i+4)*.023)/depth,.6*ratio,7*ratio);ctx.fillStyle=`rgba(244,251,255,${clamp(.3+rnd(i+8)*.5-depth*.004,.18,.85)})`;ctx.beginPath();ctx.ellipse(px,py,r,r*(1+d.weather*.35),-.36,0,Math.PI*2);ctx.fill();}
 // Lens-near snow: defocused, directional gusts, never a static overlay.
 for(let j=0;j<86*d.weather;j++){let x=mod(rnd(j+600)*w+t*(95+45*d.weather)*ratio*(.6+rnd(j+710)),w+100*ratio)-50*ratio,y=mod(rnd(j+700)*h+t*(125+65*d.weather)*ratio*(.5+rnd(j+999)),h+100*ratio)-50*ratio,r=(1.6+rnd(j+121)*6.5)*ratio;ctx.fillStyle=`rgba(232,248,255,${.17+rnd(j+96)*.42})`;ctx.beginPath();ctx.ellipse(x,y,r,r*(1+d.weather*.60),-.4,0,Math.PI*2);ctx.fill();}
 if(d.weather>1.5){for(let j=0;j<10;j++){let x=mod(rnd(j+44)*w+t*140*ratio,w+600*ratio)-300*ratio,y=h*(.65+.32*rnd(j+38))+Math.sin(t+j)*25*ratio,rr=(120+rnd(j+48)*180)*ratio;const g=ctx.createRadialGradient(x,y,0,x,y,rr);g.addColorStop(0,'rgba(206,228,242,.10)');g.addColorStop(1,'rgba(206,228,242,0)');ctx.save();ctx.translate(x,y);ctx.scale(1,.28);ctx.translate(-x,-y);ctx.fillStyle=g;ctx.fillRect(x-rr,y-rr,rr*2,rr*2);ctx.restore();}}
}
function contactShadows(ctx,st){const {c}=st;for(const a of st.actors){const p=project(c,a.point);if(p[2]<.3)continue;const pxH=c.focal*a.height/p[2],rx=Math.max(14,pxH*.21),ry=rx*.20,x=p[0]+rx*.16,y=p[1]-ry*.25;ctx.save();ctx.translate(x,y);ctx.scale(1,ry/rx);const g=ctx.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,'rgba(16,36,56,.36)');g.addColorStop(.62,'rgba(16,36,56,.20)');g.addColorStop(1,'rgba(16,36,56,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,rx,0,Math.PI*2);ctx.fill();ctx.restore();}}
function breath(ctx,st){if(!st.d.weather)return;const {c,t}=st;for(let ai=0;ai<st.actors.length;ai++){const a=st.actors[ai];if(a.action==='back'||a.action==='walk')continue;const p=project(c,[a.point[0]+.10,a.point[1]+a.height*.73,a.point[2]+.04]);let q=mod(t+.4+ai*.83,2.2);if(q>.9||p[2]<.3)continue;const z=c.w/1080;for(let k=0;k<7;k++){let f=clamp(q-k*.035,0,1);if(!f)continue;let x=p[0]+f*90*z,y=p[1]-f*20*z,r=(6+f*22)*z;let gr=ctx.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(235,250,255,${(a.character==='Adam'?.17:.12)*(1-f)})`);gr.addColorStop(1,'rgba(235,250,255,0)');ctx.fillStyle=gr;ctx.fillRect(x-r,y-r,2*r,2*r);}}}
function text(ctx,Path,s,x,y,size,col='#fff',max=940,align='center'){if(!s)return;const q=lettering[s];if(!q)return;size=Math.min(size,max/q[0]);ctx.save();ctx.translate(x,y);ctx.scale(size,size);ctx.translate(align==='center'?-q[0]/2:0,0);ctx.fillStyle=col;ctx.fill(new Path(q[1]));ctx.restore();}
function rrect(ctx,x,y,w,h,r,fill){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();}
function overlay(ctx,Path,st,T){let {c,s,i,u,t,p,frame}=st;ctx.save();ctx.scale(c.w/1080,c.h/1920);let top=ctx.createLinearGradient(0,0,0,470);top.addColorStop(0,'rgba(8,21,37,.86)');top.addColorStop(1,'rgba(8,21,37,0)');ctx.fillStyle=top;ctx.fillRect(0,0,1080,470);let bot=ctx.createLinearGradient(0,1420,0,1920);bot.addColorStop(0,'rgba(8,21,37,0)');bot.addColorStop(1,'rgba(8,21,37,.84)');ctx.fillStyle=bot;ctx.fillRect(0,1420,1080,500);
 // Kota jauh di horizon: siluet gedung + kabut supaya dunia tidak terasa terbatas.
 const horizonBase={2:888,16:905,8:700,9:765,15:820,20:765}[i];
 if(horizonBase){ctx.save();if(i===8){ctx.beginPath();ctx.rect(620,0,460,1920);ctx.clip();}else if([9,20].includes(i)){ctx.beginPath();ctx.rect(0,0,300,1920);ctx.rect(780,0,300,1920);ctx.clip();}const layers=[['rgba(130,160,185,.20)',.55,7],['rgba(100,130,160,.30)',.38,13]];
  for(const [col,sc,seed] of layers){let x=-30;let k=seed;
   while(x<1110){const w=44+rnd(k*3.1)*66,h=(90+rnd(k*7.7)*230)*sc;
    ctx.fillStyle=col;ctx.fillRect(x,horizonBase-h,w,h);
    ctx.fillStyle='rgba(240,248,252,.45)';ctx.fillRect(x-2,horizonBase-h-5,w+4,7);
    ctx.fillStyle='rgba(255,226,160,.35)';
    for(let wy=horizonBase-h+18;wy<horizonBase-16;wy+=26)for(let wx=x+8;wx<x+w-8;wx+=18)if(rnd(wx*1.3+wy)>.72)ctx.fillRect(wx,wy,5,7);
    x+=w+6+rnd(k*5.3)*26;k++;}}
  const hz=ctx.createLinearGradient(0,horizonBase-260,0,horizonBase+30);
  hz.addColorStop(0,'rgba(205,225,240,0)');hz.addColorStop(1,'rgba(205,225,240,.42)');
  ctx.fillStyle=hz;ctx.fillRect(0,horizonBase-260,1080,290);ctx.restore();}
 text(ctx,Path,'AEYDAM',540,99,36,'#efd09a');text(ctx,Path,'WHAT IF',492,144,26,'#d9e8f4');text(ctx,Path,'EP 02',588,144,26,'#d9e8f4');
 // Title comes in fast, then reduces prominence. No permanent oversized HUD.
 let a=ease(clamp((frame-s.start+1)/7)),y=(i===0?290:235)+(1-a)*22;const settle=[0,8,22,23].includes(i)?1:1-.38*ease(clamp((frame-s.start-38)/26));ctx.globalAlpha=(i===0?.90+.10*a:.60+.40*a)*settle;
 if(i===0){text(ctx,Path,s.title,540,y,108,'#f8f6ec',960);text(ctx,Path,s.subtitle,540,y+88,82,'#f4d398',960);}else if(i===8){text(ctx,Path,'TAPI...',540,300,135,'#f4d398');}else{text(ctx,Path,s.title,540,y,i===23?64:73,'#f9f8f3',950);if(s.subtitle)text(ctx,Path,s.subtitle,540,y+64,48,'#efd09a',940);}ctx.globalAlpha=1;
 // Clear illustrative graphics, not numerical claims.
 if([9,11,12,13,14,15,16,17,18].includes(i)){rrect(ctx,384,383,312,38,19,'rgba(9,29,45,.70)');text(ctx,Path,'SIMULASI HIPOTETIS',540,409,23,'#cfe6f4',283);}
 if(i===10){const x=735,y=610; rrect(ctx,x-44,y,88,402,44,'rgba(13,39,58,.85)');rrect(ctx,x-12,y+27,24,305,12,'#d8e8ef');let l=110+145*ease(u);rrect(ctx,x-12,y+305-l,24,l,12,'#63b6da');ctx.beginPath();ctx.arc(x,y+345,32,0,Math.PI*2);ctx.fillStyle='#63b6da';ctx.fill();text(ctx,Path,'TROPIS',x,566,37,'#f4d398');text(ctx,Path,'DI BAWAH 0°C',x,1065,36,'#e4f4ff',300);}
 if(i===15){const px=560,py=760,pw=440,ph=420;rrect(ctx,px,py,pw,ph,26,'rgba(10,30,48,.88)');ctx.beginPath();ctx.roundRect(px,py,pw,ph,26);ctx.strokeStyle='rgba(190,220,240,.35)';ctx.lineWidth=2;ctx.stroke();
 text(ctx,Path,'KEBUTUHAN ENERGI',px+pw/2,py+64,34,'#f4d398',700);
 const gx=px+52,gy=py+110,gw=pw-104,gh=ph-200;
 ctx.strokeStyle='rgba(190,220,240,.22)';ctx.lineWidth=2;
 for(let k=0;k<=4;k++){const yy=gy+gh-k*gh/4;ctx.beginPath();ctx.moveTo(gx,yy);ctx.lineTo(gx+gw,yy);ctx.stroke();}
 const vals=[.28,.42,.55,.74,.95],bw=gw/vals.length;
 vals.forEach((v,k)=>{const h=gh*v*ease(clamp(u*2.2-k*.08));rrect(ctx,gx+k*bw+9,gy+gh-h,bw-18,h,7,k>2?'#e8a35c':'#7fb6d9');});
 ctx.strokeStyle='rgba(230,242,250,.75)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(gx,gy);ctx.lineTo(gx,gy+gh);ctx.lineTo(gx+gw,gy+gh);ctx.stroke();
 text(ctx,Path,'ILUSTRASI',px+pw/2,py+ph-36,26,'#cfe6f4');}
 if(i===16){const day=Math.floor(u*20);rrect(ctx,325,630,430,370,30,'rgba(15,38,58,.86)');text(ctx,Path,u<.33?'HARI 01':u<.66?'MINGGU 01':'MINGGU 03',540,735,65,'#f2d49c');for(let k=0;k<21;k++){let x=366+k%7*53,y=785+Math.floor(k/7)*53;rrect(ctx,x,y,37,37,7,k<=day?'#d7b675':'#41637a');}}
 if(i===18){const px=150,py=760,pw=780,ph=520;rrect(ctx,px,py,pw,ph,28,'rgba(10,30,48,.88)');ctx.beginPath();ctx.roundRect(px,py,pw,ph,28);ctx.strokeStyle='rgba(190,220,240,.35)';ctx.lineWidth=2;ctx.stroke();
 text(ctx,Path,'HARGA PANGAN',540,py+72,44,'#f4d398',700);
 const gx=px+80,gy=py+130,gw=pw-160,gh=ph-230;
 ctx.strokeStyle='rgba(190,220,240,.22)';ctx.lineWidth=2;
 for(let k=0;k<=4;k++){const yy=gy+gh-k*gh/4;ctx.beginPath();ctx.moveTo(gx,yy);ctx.lineTo(gx+gw,yy);ctx.stroke();}
 const vals=[.30,.42,.52,.66,.82,1.0],bw=gw/vals.length;
 vals.forEach((v,k)=>{const h=gh*v*ease(clamp(u*2.4-k*.07));rrect(ctx,gx+k*bw+12,gy+gh-h,bw-24,h,8,k>3?'#e8a35c':'#7fb6d9');});
 ctx.save();ctx.shadowBlur=14;ctx.shadowColor='#c6a35b';ctx.strokeStyle='#f2c986';ctx.lineWidth=9;ctx.lineJoin='round';ctx.beginPath();
 vals.forEach((v,k)=>{const xx=gx+k*bw+bw/2,yy=gy+gh-gh*v*ease(clamp(u*2.4-k*.07))-26;k?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);});ctx.stroke();
 vals.forEach((v,k)=>{const xx=gx+k*bw+bw/2,yy=gy+gh-gh*v*ease(clamp(u*2.4-k*.07))-26;ctx.beginPath();ctx.arc(xx,yy,11,0,Math.PI*2);ctx.fillStyle='#fff3d6';ctx.fill();});
 const lx=gx+5*bw+bw/2,ly=gy+gh-gh*.84*ease(clamp(u*2.4-.35))-26;ctx.beginPath();ctx.moveTo(lx+34,ly-30);ctx.lineTo(lx-16,ly-24);ctx.lineTo(lx+8,ly+18);ctx.closePath();ctx.fillStyle='#f2c986';ctx.fill();ctx.restore();
 ctx.strokeStyle='rgba(230,242,250,.75)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(gx,gy);ctx.lineTo(gx,gy+gh);ctx.lineTo(gx+gw,gy+gh);ctx.stroke();
 text(ctx,Path,'ILUSTRASI',540,py+ph-42,30,'#cfe6f4');}
 if(i===22){for(let j=0;j<2;j++){const x=85+j*500,y=1312; rrect(ctx,x,y,410,138,20,j?'rgba(176,132,90,.92)':'rgba(45,100,132,.92)');text(ctx,Path,j?'B':'A',x+50,y+54,38,'#f9e6be');text(ctx,Path,j?'SELIMUT':'MAIN SALJU',x+205,y+104,46,'#fff',350);}}
 const cue=T.cues.find(q=>frame>=q.start&&frame<q.end);if(cue){let y=1608-(cue.lines.length-1)*25;let widths=cue.lines.map(q=>Math.min(51,880/lettering[q][0])*lettering[q][0]),ww=Math.max(...widths)+58;rrect(ctx,(1080-ww)/2,y-57,ww,58*cue.lines.length+19,20,'rgba(8,23,40,.74)');ctx.beginPath();ctx.roundRect((1080-ww)/2,y-57,ww,58*cue.lines.length+19,20);ctx.strokeStyle='rgba(190,220,240,.28)';ctx.lineWidth=2;ctx.stroke();cue.lines.forEach((q,j)=>text(ctx,Path,q,540,y+j*58,51,'#fff',880));}
 ctx.restore();}
function colorGrade(g,grade){const {pixels,depth}=g;const cold=grade==='crisis'?.23:grade==='cold'?.15:grade==='reflect'?.06:.035;for(let i=0;i<pixels.length;i++){let q=pixels[i],r=q&255,b=(q>>>16)&255,gr=(q>>>8)&255;let lum=(r*.22+gr*.70+b*.08);let z=depth[i]?1/depth[i]:70;const haze=grade==='crisis'?clamp(z*.0055,0,.30):clamp(z*.0020,0,.13);const gain=grade==='wonder'?1.05:grade==='reflect'?1.03:1.01;const hz=grade==='crisis'?[122,151,177]:[150,182,208];let rr=mix(r,lum,cold)*(1-cold*.32)*gain,gg=mix(gr,lum,cold*.4)*(1+cold*.015)*gain,bb=mix(b,lum,cold*.3)*(1+cold*.13)*gain;rr=mix(rr,hz[0],haze);gg=mix(gg,hz[1],haze);bb=mix(bb,hz[2],haze);pixels[i]=(0xff000000|clamp(Math.round(bb),0,255)<<16|clamp(Math.round(gg),0,255)<<8|clamp(Math.round(rr),0,255))>>>0;}}
const makeNative=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});async function decodeNative(s){const img=new Image(),url=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'}));try{img.src=url;await img.decode();return img;}finally{URL.revokeObjectURL(url);}}
export function createRenderer(canvas,assets,T,platform={}){const ctx=canvas.getContext('2d'),g=createRaster(canvas.width,canvas.height),make=platform.makeCanvas||makeNative,decode=platform.decodeSVG||decodeNative,Path=platform.Path2D||globalThis.Path2D,tex=make(700,810),tc=tex.getContext('2d');async function draw(f){let st=state(f,T,canvas.width,canvas.height),{c,d,actors}=st,mesh=windMesh(assets.meshes[d.set],assets.motions?.[d.set],st.t,d.weather,st),shadow=assets.shadows[d.set]||null,env=shadowNames.has(d.set)?'neighborhood':d.set==='roomcold'||d.set==='bedroom'?'bedroom':'whatif';if(st.i===14){let x=-.7+1.25*Math.sin(st.u*Math.PI),z=3-6*ease(st.u),angle=Math.PI/2+.38*Math.sin(st.u*Math.PI*1.3);mesh=moving(assets.meshes.movingcar,mesh,[...parkedCars,[x,z,angle]]);}else if(st.i===2){mesh=moving(assets.meshes.movingcar,mesh,[...parkedCars,[-1.7,7-12*st.u,Math.PI/2]]);}else if([0,9,20].includes(st.i)){mesh=moving(assets.meshes.movingcar,mesh,[...parkedCars,[2.0,-22+8*st.u,-Math.PI/2]]);}if(d.set==='street'&&![0,2,9,14,20].includes(st.i))mesh=moving(assets.meshes.movingcar,mesh,parkedCars);g.winterRoad=d.set==='street';renderWorld(g,mesh,c,env,shadow,actors[0]);actors.sort((a,b)=>project(c,b.point)[2]-project(c,a.point)[2]);for(let j=0;j<actors.length;j++){let a=actors[j],svg=renderRig(pose(a,st,j)).svg;if(a.action!=='back'&&a.action!=='walk')svg=applySecondary(svg,{prefix:'a'+j,view:'front',hair:Math.sin(st.t*3+j*1.7)*(.55+d.weather*.75),coat:Math.sin(st.t*3.8+j)*(.7+d.weather*.8)});svg=svg.replace(/viewBox="0 0 410 810"/g,'viewBox="-145 0 700 810"').replace(/width="410" height="810"/,'width="700" height="810"');tc.clearRect(0,0,tex.width,tex.height);tc.drawImage(await decode(svg),0,0,700,810);compositeActor(g,c,a,tc.getImageData(0,0,700,790),env,shadow);}
 colorGrade(g,d.grade);const prev=state(Math.max(st.s.start,f-1),T,c.w,c.h),m0=project(c,d.focus),m1=project(prev.c,d.focus),motion=[clamp((m0[0]-m1[0])*1.3,-3.2,3.2),clamp((m0[1]-m1[1])*1.3,-3.2,3.2)];depthFocus(g,st.focus,[0,5,8,12,13,20].includes(st.i)?1.3:.62);postprocessFrame(g,{bloom:.70,chromatic:.13,aa:.85,motion,focus:st.focus});const data=new Uint8ClampedArray(g.pixels.buffer);ctx.putImageData(platform.imageData?platform.imageData(data,c.w,c.h):new ImageData(data,c.w,c.h),0,0);contactShadows(ctx,st);snowfield(ctx,g,st);breath(ctx,st);
 if(st.i===11){for(let j=0;j<5;j++){let q=mod(st.t*.56+j*.2,1),x=-1.8+q*1.15,y=.38+q*1.7,z=.3-q*2.85;let p=project(c,[x,y,z]);if(p[2]>.25){let rr=c.w*.018*(.5+q);let grad=ctx.createRadialGradient(p[0],p[1],0,p[0],p[1],rr);grad.addColorStop(0,`rgba(255,191,113,${.25*(1-q)})`);grad.addColorStop(1,'rgba(255,191,113,0)');ctx.fillStyle=grad;ctx.fillRect(p[0]-rr,p[1]-rr,rr*2,rr*2);}}}
 if(st.i===6&&st.u>.30){let q=clamp((st.u-.30)/.52);for(let k=3;k>=0;k--){let qq=q-k*.055;if(qq<0)continue;const p=project(c,[-1.02+1.5*qq,1.34+.78*Math.sin(Math.PI*qq)-.14*qq,.8-1.12*qq]);if(p[2]>.2){const rr=c.focal*.052/p[2];if(k>0){ctx.fillStyle=`rgba(232,244,250,${.16-.04*k})`;ctx.beginPath();ctx.arc(p[0],p[1],rr*.82,0,Math.PI*2);ctx.fill();}else{const gr=ctx.createRadialGradient(p[0]-rr*.38,p[1]-rr*.42,rr*.1,p[0],p[1],rr);gr.addColorStop(0,'#ffffff');gr.addColorStop(.62,'#e6f1f8');gr.addColorStop(1,'#b9d2e4');ctx.fillStyle=gr;ctx.beginPath();ctx.arc(p[0],p[1],rr,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(140,175,205,.55)';ctx.lineWidth=Math.max(1,rr*.06);ctx.stroke();}}}}
 overlay(ctx,Path,st,T);return st;}return {draw,raster:g};}
