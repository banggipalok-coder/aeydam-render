import {cinematicSVG,cinematicFrame,animationState} from '../cinematic/render.mjs';
import {headBounds} from '../cinematic/direction.mjs';
import {cues} from './cues.mjs';
import {lettering as txt,width,wrap} from './typography.mjs';
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},gold='#ffcf72',navy='#162b39',ivory='#fff5e7';
const rect=(x,y,w,h,r,fill,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const group=(x,y,scale,content,opacity=1)=>`<g transform="translate(${x} ${y}) scale(${scale})" opacity="${clamp(opacity)}">${content}</g>`;
const pop=p=>1+.08*Math.sin(Math.PI*clamp(p))*Math.exp(-2*clamp(p));
const reveal=(p,a,b)=>ease((p-a)/.12)*ease((b-p)/.13);
// Hard editorial cut (no dissolve/ghosting) for the S13 POV insert and S19 arena overlay.
const cut=(p,a,b)=>p>=a&&p<b?1:0;
// Smooth keyframe track over [[phase,value],...] for authored POV searching motion.
const track=(q,keys)=>{if(q<=keys[0][0])return keys[0][1];for(let i=1;i<keys.length;i++){if(q<=keys[i][0]){let [q0,v0]=keys[i-1],[q1,v1]=keys[i];return v0+(v1-v0)*ease((q-q0)/Math.max(1e-6,q1-q0));}}return keys[keys.length-1][1];};
export const captionAt=f=>cues.find(c=>f>=c.startFrame&&f<c.endFrame);
// Safe design target: x=76..904, y=180..1570. Actual platform controls vary.
export function captionLayout(c){let size=58,lines=wrap(c.text,size,780);while(lines.length>2&&size>43){size--;lines=wrap(c.text,size,780);}return {size,lines};}
export function captionSVG(s,frame){const c=captionAt(frame);if(!c)return '';let {size,lines}=captionLayout(c),lead=size+12,base=1510-(lines.length-1)*lead;let left=80,right=900,center=(left+right)/2;const {b,f}=cinematicFrame(s);let conflict=b.entries.some(e=>headBounds(e,b).some(q=>{let x=(q[0]-f.x)*f.zoom+540,y=(q[1]-f.y)*f.zoom+960;return x>left&&x<right&&y>base-size-25&&y<1545;}));if(conflict)base=1260-(lines.length-1)*lead;
if(s.shot.id==='S13'&&s.phase>=.10&&s.phase<.86)base=655-(lines.length-1)*lead;let max=Math.max(...lines.map(l=>width(l,size)));let top=base-size-15,h=(lines.length-1)*lead+size+37;
let out=rect(center-max/2-22,top,max+44,h,23,navy,'opacity=".83"');let emphasis=c.emphasis?c.emphasis.split(' '):[];let offset=0;
for(let i=0;i<lines.length;i++){let l=lines[i],x=center-width(l,size)/2;for(let word of l.split(' ')){let color=emphasis.includes(word)?gold:ivory;out+=txt(word,x,base+i*lead,size,color);x+=width(word+' ',size);offset++;}}
return `<g id="p06-caption" opacity="${(.92+.08*ease((frame-c.startFrame)/3)).toFixed(3)}">${out}</g>`;}
const headline=(str,x,y,size,color=ivory)=>txt(str,x,y,size,color,'center',navy);
function pack(p){let progress=ease(p*2.8),a=reveal(p,0,1);let content=`<g transform="rotate(-9)">${rect(-260,-66,520,132,45,'#fcf7eb','stroke="#bdc6cb" stroke-width="5"')}${rect(98,-66,162,132,36,'#76b6c6')}${rect(-100,-39,150,78,15,'#e6d9d7')}<path d="M-54 -23V23" stroke="#bd4771" stroke-width="12" stroke-linecap="round"/><path d="M5 -23V23" stroke="#bd4771" stroke-width="12" stroke-linecap="round" opacity="${progress}"/></g>`;return group(487,270,.8*pop(p),content+headline('POSITIF?!',0,165,70,gold),a);}
function calendar(p){let month=Math.min(7,1+Math.floor(ease(p)*7)),q=pop((p*7)%1);let body=rect(-130,-130,260,225,24,'#f8efde')+rect(-130,-130,260,59,20,'#ca675b')+txt('BULAN',0,-88,35,ivory,'center')+group(0,40,q,txt(String(month),0,0,112,navy,'center'))+txt('KEHAMILAN',0,75,25,navy,'center');return group(205,215,.62,body,reveal(p,0,1));}
function chat(p){let content=rect(-325,-200,650,385,36,'#e9e4d8','stroke="#173a35" stroke-width="6"')+rect(-325,-200,650,68,30,'#326d5d')+txt('GRUP BAPAK-BAPAK',-290,-157,35,ivory)+txt('Ilustrasi chat',290,-157,20,ivory,'right');const msgs=[['Pak Rudi','Jadwal futsal kapan?',0.03],['Pak Bimo','Besok kelas senam, Pak.',.30],['Pak Dedi','Ada yang bahas kontraksi?',.57]];msgs.forEach(([name,message,start],i)=>{let a=ease((p-start)/.14);let x=i%2?-235:-295,y=-111+i*90;content+=group(x+(1-a)*40,y,1,rect(0,0,530,77,16,i%2?'#d1efb8':'#fffdf4')+txt(name,18,26,23,'#3c806b')+txt(message,18,61,32,navy),a);});return group(430,350,.82,content,reveal(p,0,1));}
function povHand(x,y,flip,pat){
 // Real hand resting on the side of the belly: palm, four fanned fingers, thumb, nails.
 let fingers=[[-42,-58,-18,72],[-15,-70,-6,86],[13,-70,6,82],[39,-58,17,68]].map(([fx,fy,rot,len])=>
  `<g transform="translate(${fx} ${fy}) rotate(${rot})"><rect x="-13" y="${-len}" width="26" height="${len+18}" rx="13" fill="#e8b98f" stroke="#b9825c" stroke-width="3"/><ellipse cx="0" cy="${-len+13}" rx="7" ry="10" fill="#f6d9bd"/></g>`).join('');
 let thumb=`<g transform="translate(${flip*-56} 6) rotate(${flip*-52})"><rect x="-12" y="-72" width="24" height="82" rx="12" fill="#e8b98f" stroke="#b9825c" stroke-width="3"/><ellipse cx="0" cy="-60" rx="6" ry="9" fill="#f6d9bd"/></g>`;
 return `<g transform="translate(${x} ${y+pat}) rotate(${flip*108}) scale(${flip} 1)">${fingers}${thumb}<ellipse cx="0" cy="0" rx="50" ry="66" fill="#eebd97" stroke="#b9825c" stroke-width="4"/><path d="M-34 -18Q0 -4 34 -20M-30 16Q2 28 32 12" fill="none" stroke="#c98f63" stroke-width="3" opacity=".65"/></g>`;
}
function povFoot(x,y,rot,flip,lift,wiggle){
 // Foot + sandal peeking out from under the belly: sole, strap, toes that wiggle.
 let toes=[[-44,126,20],[-19,138,17],[4,141,15],[25,137,13],[43,127,11]].map(([tx,ty,r],i)=>
  `<circle cx="${tx}" cy="${ty+Math.sin(wiggle+i*1.1)*4}" r="${r}" fill="#eebd97" stroke="#b9825c" stroke-width="3"/><ellipse cx="${tx}" cy="${ty+Math.sin(wiggle+i*1.1)*4-r*.42}" rx="${r*.42}" ry="${r*.3}" fill="#f6d9bd"/>`).join('');
 return `<g transform="translate(${x} ${y-lift}) rotate(${rot}) scale(${flip*(1.22+lift/420)} ${1.22+lift/420})">
 <ellipse cx="6" cy="${168+lift*.7}" rx="96" ry="25" fill="#4a3b30" opacity="${.30-lift/300}"/>
 <path d="M-42 -218L42 -218L38 -142L-38 -142Z" fill="#33566b" stroke="#213d4e" stroke-width="4"/>
 <path d="M-37 -152L37 -152L34 -92Q0 -76 -34 -92Z" fill="#e8b98f" stroke="#b9825c" stroke-width="3"/>
 <ellipse cx="0" cy="48" rx="84" ry="152" fill="#d96f4e" stroke="#8f3f2a" stroke-width="6"/>
 <ellipse cx="0" cy="48" rx="67" ry="134" fill="#e88a63"/>
 <path d="M-37 -96L37 -96C49 -28 53 48 45 106Q0 126 -45 106C-53 48 -49 -28 -37 -96Z" fill="#eebd97" stroke="#b9825c" stroke-width="3"/>
 ${toes}
 <path d="M-60 58Q0 14 60 58L54 92Q0 50 -54 92Z" fill="#2e7f86" stroke="#1d565c" stroke-width="4"/>
 <path d="M-52 66Q0 30 52 66" fill="none" stroke="#7fc4c9" stroke-width="5" opacity=".8"/>
 <circle cx="0" cy="104" r="11" fill="#2e7f86" stroke="#1d565c" stroke-width="3"/></g>`;
}
function shoePOV(p){
 // First-person insert with a HARD CUT in/out (opacity 0/1, no dissolve ghosting).
 // Sequential searching: look centre -> left (left foot slides/taps, toes wiggle)
 // -> right (right foot slides) -> small shuffle steps -> settle, hand pats belly.
 if(!cut(p,.10,.86))return '';
 let q=(p-.10)/.76;
 let look=track(q,[[0,0],[.16,0],[.30,-1],[.44,-1],[.57,1],[.71,1],[.85,0],[1,0]]);
 let sx=-look*48; // world shifts opposite the gaze
 let bob=Math.sin(q*Math.PI*6)*7*(0.4+0.6*Math.abs(look));
 let breath=1+Math.sin(q*Math.PI*5)*.012;
 let sway=track(q,[[0,0],[.34,-16],[.57,16],[.8,-7],[1,0]]);
 let lx=track(q,[[0,208],[.18,208],[.34,152],[.48,192],[.62,168],[.82,202],[1,206]]);
 let ly=track(q,[[0,1280],[.34,1316],[.48,1290],[.82,1302],[1,1296]]);
 let rx=track(q,[[0,872],[.44,872],[.60,930],[.74,896],[.88,882],[1,876]]);
 let ry=track(q,[[0,1280],[.60,1318],[.74,1292],[1,1296]]);
 let liftL=Math.max(0,Math.sin(q*Math.PI*4.4))*22*(q>.14&&q<.72?1:.35);
 let liftR=Math.max(0,Math.sin(q*Math.PI*4.4+Math.PI))*22*(q>.4&&q<.9?1:.35);
 let pat=track(q,[[0,0],[.62,0],[.70,14],[.78,0],[.86,10],[.94,0],[1,0]]);
 let body=`<defs><linearGradient id="p06-wall" x2="0" y2="1"><stop stop-color="#d9c9ae"/><stop offset="1" stop-color="#c3ab8a"/></linearGradient><linearGradient id="p06-floor" x2="0" y2="1"><stop stop-color="#b7a184"/><stop offset="1" stop-color="#e3d0b4"/></linearGradient><radialGradient id="p06-belly" cx="42%" cy="22%"><stop stop-color="#b3cedb"/><stop offset=".62" stop-color="#7ea6ba"/><stop offset="1" stop-color="#4d778e"/></radialGradient></defs>`;
 body+=`<rect width="1080" height="452" fill="url(#p06-wall)"/><rect y="452" width="1080" height="1468" fill="url(#p06-floor)"/>`;
 // Doorway + plant on the far wall, drifting with the gaze so the look-around reads.
 body+=`<g transform="translate(${sx} 0)"><rect x="66" y="86" width="216" height="366" rx="10" fill="#6d5844"/><rect x="86" y="106" width="176" height="346" rx="8" fill="#4c3d30"/><circle cx="238" cy="282" r="9" fill="#d8b878"/><path d="M884 452L902 356H986L1004 452Z" fill="#9a5b43"/><path d="M944 356C920 286 872 262 838 276C872 316 906 338 944 356C946 282 978 238 1022 232C1014 292 986 334 944 356C938 292 912 250 876 240C884 300 908 338 944 356Z" fill="#4f7d5a"/></g>`;
 body+=`<rect y="438" width="1080" height="20" fill="#8a7358"/>`;
 // Perspective floor tiles converging to a vanishing point that follows the gaze.
 let vx=540+sx*1.7;
 for(let x=-720;x<=1800;x+=360)body+=`<path d="M${vx} 452L${x+sx} 1920" stroke="#9e8c79" stroke-width="4" opacity=".34"/>`;
 for(let y of [492,548,624,728,872,1072,1348,1720])body+=`<path d="M0 ${y}H1080" stroke="#9e8c79" stroke-width="4" opacity=".32"/>`;
 body+=`<path d="M${356+sx*.5} 668L${724+sx*.5} 668L${792+sx*.5} 824L${288+sx*.5} 824Z" fill="#a8574a" opacity=".34"/><path d="M${384+sx*.5} 692L${696+sx*.5} 692L${742+sx*.5} 800L${338+sx*.5} 800Z" fill="none" stroke="#e0b48a" stroke-width="5" opacity=".55"/>`;
 // Forearms, then legs/feet: the belly dome drawn next occludes the inner
 // half of each foot, so each sandal is only partly visible at its lower sides.
 body+=`<path d="M70 1960L118 1560" stroke="#52788d" stroke-width="104" stroke-linecap="round"/><path d="M1010 1960L962 1560" stroke="#52788d" stroke-width="104" stroke-linecap="round"/>`;
 body+=`<path d="M118 1590L216 1218" stroke="#e8b98f" stroke-width="66" stroke-linecap="round"/><path d="M962 1590L864 1218" stroke="#e8b98f" stroke-width="66" stroke-linecap="round"/>`;
 // Forearms from the lower corners (sleeve then skin), hands land on the belly.
 body+=povFoot(lx+sx*.35,ly+bob,track(q,[[0,-7],[.34,-21],[.6,-12],[1,-10]]),1,liftL,q*34);
 body+=povFoot(rx+sx*.35,ry-bob,track(q,[[0,7],[.6,21],[.82,12],[1,10]]),-1,liftR,q*34+2.4);
 // Breathing, swaying belly dome.
 body+=`<g transform="translate(${540+sway} ${1180+bob}) scale(${breath} ${2-breath}) translate(-540 -1180)"><path d="M282 1920L252 1520C224 1196 338 902 540 902C742 902 856 1196 828 1520L798 1920Z" fill="url(#p06-belly)" stroke="#3b5768" stroke-width="7"/><path d="M196 1246Q540 966 884 1246" fill="none" stroke="#d7e4e9" stroke-width="8" opacity=".4"/><path d="M300 1420Q540 1280 780 1420" fill="none" stroke="#41667c" stroke-width="6" opacity=".35"/><path d="M252 1618Q540 1712 828 1618" fill="none" stroke="#41667c" stroke-width="7" opacity=".45"/><path d="M330 1470Q386 1526 372 1596M750 1470Q694 1526 708 1596" fill="none" stroke="#41667c" stroke-width="5" opacity=".35"/><ellipse cx="408" cy="1086" rx="150" ry="86" fill="#ffffff" opacity=".14" transform="rotate(-18 408 1086)"/></g>`;
 body+=povHand(262+sway,1172+bob,1,0)+povHand(818+sway,1172-bob,-1,pat);
 body+=headline('POV: cari sandal',540,300,58,gold);
 return `<g id="p06-pov-sandal">${body}</g>`;
}
function arena(p){
 // Hard cut in/out (no fade, no double-ghost over the wall board). The backing
 // panel sits below the HUD (top edge y=174) and well above the SENAM BERSAMA
 // wall board, so it reads as a graphic overlay, not as the board itself.
 if(!cut(p,.05,.95))return '';
 let strike=600*(1-ease((p-.05)*3.2));
 let senam=p>=.26?group(0,94,pop((p-.26)*2.6),headline('SENAM HAMIL!',0,0,73,gold)):'' ;
 return group(540,258,.88,rect(-430,-95,860,252,28,navy,'opacity=".74" stroke="#ffcf72" stroke-opacity=".35" stroke-width="3"')+headline('TURNAMEN FUTSAL',0,0,56,ivory)+`<path d="M-300 -20L300 -36" stroke="#ed8065" stroke-width="12" stroke-linecap="round" stroke-dasharray="600" stroke-dashoffset="${strike}"/>`+senam);
}
// Screen-space foreground silhouettes at the frame edges (door frame, curtain,
// lamp, spectators, IV stand): depth without covering faces or the main action.
// Drawn under HUD + caption, above the scene.
function foreground(id){
 const edge='#142c38';
 switch(id){
  case 'S04':return `<g id="fg-door"><rect x="1022" width="58" height="1920" fill="${edge}" opacity=".30"/><rect x="1014" width="8" height="1920" fill="${edge}" opacity=".45"/><path d="M0 470H66L58 1010Q28 1042 0 1014Z" fill="#2e7f86" opacity=".38"/><path d="M0 560H62M0 920H59" stroke="#bfe3e6" stroke-width="7" opacity=".35"/></g>`;
  case 'S06':case 'S07':case 'S11':return `<g id="fg-night"><path d="M0 0H48C34 420 52 900 32 1320C24 1560 36 1760 26 1920H0Z" fill="#101d33" opacity=".42"/><path d="M16 0C8 500 24 1100 12 1920" fill="none" stroke="#2c4470" stroke-width="10" opacity=".5"/><g opacity=".34" fill="#0d1830"><path d="M28 1640L74 1508H168L214 1640Z"/><rect x="114" y="1640" width="14" height="180"/><rect x="0" y="1818" width="252" height="102"/></g></g>`;
  case 'S18':return `<g id="fg-crowd" fill="#12333a"><g opacity=".52"><circle cx="66" cy="1852" r="92"/><path d="M-60 1920Q66 1796 192 1920Z"/><circle cx="1018" cy="1864" r="100"/><path d="M884 1920Q1018 1788 1152 1920Z"/></g><g opacity=".26"><circle cx="212" cy="1952" r="72"/><circle cx="866" cy="1960" r="66"/></g><rect x="1058" y="300" width="7" height="900" opacity=".35"/><path d="M1065 306L1002 344L1065 384Z" fill="#ed8065" opacity=".55"/></g>`;
  case 'S22':case 'S23':return `<g id="fg-ward"><path d="M0 0H52C38 480 58 1100 40 1920H0Z" fill="#1d4a52" opacity=".34"/><g opacity=".36" stroke="#17323e" fill="#17323e"><rect x="1058" y="330" width="7" height="1180" stroke="none"/><path d="M1028 330H1092" stroke-width="7"/><rect x="1016" y="344" width="46" height="118" rx="14" fill="#bfe0e4" stroke="none" opacity=".8"/></g></g>`;
  default:return '';
 }
}
function accents(p){let a=reveal(p,0,.85),r=40+60*ease(p);return `<g opacity="${a}" stroke="${gold}" stroke-width="9" stroke-linecap="round">${[0,1,2,3,4].map(i=>{let th=(i-2)*.34;return `<path d="M${(815+r*Math.cos(th)).toFixed(2)} ${(390+r*Math.sin(th)).toFixed(2)}l${(30*Math.cos(th)).toFixed(2)} ${(30*Math.sin(th)).toFixed(2)}"/>`;}).join('')}</g>`;}
function cta(p){let a=reveal(p,0,1.15);return group(490,345,pop(p),headline('KIRA-KIRA KUAT',0,0,57,ivory)+headline('SAMPAI BULAN KE?',0,82,70,gold)+txt('Tulis jawabanmu di komentar',0,140,34,ivory,'center',navy),a);}
export function graphicsSVG(s,frame){let p=s.phase,id=s.shot.id,out='';switch(id){case'S01':out=pack(p);break;case'S02':out=accents(p);break;case'S09':out=calendar(p);break;case'S13':out=shoePOV(p);break;case'S17':out=chat(p);break;case'S19':out=arena(p);break;case'S28':out=cta(p);break;}
// Only selected energetic scene changes use a brief edge accent; emotional shots use straight cuts.
if(['S08','S09','S14','S18'].includes(id)){let q=(frame-s.shot.startFrame)/9;if(q<1)out+=`<path d="M0 0H${Math.round(150*(1-ease(q)))}L0 1920Z" fill="${gold}" opacity="${.65*(1-q)}"/>`;}
return `<g id="p06-graphics">${out}${foreground(id)}</g>`;}
const hud=()=>`<g id="aeydam-hud"><rect width="1080" height="190" fill="url(#hudfade)"/><defs><linearGradient id="hudfade" x2="0" y2="1"><stop stop-color="#081726" stop-opacity=".55"/><stop offset="1" stop-color="#081726" stop-opacity="0"/></linearGradient></defs>${txt('AEYDAM',540,72,36,'#efd09a','center',navy)}${txt('WHAT IF  EP 05',540,118,26,ivory,'center',navy)}</g>`;
export function graphicsFrame(t,frame){const s=animationState(t,frame),base=cinematicSVG(s);return base.replace(/<\/svg>$/,graphicsSVG(s,frame)+hud()+captionSVG(s,frame)+'</svg>');}
