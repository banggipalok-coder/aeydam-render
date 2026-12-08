// EP05 P02: frame-pure, editable 2D articulated rig (not a 3D simulation).
import {adamHeads} from './adam-heads.mjs';
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
export const mix=(a,b,t)=>a+(b-a)*t;
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
export const mul=(a,s)=>a.map(v=>v*s);
export const dist=(a,b)=>Math.hypot(...sub(a,b));
const rad=d=>d*Math.PI/180;
export const rotate=(p,d)=>[p[0]*Math.cos(rad(d))-p[1]*Math.sin(rad(d)),p[0]*Math.sin(rad(d))+p[1]*Math.cos(rad(d))];
const fmt=p=>p.map(v=>v.toFixed(3)).join(' ');
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[x]));
const prefix=(s,id)=>s.replace(/\bid="([^"]+)"/g,(_,v)=>`id="${id}-${v}"`).replace(/url\(#([^)]*)\)/g,(_,v)=>`url(#${id}-${v})`);
export function solveIK(root,goal,l1,l2,bend=1){
 const v=sub(goal,root),d=Math.hypot(...v),a=Math.atan2(v[1],v[0]),r=clamp(d,Math.abs(l1-l2)+.001,l1+l2-.001),b=Math.acos(clamp((l1*l1+r*r-l2*l2)/(2*l1*r),-1,1));
 const joint=add(root,[l1*Math.cos(a+b*bend),l1*Math.sin(a+b*bend)]),end=add(root,[r*Math.cos(a),r*Math.sin(a)]);
 return {root,joint,end,target:goal,error:dist(end,goal),reachable:Math.abs(d-r)<.01};
}
export const CAST={
 adam:{skin:'#ffc7a0',shade:'#d58d70',hair:'#303238',shirt:'#334c66',shirtLight:'#607b94',pants:'#343941',shoe:'#f4f0e8',scale:1,head:'adam'},
 wife:{skin:'#efb58d',shade:'#b8795d',hair:'#392d34',shirt:'#b36765',shirtLight:'#e69b8c',pants:'#69564c',shoe:'#efddbe',scale:.94,head:'wife'},
 mechanic:{skin:'#c99268',shade:'#906047',hair:'#2f2725',shirt:'#587c78',shirtLight:'#84a7a0',pants:'#43515a',shoe:'#d8d3c6',scale:1.02,head:'mechanic'},
 father:{skin:'#d8a27e',shade:'#aa7155',hair:'#36312d',shirt:'#c18d46',shirtLight:'#e2b96e',pants:'#595564',shoe:'#e3dbc8',scale:.98,head:'father'},
 clinician:{skin:'#e4ad83',shade:'#ab7359',hair:'#352e37',shirt:'#558da1',shirtLight:'#86bbca',pants:'#477487',shoe:'#f7f7ef',scale:.97,head:'clinician'},
};
export const PALETTES={home:['#526d86','#91a6b7','#364353'],night:['#776b8b','#a99bb6','#454359'],sport:['#397b75','#7bada1','#344c59'],hospital:['#8aa9b3','#c0d5d9','#526a80'],work:['#596c78','#a6b4b9','#39454f']};
const expressions=new Set(['neutral','happy','sad','worried','surprised','laugh','thinking','confused','embarrassed','excited','speaking','serious']);
const withTransform=(tail,tr)=>{const old=/\s+transform="([^"]*)"/.exec(tail);return tail.replace(/\s+transform="[^"]*"/,'')+` transform="${tr}${old?' '+old[1]:''}"`;};
function adamHead(view,expression,blink,look,id){
 const key=view==='front'?`expr_${expression}`:view; const h=adamHeads[key]||adamHeads.front;
 let head=h.head;
 // Apply blinking to complete eye groups, avoiding pupil/eyelid drift.
 if(blink>.02){const sy=1-clamp(blink,0,.95);head=head.replace(/<g id="(eye-[^"]+)" data-pivot="([\d.]+) ([\d.]+)"([^>]*)>/g,(_,n,x,y,tail)=>`<g id="${n}" data-pivot="${x} ${y}"${withTransform(tail,`translate(0 ${Number(y)*(1-sy)}) scale(1 ${sy})`)}>`);}
 if(look){head=head.replace(/<g id="(iris-[^"]+)"([^>]*)>/g,(_,n,tail)=>`<g id="${n}"${withTransform(tail,`translate(${clamp(look[0],-3,3)} ${clamp(look[1],-2,2)})`)}>`);}
 return prefix(`${h.defs}<g transform="translate(${-h.pivot[0]} ${-h.pivot[1]})">${head}</g>`,id);
}
function newHead(p,expression,blink,look,view,id){
 const wife=p.head==='wife',clin=p.head==='clinician',mech=p.head==='mechanic';const surprised=expression==='surprised',happy=['happy','laugh','excited'].includes(expression),worried=['worried','sad','serious'].includes(expression);
 const eyeH=(surprised?24:happy?15:20)*(1-clamp(blink,0,.94));const face=wife?'M-113 -205 Q-108 -269 -5 -280 Q100 -272 111 -194 L104 -103 Q83 -30 0 -17 Q-83 -30 -104 -103Z':mech?'M-116 -207 Q-100 -269 0 -270 Q110 -267 116 -204 L108 -90 Q85 -24 0 -17 Q-88 -25 -108 -90Z':'M-112 -204 Q-104 -273 0 -273 Q107 -271 113 -203 L107 -108 Q94 -33 0 -17 Q-94 -33 -107 -108Z';
 const mouth=surprised?'<ellipse cx="0" cy="-65" rx="16" ry="21" fill="#663c3a"/>':happy?'<path d="M-24 -70 Q0 -49 24 -70 Q14 -37 0 -39 Q-16 -40 -24 -70Z" fill="#653a39"/><path d="M-20 -68 Q0 -61 20 -68 L15 -58 Q0 -52 -15 -58Z" fill="#fff6e8"/>':worried?'<path d="M-18 -61 Q0 -77 18 -61" fill="none" stroke="#74453b" stroke-width="5" stroke-linecap="round"/>':'<path d="M-18 -66 Q0 -55 18 -66" fill="none" stroke="#74453b" stroke-width="4" stroke-linecap="round"/>';
 const ey=(x)=>`<ellipse cx="${x}" cy="-122" rx="21" ry="${eyeH}" fill="#fff9f1" stroke="#835848" stroke-width="2"/><ellipse cx="${x+clamp(look?.[0]||0,-4,4)}" cy="${-122+clamp(look?.[1]||0,-3,3)}" rx="12" ry="${eyeH*.85}" fill="#483326"/><ellipse cx="${x-3}" cy="${-127}" rx="4" ry="${Math.max(1,eyeH*.22)}" fill="#fff"/>`;
 // Supporting heads have authored front and oblique silhouette; not a real 3D turn.
 return `<g transform="${view==='front'?'':view==='side'?'translate(26 0) scale(.68 1)':'scale(.88 1)'}"><defs><linearGradient id="${id}-skin" x2=".7" y2="1"><stop stop-color="${p.skin}"/><stop offset="1" stop-color="${p.shade}"/></linearGradient></defs>${wife?`<path d="M-124 -196 Q-140 -292 -10 -305 Q122 -310 139 -186 L132 -37 Q112 16 65 5 L-73 9 Q-130 -1 -133 -54Z" fill="${p.hair}"/>`:''}<ellipse cx="-112" cy="-119" rx="19" ry="28" fill="${p.skin}" stroke="${p.shade}" stroke-width="3"/><ellipse cx="112" cy="-119" rx="19" ry="28" fill="${p.skin}" stroke="${p.shade}" stroke-width="3"/><path d="${face}" fill="url(#${id}-skin)" stroke="${p.shade}" stroke-width="3"/>${wife?`<path d="M-116 -177 Q-150 -280 -49 -300 Q43 -320 111 -255 Q130 -217 113 -168 Q95 -220 40 -237 Q-28 -182 -116 -177Z" fill="${p.hair}"/><path d="M-99 -235 Q-70 -285 -6 -287" fill="none" stroke="#68515a" stroke-width="8" stroke-linecap="round"/><circle cx="-115" cy="-92" r="6" fill="#e3bd70"/><circle cx="115" cy="-92" r="6" fill="#e3bd70"/>`:mech?`<path d="M-122 -172 Q-136 -275 -33 -295 Q78 -309 119 -242 L119 -173 L91 -213 L-80 -215Z" fill="${p.hair}"/><path d="M-57 -63 Q-27 -79 0 -65 Q27 -79 57 -63 Q25 -46 0 -54 Q-26 -46 -57 -63Z" fill="${p.hair}"/>`:`<path d="M-119 -180 Q-141 -264 -72 -294 Q13 -317 83 -283 Q133 -250 118 -180 L89 -220 Q26 -197 -30 -241 Q-72 -206 -119 -180Z" fill="${p.hair}"/><path d="M-92 -258 Q-47 -294 12 -285" fill="none" stroke="#655651" stroke-width="6" stroke-linecap="round"/>`}${clin?'<path d="M-112 -221 Q-100 -305 0 -305 Q107 -305 115 -221Z" fill="#bce1df" stroke="#559da3" stroke-width="3"/><path d="M-13 -272 H13 M0 -285 V-259" stroke="#377f87" stroke-width="7"/>':''}<path d="M-70 ${worried?-153:-161} Q-44 ${worried?-176:-168} -23 -155 M23 -155 Q44 ${worried?-176:-168} 70 ${worried?-153:-161}" fill="none" stroke="${p.hair}" stroke-width="8" stroke-linecap="round"/>${view==='side'?'':ey(-47)}${ey(47)}${p.head==='father'?'<rect x="-78" y="-150" width="62" height="55" rx="12" fill="none" stroke="#45414a" stroke-width="5"/><rect x="16" y="-150" width="62" height="55" rx="12" fill="none" stroke="#45414a" stroke-width="5"/><path d="M-16 -128 H16" stroke="#45414a" stroke-width="5"/>':''}<path d="M-3 -115 Q-12 -91 3 -91" fill="none" stroke="${p.shade}" stroke-width="4" stroke-linecap="round"/>${mouth}${wife?'<ellipse cx="-76" cy="-86" rx="17" ry="9" fill="#c87874" opacity=".35"/><ellipse cx="76" cy="-86" rx="17" ry="9" fill="#c87874" opacity=".35"/>':''}</g>`;
}
const line=(pts,color,width)=>`<path d="M${pts.map(fmt).join(' L')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
function limb(ik,color,edge,w){return line([ik.root,ik.joint,ik.end],edge,w+5)+line([ik.root,ik.joint,ik.end],color,w);}
function hand(pt,angle,p,gesture='relaxed'){let fingers=gesture==='point'?'<path d="M-7 4 L-6 35 Q0 41 6 35 L7 12 Q19 18 19 3Z"/>':gesture==='open'?'<path d="M-18 0 Q-26 12 -20 24 L-14 39 Q-10 44 -5 39 L-4 25 L0 42 Q6 46 10 40 L10 24 L17 36 Q24 39 26 32 L20 10 Q14 -5 0 -7Z"/>':'<path d="M-17 -6 Q-26 8 -19 26 Q-12 41 5 39 Q24 35 23 17 Q22 1 10 -6Z"/>';return `<g transform="translate(${fmt(pt)}) rotate(${angle})" fill="${p.skin}" stroke="${p.shade}" stroke-width="2.5" stroke-linejoin="round">${fingers}<path d="M-13 12 Q-3 17 5 13" fill="none" stroke-width="2"/></g>`;}
function shoe(pt,p,side,sock=false){if(sock)return `<g transform="translate(${fmt(pt)}) scale(${side} 1)"><path d="M-22 -17 Q-4 -20 17 -10 Q32 -3 33 11 Q31 23 17 24 H-21 Q-30 20 -28 5Z" fill="#ded7c8" stroke="#a39c93" stroke-width="2"/></g>`;return `<g transform="translate(${fmt(pt)}) scale(${side} 1)"><path d="M-24 -17 Q-3 -22 20 -11 L36 5 Q46 14 36 24 L-28 24 Q-39 20 -33 4Z" fill="${p.shoe}" stroke="#686c70" stroke-width="3"/><path d="M-32 20 H36" stroke="#49515a" stroke-width="5" stroke-linecap="round"/><path d="M6 -4 H21 M10 4 H25" stroke="#a1a7ac" stroke-width="3" stroke-linecap="round"/></g>`;}
function trouserLeg(l,p){const d=`M${fmt(l.root)} L${fmt(l.joint)} L${fmt(l.end)}`;return `<path d="${d}" fill="none" stroke="#292d36" stroke-width="61" stroke-linecap="butt" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${p.pants}" stroke-width="56" stroke-linecap="butt" stroke-linejoin="round"/>`;}

