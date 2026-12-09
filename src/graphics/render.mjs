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
 // Palm pressed on the belly dome: rounded palm, four tapered two-segment
 // fingers fanning along the curve, thumb on the inner side, nails.
 const skin='#eebd97',shade='#b9825c';
 const fing=(fx,fy,ang,len,w,curl)=>{
  const a=ang*Math.PI/180,jx=fx+Math.sin(a)*len*.58,jy=fy-Math.cos(a)*len*.58;
  const a2=a+curl*Math.PI/180,tx=jx+Math.sin(a2)*len*.42,ty=jy-Math.cos(a2)*len*.42;
  const d=`M${fx} ${fy} Q${(fx+jx)/2} ${(fy+jy)/2} ${jx.toFixed(1)} ${jy.toFixed(1)} Q${(jx+tx)/2} ${(jy+ty)/2} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
  return `<path d="${d}" fill="none" stroke="${shade}" stroke-width="${w+5}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${skin}" stroke-width="${w}" stroke-linecap="round"/><ellipse cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" rx="${w*.30}" ry="${w*.40}" transform="rotate(${ang+curl} ${tx.toFixed(1)} ${ty.toFixed(1)})" fill="#f6d9bd" stroke="${shade}" stroke-width="2"/>`;};
 const fingers=fing(-40,-46,-24,104,25,-16)+fing(-14,-56,-8,122,26,-10)+fing(14,-56,8,116,26,10)+fing(40,-46,24,96,23,16);
 const thumb=fing(flip*48,26,flip*58,92,27,-flip*20); // thumb medial, not mirrored
 const palm=`<path d="M-52 58 Q-62 -6 -40 -44 Q-18 -66 8 -62 Q44 -56 54 -18 Q60 30 40 62 Q14 84 -16 78 Q-44 74 -52 58Z" fill="${skin}" stroke="${shade}" stroke-width="4" stroke-linejoin="round"/><path d="M-34 -18Q2 -2 36 -20M-30 24Q4 38 32 20" fill="none" stroke="#c98f63" stroke-width="3.5" opacity=".6"/>`;
 return `<g transform="translate(${x} ${y+pat}) rotate(${flip*38}) scale(${flip} 1)">${fingers}${thumb}${palm}</g>`;
}
function povFoot(x,y,rot,flip,lift,wiggle){
 // Foot + sandal peeking out from under the belly: sole, strap, toes that wiggle.
 // Drawn large (base scale 1.5) so sandal, strap and individual toes read
 // clearly on both lower sides of the dome; the belly occludes only the
 // innermost toe/sandal edge.
 let toes=[[52,124,24],[24,140,20],[-2,146,18],[-27,140,15],[-49,128,13]].map(([tx,ty,r],i)=>
  `<circle cx="${tx}" cy="${ty+Math.sin(wiggle+i*1.1)*4}" r="${r}" fill="#eebd97" stroke="#b9825c" stroke-width="3"/><ellipse cx="${tx}" cy="${ty+Math.sin(wiggle+i*1.1)*4-r*.42}" rx="${r*.44}" ry="${r*.32}" fill="#f6d9bd"/>`).join('');
 return `<g transform="translate(${x} ${y-lift}) rotate(${rot}) scale(${flip*(1.08+lift/420)} ${1.08+lift/420})">
 <ellipse cx="6" cy="${172+lift*.7}" rx="102" ry="26" fill="#4a3b30" opacity="${.30-lift/300}"/>
 <path d="M-46 -218L46 -218L41 -142L-41 -142Z" fill="#33566b" stroke="#213d4e" stroke-width="4"/>
 <path d="M-40 -152L40 -152L37 -92Q0 -74 -37 -92Z" fill="#e8b98f" stroke="#b9825c" stroke-width="3"/>
 <ellipse cx="0" cy="48" rx="92" ry="160" fill="#d96f4e" stroke="#8f3f2a" stroke-width="6"/>
 <ellipse cx="0" cy="48" rx="74" ry="141" fill="#e88a63"/>
 <path d="M-40 -96L40 -96C53 -28 57 48 49 108Q0 130 -49 108C-57 48 -53 -28 -40 -96Z" fill="#eebd97" stroke="#b9825c" stroke-width="3"/>
 ${toes}
 <path d="M-72 50Q0 -2 72 50L64 98Q0 46 -64 98Z" fill="#2e7f86" stroke="#1d565c" stroke-width="4"/>
 <path d="M-62 60Q0 16 62 60" fill="none" stroke="#7fc4c9" stroke-width="6" opacity=".8"/>
 <circle cx="0" cy="110" r="12" fill="#2e7f86" stroke="#1d565c" stroke-width="3"/></g>`;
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
 // Feet sit low and outboard (settle x=168/912, symmetric about 540) so the
 // enlarged sandals + toes clear the round dome on both lower sides.
 let lx=track(q,[[0,242],[.18,242],[.34,200],[.48,232],[.62,214],[.82,238],[1,242]]);
 let ly=track(q,[[0,1425],[.34,1460],[.48,1434],[.82,1442],[1,1430]]);
 let rx=track(q,[[0,838],[.44,838],[.60,880],[.74,848],[.88,842],[1,838]]);
 let ry=track(q,[[0,1425],[.60,1462],[.74,1436],[1,1430]]);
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
 // Forearm skin runs to the wrist at the dome edge so hand contact is unbroken.
 body+=`<path d="M118 1590L234 1298" stroke="#e8b98f" stroke-width="70" stroke-linecap="round"/><path d="M962 1590L846 1298" stroke="#e8b98f" stroke-width="70" stroke-linecap="round"/>`;
 body+=povFoot(lx+sx*.35,ly+bob,track(q,[[0,-7],[.34,-21],[.6,-12],[1,-10]]),1,liftL,q*34);
 body+=povFoot(rx+sx*.35,ry-bob,track(q,[[0,7],[.6,21],[.82,12],[1,10]]),-1,liftR,q*34+2.4);
 // Breathing, swaying belly: round and symmetric about x=540 (widest ~720px
 // at y~1200, top y=888) instead of the old tall oval; shirt tapers below.
 body+=`<g transform="translate(${540+sway} ${1180+bob}) scale(${breath} ${2-breath}) translate(-540 -1180)"><path d="M238 1920L205 1560C140 1380 128 1240 168 1108C220 935 370 872 540 872C710 872 860 935 912 1108C952 1240 940 1380 875 1560L842 1920Z" fill="url(#p06-belly)" stroke="#3b5768" stroke-width="7"/><path d="M214 1226Q540 952 866 1226" fill="none" stroke="#d7e4e9" stroke-width="8" opacity=".4"/><path d="M240 1376Q540 1236 840 1376" fill="none" stroke="#41667c" stroke-width="6" opacity=".35"/><path d="M292 1624Q540 1718 788 1624" fill="none" stroke="#41667c" stroke-width="7" opacity=".45"/><path d="M338 1462Q392 1522 380 1596M742 1462Q688 1522 700 1596" fill="none" stroke="#41667c" stroke-width="5" opacity=".35"/><ellipse cx="398" cy="1046" rx="162" ry="88" fill="#ffffff" opacity=".14" transform="rotate(-18 398 1046)"/></g>`;
 // Palms pressed onto both dome sides (centres inside the silhouette).
 body+=povHand(300+sway,1252+bob,1,0)+povHand(780+sway,1252-bob,-1,pat);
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
  case 'S04':return `<g id="fg-speed" stroke="#ffffff" stroke-width="7" stroke-linecap="round" opacity=".35"><path d="M60 620H300M20 760H240M90 920H330M640 560H900M700 700H980"/></g><g id="fg-door"><rect x="1022" width="58" height="1920" fill="${edge}" opacity=".30"/><rect x="1014" width="8" height="1920" fill="${edge}" opacity=".45"/><path d="M0 470H66L58 1010Q28 1042 0 1014Z" fill="#2e7f86" opacity=".38"/><path d="M0 560H62M0 920H59" stroke="#bfe3e6" stroke-width="7" opacity=".35"/></g>`;
  case 'S11':return `<g id="fg-night"><path d="M0 0H48C34 420 52 900 32 1320C24 1560 36 1760 26 1920H0Z" fill="#101d33" opacity=".42"/><path d="M16 0C8 500 24 1100 12 1920" fill="none" stroke="#2c4470" stroke-width="10" opacity=".5"/><g opacity=".34" fill="#0d1830"><path d="M28 1640L74 1508H168L214 1640Z"/><rect x="114" y="1640" width="14" height="180"/><rect x="0" y="1818" width="252" height="102"/></g></g>`;
  // S06/S07: curtains both edges, hanging lamp + picture frame fill the upper
  // wall, bedside table/lamp and slippers fill the floor corners. Everything
  // sits outside the subtitle panel (x~90..990, y~1367..1532) or below it.
  case 'S06':case 'S07':return `<g id="fg-night"><path d="M0 0H52C38 420 56 900 36 1320C28 1560 40 1760 30 1920H0Z" fill="#101d33" opacity=".42"/><path d="M18 0C10 500 26 1100 14 1920" fill="none" stroke="#2c4470" stroke-width="10" opacity=".5"/><path d="M1080 0H1032C1044 420 1028 900 1046 1320C1052 1560 1042 1760 1050 1920H1080Z" fill="#101d33" opacity=".38"/><g opacity=".30"><rect x="884" y="196" width="150" height="196" rx="8" fill="#0d1830"/><rect x="900" y="212" width="118" height="164" rx="6" fill="#27406e"/><circle cx="959" cy="268" r="26" fill="#d9c9ae" opacity=".8"/><path d="M900 376L946 318L982 352L1004 330L1018 376Z" fill="#16294d"/></g><g opacity=".34" fill="#0d1830"><path d="M28 1640L74 1508H168L214 1640Z"/><rect x="114" y="1640" width="14" height="180"/><rect x="0" y="1818" width="252" height="102"/><rect x="896" y="1688" width="184" height="232"/><rect x="920" y="1720" width="136" height="64" rx="8" fill="#1b2c4f"/><circle cx="988" cy="1752" r="8" fill="#d8b878"/></g><g opacity=".5"><ellipse cx="330" cy="1846" rx="74" ry="24" fill="#7a4a5e"/><ellipse cx="462" cy="1872" rx="74" ry="24" fill="#7a4a5e"/><path d="M292 1838Q330 1806 368 1838M424 1864Q462 1832 500 1864" fill="none" stroke="#c98aa0" stroke-width="9"/></g></g>`;
  // S18: bigger spectator silhouettes fill the lower court, bunting + banner
  // edges fill the hall roof corners (below HUD, clear of the crowd/action).
  case 'S18':return `<g id="fg-crowd" fill="#12333a"><g opacity=".55"><circle cx="58" cy="1826" r="112"/><path d="M-84 1920Q58 1772 200 1920Z"/><circle cx="1026" cy="1840" r="120"/><path d="M872 1920Q1026 1764 1180 1920Z"/></g><g opacity=".28"><circle cx="226" cy="1946" r="84"/><circle cx="848" cy="1956" r="76"/></g><g opacity=".5"><path d="M0 208Q180 292 360 224" fill="none" stroke="#12333a" stroke-width="6"/><path d="M42 232L84 246L58 292Z" fill="#ed8065"/><path d="M132 254L174 260L152 306Z" fill="#ffcf72"/><path d="M224 252L266 246L250 294Z" fill="#2e7f86"/><path d="M1080 208Q900 292 720 224" fill="none" stroke="#12333a" stroke-width="6"/><path d="M1038 232L996 246L1022 292Z" fill="#2e7f86"/><path d="M948 254L906 260L928 306Z" fill="#ed8065"/><path d="M856 252L814 246L830 294Z" fill="#ffcf72"/></g><rect x="1058" y="300" width="7" height="900" opacity=".35"/><path d="M1065 306L1002 344L1065 384Z" fill="#ed8065" opacity=".55"/></g>`;
  // S21: near door frames/pillars at both edges + bench silhouettes in the
  // lower corners give corridor depth; narrow/translucent so heads, feet and
  // the subtitle panel stay clear.
  case 'S21':return `<g id="fg-corridor"><g opacity=".34" fill="#1d4a52"><path d="M0 0H40L30 1920H0Z"/><path d="M1080 0H1040L1050 1920H1080Z"/></g><g opacity=".30" fill="#17323e"><rect x="40" y="560" width="10" height="760"/><rect x="1030" y="560" width="10" height="760"/><rect x="0" y="986" width="86" height="16" rx="8"/><rect x="994" y="986" width="86" height="16" rx="8"/></g><g opacity=".36" fill="#1d4a52"><rect x="0" y="1696" width="238" height="34" rx="10"/><rect x="18" y="1730" width="20" height="120"/><rect x="196" y="1730" width="20" height="120"/><rect x="842" y="1696" width="238" height="34" rx="10"/><rect x="862" y="1730" width="20" height="120"/><rect x="1042" y="1730" width="20" height="120"/></g></g>`;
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
