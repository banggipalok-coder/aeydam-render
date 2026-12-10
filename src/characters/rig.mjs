// EP05 P02: frame-pure, editable 2D articulated rig (not a 3D simulation).
import {adamHeads} from './adam-heads.mjs';
import {handMarkup,gripMarkup,frontGripMarkup,cradleSupportMarkup,bareProp,GRIP_PROPS} from './hands.mjs';
export {handMarkup} from './hands.mjs';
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
 // The source turnarounds have a neutral smile by default. Keep their hair,
 // ears, eyes and silhouette, but animate the existing mouth pivot in every view.
 if(view==='side'||view==='threequarter'){
  const worried=['worried','sad','serious','embarrassed','confused'].includes(expression),
   open=['surprised','speaking','laugh','excited'].includes(expression);
  head=head.replace(/<g id="mouth" data-pivot="([\d.]+) ([\d.]+)">[\s\S]*?<\/g>/,(_m,x,y)=>{
   const w=view==='side'?9:19,body=worried?`<path d="M${-w} 3 Q0 -8 ${w} 3" fill="none" stroke="#74392e" stroke-width="3.8" stroke-linecap="round"/>`:open?`<ellipse rx="${w*.68}" ry="${expression==='surprised'?10:7}" fill="#713d34"/><path d="M${-w*.38} -4 H${w*.38}" stroke="#fff3e4" stroke-width="2.5" stroke-linecap="round"/>`:`<path d="M${-w} -2 Q0 ${expression==='happy'?9:3} ${w} -2" fill="none" stroke="#74392e" stroke-width="3.6" stroke-linecap="round"/>`;
   return `<g id="mouth" data-pivot="${x} ${y}" transform="translate(${x} ${y})">${body}</g>`;
  });
 }

 // Apply blinking to complete eye groups, avoiding pupil/eyelid drift.
 if(blink>.02){const sy=1-clamp(blink,0,.95);head=head.replace(/<g id="(eye-[^"]+)" data-pivot="([\d.]+) ([\d.]+)"([^>]*)>/g,(_,n,x,y,tail)=>`<g id="${n}" data-pivot="${x} ${y}"${withTransform(tail,`translate(0 ${Number(y)*(1-sy)}) scale(1 ${sy})`)}>`);}
 if(look){head=head.replace(/<g id="(iris-[^"]+)"([^>]*)>/g,(_,n,tail)=>`<g id="${n}"${withTransform(tail,`translate(${clamp(look[0],-3,3)} ${clamp(look[1],-2,2)})`)}>`);}
 return prefix(`${h.defs}<g transform="translate(${-h.pivot[0]} ${-h.pivot[1]})">${head}</g>`,id);
}
// Wife profile / three-quarter: authored silhouettes facing +x (facing flip is
// applied by renderActor), in the same head space as the front head
// (top ~-292, chin ~-17). NOT a narrowed front head.
// V12: same chibi cranial volume in all three views. Nose and mouth stay
// inside a rounded cheek/jaw contour rather than a long stepped silhouette.
function wifeProfile(p,expression,blink,look,id){
 const shocked=expression==='surprised',happy=['happy','laugh','excited'].includes(expression),worried=['worried','sad','serious','confused'].includes(expression);
 const eh=(shocked?23:happy?16:19)*(1-clamp(blink,0,.96)),lx=clamp(look?.[0]||0,-3,4),ly=clamp(look?.[1]||0,-3,3);
 const mouth=shocked?'<ellipse cx="77" cy="-73" rx="9" ry="12" fill="#743e39"/>':happy?'<path d="M55 -75 Q70 -64 84 -76 Q78 -55 66 -59 Q59 -63 55 -75Z" fill="#743e39"/><path d="M59 -74 Q71 -68 80 -74 L77 -67 Q68 -64 63 -68Z" fill="#fff4e7"/>':worried?'<path d="M58 -65 Q70 -78 82 -68" fill="none" stroke="#874a42" stroke-width="4" stroke-linecap="round"/>':'<path d="M59 -73 Q71 -66 82 -73" fill="none" stroke="#874a42" stroke-width="3.5" stroke-linecap="round"/>';
 return `<defs><radialGradient id="${id}-skin" cx=".54" cy=".36" r=".76"><stop stop-color="${p.skin}"/><stop offset=".46" stop-color="${p.skin}"/><stop offset="1" stop-color="${p.shade}"/></radialGradient></defs>`
 +`<path d="M-115 -173 C-139 -245 -107 -300 -28 -305 C52 -313 101 -274 104 -219 L96 -122 Q84 -22 42 3 Q-5 23 -82 11 Q-129 4 -124 -53Z" fill="${p.hair}"/><path d="M-102 -205 Q-118 -272 -48 -287" fill="none" stroke="#68515a" stroke-width="8" stroke-linecap="round"/>`
 +`<path d="M-23 -44 L28 -35 L29 18 Q4 29 -23 18Z" fill="${p.skin}"/>`
 +`<path d="M-87 -208 C-86 -261 -42 -283 16 -279 C65 -278 92 -247 95 -202 Q100 -179 92 -157 Q90 -145 100 -133 Q111 -122 103 -115 Q96 -110 88 -109 Q92 -94 89 -78 Q86 -48 64 -29 Q43 -12 12 -15 Q-54 -19 -76 -76 Q-88 -108 -87 -208Z" fill="url(#${id}-skin)" stroke="${p.shade}" stroke-width="2.8" stroke-linejoin="round"/>`
 +`<path d="M-110 -182 Q-131 -278 -51 -299 Q40 -317 87 -263 Q102 -245 99 -212 Q80 -243 51 -251 Q3 -216 -58 -198 Q-48 -174 -63 -146 Q-65 -95 -55 -43 Q-50 -10 -64 4 Q-91 10 -105 -28 Q-118 -89 -110 -182Z" fill="${p.hair}"/><path d="M-91 -237 Q-61 -285 6 -286" fill="none" stroke="#68515a" stroke-width="8" stroke-linecap="round"/>`
 +`<ellipse cx="-56" cy="-120" rx="18" ry="25" fill="${p.skin}" stroke="${p.shade}" stroke-width="3"/><path d="M-61 -131 Q-48 -124 -57 -108" stroke="${p.shade}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="-55" cy="-91" r="5.7" fill="#e3bd70"/>`
 +`<path d="M28 ${worried?-172:-179} Q48 ${worried?-189:-190} 72 -173" fill="none" stroke="${p.hair}" stroke-width="7" stroke-linecap="round"/>`
 +`<ellipse cx="53" cy="-145" rx="20" ry="${eh}" fill="#fff9f1" stroke="#835848" stroke-width="2.4"/><ellipse cx="${56+lx}" cy="${-145+ly}" rx="9.5" ry="${Math.max(1,eh*.79)}" fill="#483326"/><circle cx="${53+lx}" cy="${-145+ly-eh*.36}" r="${Math.min(3.2,eh*.3)}" fill="#fff"/><path d="M34 -149 Q52 ${-146-eh} 72 -149" stroke="#4a3438" stroke-width="2.7" fill="none" stroke-linecap="round"/><path d="M93 -117 Q97 -120 100 -116" fill="none" stroke="${p.shade}" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="30" cy="-94" rx="20" ry="11" fill="#cf8b86" opacity=".30"/>${mouth}`;
}
function wifeThreeQuarter(p,expression,blink,look,id){
 const shocked=expression==='surprised',happy=['happy','laugh','excited'].includes(expression),worried=['worried','sad','serious','confused'].includes(expression),eh=(shocked?25:happy?16:20)*(1-clamp(blink,0,.96)),lx=clamp(look?.[0]||0,-3,3),ly=clamp(look?.[1]||0,-3,3);
 const ey=(x,rx)=>`<ellipse cx="${x}" cy="-132" rx="${rx}" ry="${eh}" fill="#fff9f1" stroke="#835848" stroke-width="2.2"/><ellipse cx="${x+3+lx}" cy="${-132+ly}" rx="${rx*.52}" ry="${Math.max(1,eh*.8)}" fill="#483326"/><circle cx="${x+lx}" cy="${-132+ly-eh*.35}" r="${Math.min(3.3,eh*.28)}" fill="#fff"/>`;
 const mouth=shocked?'<ellipse cx="32" cy="-65" rx="13" ry="17" fill="#653a39"/>':happy?'<path d="M4 -71 Q32 -58 52 -70 Q45 -41 29 -43 Q12 -44 4 -71Z" fill="#653a39"/><path d="M9 -68 Q31 -60 48 -67 L43 -58 Q29 -51 15 -58Z" fill="#fff6e8"/>':worried?'<path d="M11 -57 Q30 -73 49 -59" fill="none" stroke="#74453b" stroke-width="4.5" stroke-linecap="round"/>':'<path d="M11 -65 Q30 -54 49 -65" fill="none" stroke="#74453b" stroke-width="4" stroke-linecap="round"/>';
 return `<defs><radialGradient id="${id}-skin" cx=".61" cy=".35" r=".84"><stop stop-color="${p.skin}"/><stop offset=".48" stop-color="${p.skin}"/><stop offset="1" stop-color="${p.shade}"/></radialGradient></defs>`
 +`<path d="M-122 -189 Q-138 -289 -34 -303 Q73 -317 112 -239 Q129 -183 112 -90 L103 -33 Q91 14 45 8 L-68 11 Q-126 3 -124 -62Z" fill="${p.hair}"/>`
 +`<ellipse cx="-94" cy="-117" rx="17" ry="25" fill="${p.skin}" stroke="${p.shade}" stroke-width="3"/><circle cx="-93" cy="-88" r="5.7" fill="#e3bd70"/>`
 +`<path d="M-91 -199 C-86 -257 -42 -281 16 -280 C74 -280 103 -248 105 -198 Q109 -169 103 -145 Q107 -134 109 -126 Q110 -115 103 -110 Q102 -68 78 -40 Q49 -12 16 -15 Q-57 -17 -81 -80 Q-94 -121 -91 -199Z" fill="url(#${id}-skin)" stroke="${p.shade}" stroke-width="2.8"/>`
 +`<path d="M-104 -181 Q-132 -274 -47 -299 Q49 -321 99 -255 Q116 -225 105 -190 Q90 -232 43 -251 Q-25 -219 -104 -181Z" fill="${p.hair}"/><path d="M-85 -242 Q-48 -287 20 -286" stroke="#68515a" stroke-width="8" fill="none" stroke-linecap="round"/>`
 +`<path d="M-63 ${worried?-160:-165} Q-38 ${worried?-181:-175} -13 -160 M39 -161 Q59 ${worried?-178:-174} 80 -161" fill="none" stroke="${p.hair}" stroke-width="7" stroke-linecap="round"/>`
 +ey(-37,24)+ey(60,15)+`<path d="M39 -119 Q44 -109 62 -105 Q51 -96 39 -101" stroke="${p.shade}" stroke-width="3.2" stroke-linecap="round" fill="none"/><ellipse cx="-61" cy="-89" rx="18" ry="10" fill="#cf8b86" opacity=".30"/><ellipse cx="79" cy="-89" rx="12" ry="8" fill="#cf8b86" opacity=".25"/>${mouth}`;
}
function newHead(p,expression,blink,look,view,id){
 if(view==='back')return `<g><ellipse cx="-111" cy="-120" rx="17" ry="25" fill="${p.skin}"/><ellipse cx="111" cy="-120" rx="17" ry="25" fill="${p.skin}"/><path d="M-111 -180 Q-145 -290 0 -303 Q145 -290 111 -180 L96 -73 Q70 -23 0 -26 Q-70 -23 -96 -73Z" fill="${p.hair}"/><path d="M-77 -252 Q-12 -296 69 -254" fill="none" stroke="#ffffff" stroke-opacity=".10" stroke-width="8"/></g>`;
 if(p.head!=='wife'&&view==='side')return `<g><path d="M-92 -205 Q-92 -276 9 -277 Q83 -263 81 -187 L81 -146 Q110 -127 104 -113 L84 -106 Q86 -47 22 -19 Q-51 -21 -75 -83Z" fill="${p.skin}" stroke="${p.shade}" stroke-width="3"/><path d="M-93 -178 Q-121 -274 -32 -296 Q71 -312 86 -235 L81 -171 L55 -219 Q-13 -172 -59 -177 L-78 -103Z" fill="${p.hair}"/><ellipse cx="-51" cy="-116" rx="17" ry="25" fill="${p.skin}" stroke="${p.shade}" stroke-width="3"/><ellipse cx="64" cy="-140" rx="15" ry="${15*(1-clamp(blink,0,.94))}" fill="#fff9f1" stroke="${p.shade}" stroke-width="2"/><ellipse cx="69" cy="-140" rx="8" ry="${12*(1-clamp(blink,0,.94))}" fill="#483326"/>${p.head==='father'?'<path d="M49 -155H79V-126H49Z M49 -140H-44" fill="none" stroke="#45414a" stroke-width="4"/>':''}${p.head==='mechanic'?`<path d="M60 -90 Q74 -102 88 -89 L87 -82 Q70 -87 60 -82Z" fill="${p.hair}"/>`:''}<path d="M63 -70 Q75 -62 85 -72" fill="none" stroke="#87534b" stroke-width="4" stroke-linecap="round"/></g>`;
 if(p.head==='wife'&&view==='side')return wifeProfile(p,expression,blink,look,id);
 if(p.head==='wife'&&view==='threequarter')return wifeThreeQuarter(p,expression,blink,look,id);
 const wife=p.head==='wife',clin=p.head==='clinician',mech=p.head==='mechanic';const surprised=expression==='surprised',happy=['happy','laugh','excited'].includes(expression),worried=['worried','sad','serious'].includes(expression);
 const eyeH=(surprised?24:happy?15:20)*(1-clamp(blink,0,.94));const face=wife?'M-113 -205 Q-108 -269 -5 -280 Q100 -272 111 -194 L104 -103 Q83 -30 0 -17 Q-83 -30 -104 -103Z':mech?'M-116 -207 Q-100 -269 0 -270 Q110 -267 116 -204 L108 -90 Q85 -24 0 -17 Q-88 -25 -108 -90Z':'M-112 -204 Q-104 -273 0 -273 Q107 -271 113 -203 L107 -108 Q94 -33 0 -17 Q-94 -33 -107 -108Z';
 const mouth=surprised?'<ellipse cx="0" cy="-65" rx="16" ry="21" fill="#663c3a"/>':happy?'<path d="M-24 -70 Q0 -49 24 -70 Q14 -37 0 -39 Q-16 -40 -24 -70Z" fill="#653a39"/><path d="M-20 -68 Q0 -61 20 -68 L15 -58 Q0 -52 -15 -58Z" fill="#fff6e8"/>':worried?'<path d="M-18 -61 Q0 -77 18 -61" fill="none" stroke="#74453b" stroke-width="5" stroke-linecap="round"/>':'<path d="M-18 -66 Q0 -55 18 -66" fill="none" stroke="#74453b" stroke-width="4" stroke-linecap="round"/>';
 const ey=(x)=>`<ellipse cx="${x}" cy="-122" rx="21" ry="${eyeH}" fill="#fff9f1" stroke="#835848" stroke-width="2"/><ellipse cx="${x+clamp(look?.[0]||0,-4,4)}" cy="${-122+clamp(look?.[1]||0,-3,3)}" rx="12" ry="${eyeH*.85}" fill="#483326"/><ellipse cx="${x-3}" cy="${-127}" rx="4" ry="${Math.max(1,eyeH*.22)}" fill="#fff"/>`;
 // Supporting heads have authored front and oblique silhouette; not a real 3D turn.
 return `<g transform="${view==='front'?'':view==='side'?'translate(26 0) scale(.68 1)':'scale(.88 1)'}"><defs><linearGradient id="${id}-skin" x2=".7" y2="1"><stop stop-color="${p.skin}"/><stop offset="1" stop-color="${p.shade}"/></linearGradient></defs>${wife?`<path d="M-124 -196 Q-140 -292 -10 -305 Q122 -310 139 -186 L132 -37 Q112 16 65 5 L-73 9 Q-130 -1 -133 -54Z" fill="${p.hair}"/>`:''}<ellipse cx="-112" cy="-119" rx="19" ry="28" fill="${p.skin}" stroke="${p.shade}" stroke-width="3"/><ellipse cx="112" cy="-119" rx="19" ry="28" fill="${p.skin}" stroke="${p.shade}" stroke-width="3"/><path d="${face}" fill="url(#${id}-skin)" stroke="${p.shade}" stroke-width="3"/>${wife?`<path d="M-116 -177 Q-150 -280 -49 -300 Q43 -320 111 -255 Q130 -217 113 -168 Q95 -220 40 -237 Q-28 -182 -116 -177Z" fill="${p.hair}"/><path d="M-99 -235 Q-70 -285 -6 -287" fill="none" stroke="#68515a" stroke-width="8" stroke-linecap="round"/><circle cx="-115" cy="-92" r="6" fill="#e3bd70"/><circle cx="115" cy="-92" r="6" fill="#e3bd70"/>`:mech?`<path d="M-122 -172 Q-136 -275 -33 -295 Q78 -309 119 -242 L119 -173 L91 -213 L-80 -215Z" fill="${p.hair}"/><path d="M-57 -63 Q-27 -79 0 -65 Q27 -79 57 -63 Q25 -46 0 -54 Q-26 -46 -57 -63Z" fill="${p.hair}"/>`:`<path d="M-119 -180 Q-141 -264 -72 -294 Q13 -317 83 -283 Q133 -250 118 -180 L89 -220 Q26 -197 -30 -241 Q-72 -206 -119 -180Z" fill="${p.hair}"/><path d="M-92 -258 Q-47 -294 12 -285" fill="none" stroke="#655651" stroke-width="6" stroke-linecap="round"/>`}${clin?'<path d="M-112 -221 Q-100 -305 0 -305 Q107 -305 115 -221Z" fill="#bce1df" stroke="#559da3" stroke-width="3"/><path d="M-13 -272 H13 M0 -285 V-259" stroke="#377f87" stroke-width="7"/>':''}<path d="M-70 ${worried?-153:-161} Q-44 ${worried?-176:-168} -23 -155 M23 -155 Q44 ${worried?-176:-168} 70 ${worried?-153:-161}" fill="none" stroke="${p.hair}" stroke-width="8" stroke-linecap="round"/>${view==='side'?'':ey(-47)}${ey(47)}${p.head==='father'?'<rect x="-78" y="-150" width="62" height="55" rx="12" fill="none" stroke="#45414a" stroke-width="5"/><rect x="16" y="-150" width="62" height="55" rx="12" fill="none" stroke="#45414a" stroke-width="5"/><path d="M-16 -128 H16" stroke="#45414a" stroke-width="5"/>':''}<path d="M-3 -115 Q-12 -91 3 -91" fill="none" stroke="${p.shade}" stroke-width="4" stroke-linecap="round"/>${mouth}${wife?'<ellipse cx="-76" cy="-86" rx="17" ry="9" fill="#c87874" opacity=".35"/><ellipse cx="76" cy="-86" rx="17" ry="9" fill="#c87874" opacity=".35"/>':''}</g>`;
}
const line=(pts,color,width)=>{let d=`M${fmt(pts[0])}`;if(pts.length===3){const [a,b,c]=pts,u=add(b,mul(sub(a,b),.16)),v=add(b,mul(sub(c,b),.16));d+=` L${fmt(u)} Q${fmt(b)} ${fmt(v)} L${fmt(c)}`;}else d+=pts.slice(1).map(p=>` L${fmt(p)}`).join('');return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;};
function limb(ik,color,edge,w){return line([ik.root,ik.joint,ik.end],edge,w+5)+line([ik.root,ik.joint,ik.end],color,w);}
function frontShoe(pt,p,dir,sock=false){
 // Front view: toe points AT the camera (foreshortened), not a long profile
 // shoe splayed sideways (duck/reversed feet in most front shots).
 const rot=dir*7;
 if(sock)return `<g transform="translate(${fmt(pt)}) rotate(${rot})"><path d="M-24 -20 Q0 -27 24 -20 Q31 2 27 18 Q24 27 12 27 H-14 Q-26 26 -28 14 Q-30 -4 -24 -20Z" fill="#ded7c8" stroke="#a39c93" stroke-width="2"/><path d="M-26 16 Q0 23 26 16" fill="none" stroke="#a39c93" stroke-width="2.5"/></g>`;
 return `<g transform="translate(${fmt(pt)}) rotate(${rot})"><path d="M-25 -22 Q0 -29 25 -22 Q33 -2 30 15 Q28 27 15 27 H-16 Q-29 26 -31 13 Q-33 -5 -25 -22Z" fill="${p.shoe}" stroke="#686c70" stroke-width="3"/><path d="M-30 17 Q0 25 29 17" fill="none" stroke="#49515a" stroke-width="5" stroke-linecap="round"/><path d="M-14 -12 H14 M-16 -3 H16" stroke="#a1a7ac" stroke-width="3" stroke-linecap="round"/><path d="M-25 -22 Q0 -13 25 -22" fill="none" stroke="#a1a7ac" stroke-width="2.5"/></g>`;}