export function actorState(input){
 const p=CAST[input.cast];if(!p)throw Error('Unknown cast'); const s={view:'front',facing:1,month:0,hip:[0,-217],lean:0,headTilt:0,expression:'neutral',blink:0,look:[0,0],hands:[[-105,-235],[105,-235]],feet:[[-46,-24],[46,-24]],gestures:['relaxed','relaxed'],outfit:'home',...input};
 if(!expressions.has(s.expression)||!['front','threequarter','side'].includes(s.view)||![-1,1].includes(s.facing)||!Number.isFinite(s.month)||s.month<0||s.month>9)throw Error('Invalid pose');
 const belly=s.month===0?0:smooth(s.month/9),front=s.view==='front',side=s.view==='side',half=front?77:side?33:58,hipHalf=front?47:side?19:36;
 const torso=v=>add(s.hip,rotate(v,s.lean));
 const shoulders=[torso([-half,-188]),torso([half,-188])],hips=[add(s.hip,[-hipHalf,0]),add(s.hip,[hipHalf,0])];
 const neck=torso([side?8:0,-237]);
 const arms=shoulders.map((sh,i)=>solveIK(sh,s.hands[i],96,96,s.armBend?.[i]??(i===0?1:-1)));
 const legs=hips.map((h,i)=>solveIK(h,s.feet[i],102,105,front?(i===0?1:-1):-1));
 return {...s,p,belly,half,hipHalf,shoulders,hips,neck,arms,legs};
}
export const handWorld=(a,i)=>[a.x+a.facing*a.arms[i].end[0]*a.scale,a.y+a.arms[i].end[1]*a.scale];
export const localPoint=(a,p)=>[(p[0]-a.x)/(a.scale*a.facing),(p[1]-a.y)/a.scale];
export function renderActor(a,id='actor'){
 if(!/^[a-z][\w-]*$/i.test(id))throw Error('Bad prefix');const p={...a.p};if(a.cast==='adam'&&PALETTES[a.outfit]){[p.shirt,p.shirtLight,p.pants]=PALETTES[a.outfit];}
 const half=a.half,side=a.view==='side',b=a.belly,forward=a.view==='front'?0:side?1:.7,frontWidth=half+15+53*b*(1-forward*.5),bulge=74*b*forward,backWidth=half+15+15*b*(1-forward),front=frontWidth+bulge;
 const torsoPath=`M${-half} -205 Q${-half-22} -180 ${-half-15} -133 Q${-backWidth} -78 ${-backWidth} -25 Q${-backWidth+6} 16 0 17 Q${front-6} 17 ${front} -36 Q${front+4} -103 ${half+11} -158 Q${half+14} -192 ${half} -205 Q0 -222 ${-half} -205Z`;
 const torso=`<g transform="translate(${fmt(a.hip)}) rotate(${a.lean})"><defs><linearGradient id="${id}-shirt" x1="0" x2="1" y1="0" y2=".8"><stop stop-color="${p.shirtLight}"/><stop offset=".65" stop-color="${p.shirt}"/><stop offset="1" stop-color="${p.shirt}"/></linearGradient></defs><path d="M-29 -241 Q0 -253 29 -241 L31 -193 Q0 -174 -31 -193Z" fill="${p.skin}" stroke="${p.shade}" stroke-width="3"/><path d="${torsoPath}" fill="url(#${id}-shirt)" stroke="#37414b" stroke-width="4" stroke-linejoin="round"/><path d="M-34 -205 Q0 -177 34 -205" fill="none" stroke="#e9e2d2" stroke-width="5" opacity=".65"/><path d="M${-backWidth+13} -8 Q0 ${12+b*3} ${front-12} -10" stroke="#26384a" stroke-width="4" opacity=".32" fill="none"/>${b>.05?`<path d="M${-backWidth*.55} -111 Q${front*.4} -151 ${front-11} -69" fill="none" stroke="#fff" stroke-width="5" opacity=".16"/><path d="M${front-19} -47 Q${front-28} -18 ${front-48} -12" fill="none" stroke="#263746" stroke-width="3" opacity=".24"/>`:''}${a.cast==='adam'?'<path d="M-47 -165 L-34 -187 L-21 -165 M-42 -173 H-26" stroke="#d2ae64" stroke-width="4" fill="none" stroke-linejoin="round"/>':''}${a.cast==='clinician'?'<path d="M28 -176 H57 V-149 H28Z" fill="#eef5ee"/><path d="M36 -163 H49 M42 -169 V-157" stroke="#4a929a" stroke-width="3"/>':''}</g>`;
 const h=a.cast==='adam'?adamHead(a.view,a.expression,a.blink,a.look,id+'-head'):newHead(p,a.expression,a.blink,a.look,a.view,id+'-head');
 const head=`<g data-part="head" transform="translate(${fmt(a.neck)}) rotate(${a.lean+a.headTilt}) scale(${a.cast==='adam'?1:0.96})">${h}</g>`;
 const leg=a.legs.map((l,i)=>`<g data-part="leg-${i}">${trouserLeg(l,p)}${shoe(l.end,p,a.view==='front'?(i===0?-1:1):1,a.footwear==='sock')}</g>`).join('');
 const arm=(i)=>{const l=a.arms[i];const v=sub(l.end,l.joint);const ang=Math.atan2(v[1],v[0])*180/Math.PI-90;return `<g data-part="arm-${i}">${limb(l,p.shirt,'#39434b',47)}${line([add(l.joint,mul(v,.73)),l.end],p.skin,29)}${hand(l.end,ang,p,a.gestures[i])}</g>`;};
 // Far arm behind torso for profile; foreground hands can overlap costume. No detached parts.
 const shadow=a.hideLocalShadow?'':`<ellipse cx="${(a.feet[0][0]+a.feet[1][0])/2}" cy="4" rx="104" ry="13" fill="#34424b" opacity=".15"/>`;
 return `<g data-cast="${a.cast}" transform="translate(${a.x} ${a.y}) scale(${a.scale*a.facing} ${a.scale})">${shadow}${leg}${a.view!=='front'?arm(0):''}<g data-part="torso">${torso}</g>${head}${a.view==='front'?arm(0):''}${arm(1)}</g>`;
}
export function babyMarkup(center,angle=0){return `<g transform="translate(${fmt(center)}) rotate(${angle})"><path d="M-87 -29 Q-72 -85 -15 -78 Q43 -63 90 -25 Q102 8 77 46 Q16 74 -58 43 Q-96 26 -87 -29Z" fill="#e9dfc8" stroke="#a98f76" stroke-width="4"/><path d="M-69 -25 L61 37 M-55 39 L53 -40" stroke="#c7b79d" stroke-width="6" opacity=".8"/><ellipse cx="-56" cy="-33" rx="38" ry="39" fill="#f4c2a1" stroke="#bc8b75" stroke-width="3"/><path d="M-75 -37 Q-68 -31 -61 -37 M-52 -37 Q-45 -31 -38 -37 M-63 -15 Q-56 -9 -49 -15" fill="none" stroke="#925d52" stroke-width="3" stroke-linecap="round"/><path d="M-91 -45 Q-79 -83 -47 -72 Q-24 -67 -18 -44" fill="none" stroke="#dfd3bd" stroke-width="9"/></g>`;}
export function propMarkup(type,pt,angle=0){const items={test:'<rect x="-11" y="-58" width="22" height="66" rx="6" fill="#f6f1e8" stroke="#6c7f88" stroke-width="2"/><rect x="-7" y="-36" width="14" height="16" rx="3" fill="#cddfda"/><path d="M-4 -32 H4 M-4 -26 H4" stroke="#bd5967" stroke-width="2"/><rect x="-11" y="-8" width="22" height="16" rx="3" fill="#97c5ba"/>',cup:'<path d="M-23 -39 H20 L15 5 Q0 13 -17 5Z" fill="#e8d7bf" stroke="#927d69" stroke-width="3"/><path d="M20 -31 Q45 -31 37 -12 Q31 -6 19 -9" fill="none" stroke="#927d69" stroke-width="5"/><ellipse cy="-39" rx="22" ry="7" fill="#72523c"/>',phone:'<rect x="-23" y="-57" width="46" height="72" rx="8" fill="#33444b" stroke="#9faaa9" stroke-width="3"/><rect x="-18" y="-50" width="36" height="54" rx="4" fill="#b9d9d3"/><path d="M-11 -37 H10 M-11 -24 H10 M-11 -11 H3" stroke="#64988f" stroke-width="4"/>',mango:'<path d="M-16 -38 Q18 -58 38 -26 Q43 13 0 23 Q-39 20 -32 -10Z" fill="#9daf59" stroke="#657e44" stroke-width="3"/><path d="M0 -38 Q6 -53 20 -56" stroke="#507044" stroke-width="4" fill="none"/>',fabric:'<path d="M-68 -12 Q0 -26 68 -12 L60 64 L18 64 L0 22 L-18 64 L-60 64Z" fill="#8092a5" stroke="#45586b" stroke-width="3"/>'};return `<g data-prop="${esc(type)}" transform="translate(${fmt(pt)}) rotate(${angle})">${items[type]||''}</g>`;}