function shoe(pt,p,side,sock=false){if(sock)return `<g transform="translate(${fmt(pt)}) scale(${side} 1)"><path d="M-22 -17 Q-4 -20 17 -10 Q32 -3 33 11 Q31 23 17 24 H-21 Q-30 20 -28 5Z" fill="#ded7c8" stroke="#a39c93" stroke-width="2"/></g>`;return `<g transform="translate(${fmt(pt)}) scale(${side} 1)"><path d="M-24 -17 Q-3 -22 20 -11 L36 5 Q46 14 36 24 L-28 24 Q-39 20 -33 4Z" fill="${p.shoe}" stroke="#686c70" stroke-width="3"/><path d="M-32 20 H36" stroke="#49515a" stroke-width="5" stroke-linecap="round"/><path d="M6 -4 H21 M10 4 H25" stroke="#a1a7ac" stroke-width="3" stroke-linecap="round"/></g>`;}
function trouserLeg(l,p){const d=`M${fmt(l.root)} L${fmt(l.joint)} L${fmt(l.end)}`;return `<path d="${d}" fill="none" stroke="#292d36" stroke-width="49" stroke-linecap="butt" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${p.pants}" stroke-width="44" stroke-linecap="butt" stroke-linejoin="round"/>`;}

export function actorState(input){
 const p=CAST[input.cast];if(!p)throw Error('Unknown cast'); const s={view:'front',facing:1,month:0,hip:[0,-217],lean:0,headTilt:0,expression:'neutral',blink:0,look:[0,0],hands:[[-105,-235],[105,-235]],feet:[[-46,-24],[46,-24]],gestures:['relaxed','relaxed'],outfit:'home',...input};
 if(!expressions.has(s.expression)||!['front','threequarter','side','back'].includes(s.view)||![-1,1].includes(s.facing)||!Number.isFinite(s.month)||s.month<0||s.month>9)throw Error('Invalid pose');
 const belly=s.month===0?0:smooth(s.month/9),front=s.view==='front'||s.view==='back',side=s.view==='side',half=front?70:side?32:54,hipHalf=front?42:side?18:34;
 const torso=v=>add(s.hip,rotate(v,s.lean));
 const shoulders=[torso([-half,-188]),torso([half,-188])],hips=[add(s.hip,[-hipHalf,0]),add(s.hip,[hipHalf,0])];
 const neck=torso([side?8:0,-237]);
 const arms=shoulders.map((sh,i)=>solveIK(sh,s.hands[i],96,96,s.armBend?.[i]??(i===0?1:-1)));
 const legs=hips.map((h,i)=>solveIK(h,s.feet[i],102,105,front?(i===0?1:-1):-1));
 return {...s,p,belly,half,hipHalf,shoulders,hips,neck,arms,legs};
}
export const handWorld=(a,i)=>[a.x+a.facing*a.arms[i].end[0]*a.scale,a.y+a.arms[i].end[1]*a.scale];
export const localPoint=(a,p)=>[(p[0]-a.x)/(a.scale*a.facing),(p[1]-a.y)/a.scale];
const hipWidth=a=>a.hipHalf+13;
export function renderActor(a,id='actor'){
 if(!/^[a-z][\w-]*$/i.test(id))throw Error('Bad prefix');const p={...a.p};if(a.cast==='adam'&&PALETTES[a.outfit]){[p.shirt,p.shirtLight,p.pants]=PALETTES[a.outfit];}
 const half=a.half,side=a.view==='side',b=a.belly;
 // One facing convention for the whole body: front is frontal, threequarter
 // and side face canonical +X; only the outer actor transform mirrors them.
 // Front/back shoulders remain symmetric. A three-quarter belly projects
 // modestly toward +X, with distinct near/far chest and no back-facing logo.
 const frontal=a.view==='front',back=a.view==='back';
 const left=half+13+b*(frontal?35:back?12:side?4:11);
 const right=half+13+b*(frontal?35:back?12:side?85:52);
 const bellyY=-57,shoulderY=-205;
 const torsoPath=`M${-half} ${shoulderY} Q${-half-14} -187 ${-half-10} -148 C${-left} -107 ${-left-3} ${bellyY} ${-left} -30 Q${-left+5} 10 ${-hipWidth(a)} 12 Q0 18 ${hipWidth(a)} 12 Q${right-2} 6 ${right} -34 C${right+5} -71 ${half+17} -134 ${half+12} -157 Q${half+13} -188 ${half} ${shoulderY} Q0 -220 ${-half} ${shoulderY}Z`;
 // A is on Adam's anatomical left chest (viewer-right), as in the original
 // turnaround. Hide it in every non-frontal view rather than let it migrate.
 const logoA=a.cast==='adam'&&frontal?`<g data-logo="A-front" transform="translate(34 -176)"><path d="M-10 9 L0 -9 L10 9 M-5.8 2.5 H5.8" stroke="#d2ae64" stroke-width="3.3" fill="none" stroke-linejoin="round" stroke-linecap="round"/></g>`:'';
 const collar=back?'M-26 -207 Q0 -200 26 -207':side?'M15 -209 Q29 -202 37 -194':frontal?'M-30 -205 Q0 -177 30 -205':'M-15 -207 Q13 -183 38 -201';
 const shoulderSeam=side?'M-24 -198 Q-3 -180 5 -154':back?'M-52 -194 Q0 -178 52 -194':'M'+(-half+4)+' -195 Q'+(-half+18)+' -176 '+(-half+20)+' -161';
 const torso=`<g transform="translate(${fmt(a.hip)}) rotate(${a.lean})"><defs><linearGradient id="${id}-shirt" x1="0" x2="1" y1="0" y2=".8"><stop stop-color="${p.shirtLight}"/><stop offset=".65" stop-color="${p.shirt}"/><stop offset="1" stop-color="${p.shirt}"/></linearGradient></defs><path d="M-25 -241 Q0 -250 25 -241 L27 -193 Q0 -177 -27 -193Z" transform="translate(${side?8:0} 0)" fill="${p.skin}" stroke="${p.shade}" stroke-width="2.5"/><path d="${torsoPath}" fill="url(#${id}-shirt)" stroke="#37414b" stroke-width="3.5" stroke-linejoin="round"/><path d="${collar}" fill="none" stroke="#e9e2d2" stroke-width="4.5" opacity=".7"/><path d="${shoulderSeam}" fill="none" stroke="#37414b" stroke-width="2.2" opacity=".28"/><path d="M${-hipWidth(a)} 4 Q0 14 ${hipWidth(a)} 4" stroke="#26384a" stroke-width="3" opacity=".24" fill="none"/>${b>.05&&!back?`<path d="M${-left*.55} -78 Q${side?right*.42:0} ${-126-b*8} ${right*.66} -78" fill="none" stroke="#fff" stroke-width="3.2" opacity=".07"/>`:''}${logoA}${a.cast==='clinician'&&frontal?'<path d="M28 -176 H57 V-149 H28Z" fill="#eef5ee"/><path d="M36 -163 H49 M42 -169 V-157" stroke="#4a929a" stroke-width="3"/>':''}</g>`;
 const h=a.cast==='adam'?adamHead(a.view,a.expression,a.blink,a.look,id+'-head'):newHead(p,a.expression,a.blink,a.look,a.view,id+'-head');
 const head=`<g data-part="head" transform="translate(${a.neck[0]} ${a.neck[1]+18}) rotate(${a.lean+a.headTilt}) scale(${a.cast==='adam'?0.80:0.77})">${h}</g>`;
 const leg=(i)=>{const l=a.legs[i];
  const seated=a.view!=='side'&&a.hip[1]>-175&&l.end[1]>-62;
  const mid=mul(add(l.root,l.end),.5);
  const joint=seated?[mix(l.root[0],l.end[0],.8),a.hip[1]+26]:frontOrBack(a)?add(l.joint,mul(sub(mid,l.joint),.72)):a.view==='threequarter'?add(l.joint,mul(sub(mid,l.joint),.45)):l.joint;
  const drawn={...l,joint};
  const foot=back?`<g transform="translate(${fmt(l.end)})"><path d="M-25 -19Q0 -27 25 -19L27 19Q0 31 -27 19Z" fill="${p.shoe}" stroke="#686c70" stroke-width="3"/><path d="M-24 18H24" stroke="#49515a" stroke-width="4"/></g>`:frontal?frontShoe(l.end,p,i===0?-1:1,a.footwear==='sock'):a.view==='threequarter'?`<g transform="translate(${fmt(l.end)}) scale(.78 1) translate(${-l.end[0]} ${-l.end[1]})">${shoe(l.end,p,1,a.footwear==='sock')}</g>`:shoe(l.end,p,1,a.footwear==='sock');
  return `<g data-part="leg-${i}">${trouserLeg(drawn,p)}${foot}</g>`;};
 // Both arms are solved once; the same wrist is used by the sleeve, bare
 // hand, object grip, and baby support. Never append another hand later.
 const frontHolding = frontal && !back && !!a.prop && GRIP_PROPS.includes(a.prop.type);
 const parts=a.arms.map((l0,i)=>{
  const mid=mul(add(l0.root,l0.end),.5);
  let joint=add(l0.joint,mul(sub(mid,l0.joint),side?.12:.25));
  // Front-held objects: the forearm projects toward the viewer and appears
  // shorter. Keep elbows below shoulders instead of a sideways chicken-wing.
  if(frontHolding){const sign=i===0?-1:1,dy=l0.end[1]-l0.root[1];
    const blend=smooth((150-dy)/70),projected=[l0.root[0]+sign*12+(l0.end[0]-l0.root[0])*.16,l0.root[1]+Math.max(81,dy*.59)];
    joint=add(joint,mul(sub(projected,joint),blend*.95));
  }
  const v=sub(l0.end,joint),ang=Math.atan2(v[1],v[0])*180/Math.PI-90;
  const cuff=add(joint,mul(v,.64)),skinStart=add(joint,mul(v,.61));
  // The skin is a tapered forearm, not two round-ended rods. The two
  // longitudinal contours are open at the wrist (no bracelet-like seam).
  const length=Math.max(.001,Math.hypot(...v)),n=[-v[1]/length,v[0]/length],
   u=add(skinStart,mul(n,10.1)),w=add(skinStart,mul(n,-10.1)),
   t=add(l0.end,mul(n,8.5)),r=add(l0.end,mul(n,-8.5));
  const fore=`<path d="M${fmt(u)} L${fmt(t)} L${fmt(r)} L${fmt(w)}Z" fill="${p.skin}"/><path d="M${fmt(u)} L${fmt(t)} M${fmt(w)} L${fmt(r)}" stroke="${p.shade}" stroke-width="1.55" fill="none" stroke-linecap="round"/>`;
  const sleeve=`<g data-part="arm-${i}">${fore}${line([l0.root,joint,cuff],'#39434b',40)}${line([l0.root,joint,cuff],p.shirt,35)}<path d="M${fmt(add(joint,mul(v,.14)))} L${fmt(add(joint,mul(v,.52)))}" stroke="${p.shirtLight}" stroke-width="12" opacity=".22" fill="none" stroke-linecap="round"/><path d="M${fmt(add(cuff,mul(n,12)))} L${fmt(add(cuff,mul(n,-12)))}" stroke="#26384a" stroke-width="1.6" opacity=".32" fill="none"/></g>`;
  const holding=a.prop?.hand===i&&GRIP_PROPS.includes(a.prop.type);
  const gesture=a.heldBaby?'support':a.prop?.type==='fabric'?'grip':a.gestures[i];
  const chirality=back?(i===0?-1:1):(i===0?1:-1);
  let angle=ang;
  if(a.heldBaby){const desired=i===0?-72:72;const delta=((desired-angle+540)%360)-180;angle+=delta*.65;}
  // Wrist flex is intentional for planted and sleeping hands; palm not splayed.
  if(a.handAngle?.[i]!=null)angle=a.handAngle[i];
  const frontalGrip=frontal&&holding&&!back;
  const hand=a.heldBaby
   ?cradleSupportMarkup(l0.end,v,p,i===0?-1:1,i===0?'head':'hips',(a.heldBaby.angle||0)*a.facing)
   :(holding
      ?(frontalGrip?frontGripMarkup(l0.end,p,a.prop.type,i===0?-1:1,v):gripMarkup(l0.end,v,p,a.prop.type,i===0?-1:1))
      :handMarkup(l0.end,angle,p,gesture,chirality,.93,{blend:a.handBlend?.[i],width:(frontHolding?1:(side?.83:1)),dorsal:back||gesture==='relaxed'}));
  return {sleeve,hand:`<g data-hand-owner="${i}">${hand}</g>`};
 });
 const shadow=a.hideLocalShadow?'':`<ellipse cx="${(a.feet[0][0]+a.feet[1][0])/2}" cy="4" rx="104" ry="13" fill="#34424b" opacity=".15"/>`;
 const far=!frontal&&!back;
 const fabric=a.prop?.type==='fabric'?fabricMarkup(a):'';
 const baby=a.heldBaby?`<g transform="translate(${fmt(localPoint(a,a.heldBaby.center))}) scale(${a.heldBaby.scale/a.scale*a.facing} ${a.heldBaby.scale/a.scale})">${babyMarkup([0,0],a.heldBaby.angle||0,id+'-bundle')}</g>`:'';
 // Far arm sleeve may be occluded by the torso, but hands reaching into the
 // foreground are drawn once above it. This is a 2D layered rig, not full IK3D.
 const farHandBehind=far&&!a.heldBaby&&!a.prop&&a.gestures[0]==='relaxed';
 const farHandBetween=far&&!farHandBehind&&!a.heldBaby&&!a.prop; 
 return `<g data-cast="${a.cast}" data-view="${a.view}" data-facing="${a.facing}" transform="translate(${a.x} ${a.y}) scale(${a.scale*a.facing} ${a.scale})">${shadow}${leg(0)}${leg(1)}${far&&!a.heldBaby?parts[0].sleeve:''}${farHandBehind?parts[0].hand:''}<g data-part="torso">${torso}</g>${head}${far&&!a.heldBaby?'':parts[0].sleeve}${farHandBetween?parts[0].hand:''}${parts[1].sleeve}${baby}${fabric}${farHandBehind||farHandBetween?'':parts[0].hand}${parts[1].hand}</g>`;
}
const frontOrBack=a=>a.view==='front'||a.view==='back';
function fabricMarkup(a){const [l,r]=a.arms.map(x=>x.end),x=(l[0]+r[0])/2,y=Math.max(l[1],r[1]);return `<path data-prop="fabric" d="M${fmt(l)} Q${x} ${y+15} ${fmt(r)} L${r[0]-7} ${r[1]+68} L${x+12} ${y+68} L${x} ${y+33} L${x-12} ${y+68} L${l[0]+7} ${l[1]+68}Z" fill="#65768a" stroke="#34495c" stroke-width="3"/><path d="M${fmt(l)} Q${x} ${y+14} ${fmt(r)}" fill="none" stroke="#b4c2ce" stroke-width="5"/><path d="M${x} ${y+12} L${x} ${y+33}" fill="none" stroke="#34495c" stroke-width="2.6" stroke-linecap="round"/>`;}

export function babyMarkup(center,angle=0,id='baby'){
 return `<g data-bundle="infant" transform="translate(${fmt(center)}) rotate(${angle})"><defs><linearGradient id="${id}-blanket" x1="0" y1="0" x2=".2" y2="1"><stop stop-color="#f7f2df"/><stop offset=".6" stop-color="#b8dedc"/><stop offset="1" stop-color="#79b5bd"/></linearGradient><radialGradient id="${id}-face" cx=".38" cy=".30" r=".75"><stop stop-color="#ffe1bf"/><stop offset="1" stop-color="#e6ab89"/></radialGradient></defs><path d="M-95 -25 Q-95 -67 -57 -72 Q-18 -76 4 -40 Q61 -29 86 -4 Q104 18 84 37 Q50 63 -6 53 L-64 31 Q-100 20 -95 -25Z" fill="url(#${id}-blanket)" stroke="#719aa2" stroke-width="2.7"/><ellipse cx="-57" cy="-27" rx="32" ry="35" fill="url(#${id}-face)" stroke="#c88d77" stroke-width="2.4"/><path d="M-91 -34 Q-89 -70 -54 -65 Q-27 -63 -23 -38" fill="none" stroke="#e9f5ec" stroke-width="8" stroke-linecap="round"/><path d="M-72 -29 Q-67 -24 -62 -29 M-51 -29 Q-46 -24 -41 -29 M-60 -11 Q-55 -7 -50 -11" fill="none" stroke="#8f594d" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="-74" cy="-18" rx="7" ry="4" fill="#de968a" opacity=".45"/><path d="M-90 4 Q-53 0 -24 -18 Q16 16 79 33 Q38 58 -8 48Z" fill="#cee7df" stroke="#8eb6b6" stroke-width="1.8"/><path d="M-22 -16 Q-2 12 28 22 M12 39 Q48 26 76 10" fill="none" stroke="#9bc4c2" stroke-width="3" stroke-linecap="round"/><path d="M-86 8 Q-42 25 -12 46" fill="none" stroke="#fff9e9" stroke-width="3" opacity=".75"/></g>`;
}
// Standalone object only, retained for tools; held objects are rendered by rig.
export function propMarkup(type,pt,angle=0){return `<g data-prop="${esc(type)}" transform="translate(${fmt(pt)}) rotate(${angle})">${bareProp(type)}</g>`;}
