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
// Wife profile / three-quarter: authored silhouettes facing +x (facing flip is
// applied by renderActor), in the same head space as the front head
// (top ~-292, chin ~-17). NOT a narrowed front head.
function wifeProfile(p,expression,blink,look,id){
 const surprised=expression==='surprised',happy=['happy','laugh','excited'].includes(expression),worried=['worried','sad','serious'].includes(expression);
 const eyeH=(surprised?17:happy?10:15)*(1-clamp(blink,0,.94)),lx=clamp(look?.[0]||0,-3,5),ly=clamp(look?.[1]||0,-3,3);
 const mouth=surprised?'<ellipse cx="69" cy="-74" rx="7" ry="11" fill="#663c3a"/>':happy?'<path d="M56 -82 Q67 -69 77 -78" fill="none" stroke="#8a4a42" stroke-width="4" stroke-linecap="round"/>':worried?'<path d="M58 -67 Q68 -78 77 -69" fill="none" stroke="#8a4a42" stroke-width="4" stroke-linecap="round"/>':'<path d="M59 -76 Q68 -72 76 -77" fill="none" stroke="#8a4a42" stroke-width="3.5" stroke-linecap="round"/>';
 // Layers: back hair -> neck/face profile (forehead, brow indent, nose,
 // lips, chin, jaw) -> front hair panel hiding the face's back edge -> ear/eye.
 return `<defs><linearGradient id="${id}-skin" x2=".7" y2="1"><stop stop-color="${p.skin}"/><stop offset="1" stop-color="${p.shade}"/></linearGradient></defs>`
 +`<path d="M30 -278 Q-26 -310 -70 -276 Q-104 -244 -98 -156 Q-94 -64 -82 2 Q-76 28 -58 18 Q-48 34 -34 18 Q-20 32 -8 14 L-2 -70 Q2 -190 30 -278Z" fill="${p.hair}"/>`
 +`<path d="M-62 -248 Q-86 -170 -78 -76 Q-74 -16 -62 10" fill="none" stroke="#5a4550" stroke-width="7" stroke-linecap="round" opacity=".7"/>`
 +`<path d="M-18 -24 L30 -16 L26 28 L-22 28Z" fill="${p.skin}"/>`
 +`<path d="M24 -276 Q54 -268 62 -234 Q65 -210 54 -194 Q64 -184 70 -164 Q86 -140 89 -128 Q90 -116 74 -111 Q64 -109 67 -99 Q79 -93 76 -83 Q64 -77 68 -70 Q79 -62 73 -51 Q61 -44 65 -33 Q68 -18 49 -12 Q18 -3 -10 -11 Q-30 -17 -32 -62 L-32 -204 Q-30 -262 24 -276Z" fill="url(#${id}-skin)" stroke="${p.shade}" stroke-width="3" stroke-linejoin="round"/>`
 +`<path d="M-46 -284 Q10 -308 52 -262 Q40 -240 6 -238 Q-12 -236 -14 -196 Q-15 -146 -19 -94 Q-23 -38 -12 12 Q-25 29 -39 13 Q-51 -58 -49 -158 Q-49 -240 -46 -284Z" fill="${p.hair}"/>`
 +`<path d="M-34 -272 Q2 -292 34 -268" fill="none" stroke="#68515a" stroke-width="7" stroke-linecap="round"/>`
 +`<ellipse cx="-27" cy="-126" rx="13" ry="20" fill="${p.skin}" stroke="${p.shade}" stroke-width="3"/><path d="M-32 -136 Q-21 -128 -29 -114" fill="none" stroke="${p.shade}" stroke-width="3" stroke-linecap="round"/><circle cx="-27" cy="-100" r="5.5" fill="#e3bd70"/>`
 +`<path d="M14 ${worried?-174:-180} Q36 ${worried?-188:-191} 57 ${worried?-172:-178}" fill="none" stroke="${p.hair}" stroke-width="7" stroke-linecap="round"/>`
 // One almond eye, iris toward +x, lashes on the front corner.
 +`<path d="M13 -152 Q33 ${-152-eyeH} 54 -152 Q34 ${-152+eyeH*.85} 13 -152Z" fill="#fff9f1" stroke="#835848" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="${36+lx}" cy="${-152+ly}" rx="8" ry="${Math.max(1,eyeH*.82)}" fill="#483326"/><circle cx="${33+lx}" cy="${-157+ly}" r="2.6" fill="#fff"/><path d="M13 -152 Q33 ${-153-eyeH} 54 -152 M49 -156 L55 -161 M43 -160 L48 -165" fill="none" stroke="#4a3438" stroke-width="3.5" stroke-linecap="round"/>`
 +`<circle cx="72" cy="-113" r="2.6" fill="${p.shade}"/><ellipse cx="28" cy="-94" rx="17" ry="9" transform="rotate(-10 28 -94)" fill="#c87874" opacity=".32"/>${mouth}`;
}
function wifeThreeQuarter(p,expression,blink,look,id){
 const surprised=expression==='surprised',happy=['happy','laugh','excited'].includes(expression),worried=['worried','sad','serious'].includes(expression);
 const eyeH=(surprised?22:happy?13:18)*(1-clamp(blink,0,.94)),lx=clamp(look?.[0]||0,-4,4),ly=clamp(look?.[1]||0,-3,3);
 const mouth=surprised?'<ellipse cx="16" cy="-62" rx="13" ry="17" fill="#663c3a"/>':happy?'<path d="M-6 -68 Q16 -48 38 -66 Q30 -38 14 -40 Q0 -42 -6 -68Z" fill="#653a39"/><path d="M-2 -65 Q16 -58 34 -64 L29 -55 Q14 -49 3 -55Z" fill="#fff6e8"/>':worried?'<path d="M0 -56 Q16 -70 34 -57" fill="none" stroke="#74453b" stroke-width="5" stroke-linecap="round"/>':'<path d="M0 -63 Q16 -53 34 -63" fill="none" stroke="#74453b" stroke-width="4" stroke-linecap="round"/>';
 const ey=(x,rx)=>`<ellipse cx="${x}" cy="-128" rx="${rx}" ry="${eyeH}" fill="#fff9f1" stroke="#835848" stroke-width="2"/><ellipse cx="${x+3+lx}" cy="${-128+ly}" rx="${rx*.55}" ry="${Math.max(1,eyeH*.82)}" fill="#483326"/><circle cx="${x+lx}" cy="${-134+ly}" r="3.2" fill="#fff"/>`;
 // Oblique: features shifted +x, far eye compressed, nose breaks the right
 // silhouette, only the near (left) ear shows, hair mass falls behind-left.
 return `<defs><linearGradient id="${id}-skin" x2=".7" y2="1"><stop stop-color="${p.skin}"/><stop offset="1" stop-color="${p.shade}"/></linearGradient></defs>`
 +`<path d="M-96 -190 Q-112 -282 -16 -300 Q76 -306 104 -222 Q112 -150 92 -84 L84 -30 Q70 12 38 4 L-64 8 Q-112 -2 -110 -62Z" fill="${p.hair}"/>`
 +`<ellipse cx="-84" cy="-116" rx="15" ry="24" fill="${p.skin}" stroke="${p.shade}" stroke-width="3"/><circle cx="-84" cy="-88" r="5.5" fill="#e3bd70"/>`
 +`<path d="M-82 -198 Q-76 -270 4 -279 Q74 -273 84 -212 Q88 -176 82 -148 Q90 -128 86 -112 Q80 -100 72 -98 Q78 -88 72 -79 Q62 -72 66 -60 Q74 -36 52 -23 Q27 -9 -7 -14 Q-58 -20 -75 -85 Q-85 -142 -82 -198Z" fill="url(#${id}-skin)" stroke="${p.shade}" stroke-width="3" stroke-linejoin="round"/>`
 +`<path d="M-88 -182 Q-104 -272 -34 -294 Q48 -312 92 -252 Q104 -224 88 -196 Q76 -238 26 -250 Q-34 -238 -88 -182Z" fill="${p.hair}"/><path d="M-70 -248 Q-38 -286 22 -284" fill="none" stroke="#68515a" stroke-width="7" stroke-linecap="round"/>`
 +`<path d="M-56 ${worried?-156:-163} Q-32 ${worried?-178:-171} -10 -158 M28 -158 Q46 ${worried?-174:-168} 64 ${worried?-154:-160}" fill="none" stroke="${p.hair}" stroke-width="7" stroke-linecap="round"/>`
 +ey(-34,19)+ey(38,12)
 +`<path d="M30 -120 Q40 -110 56 -107 Q46 -97 34 -101" fill="none" stroke="${p.shade}" stroke-width="4" stroke-linecap="round"/><circle cx="53" cy="-106" r="2.4" fill="${p.shade}"/>`
 +mouth+`<ellipse cx="-54" cy="-86" rx="16" ry="9" fill="#c87874" opacity=".33"/><ellipse cx="60" cy="-86" rx="10" ry="7" fill="#c87874" opacity=".28"/>`;
}
function newHead(p,expression,blink,look,view,id){
 if(p.head==='wife'&&view==='side')return wifeProfile(p,expression,blink,look,id);
 if(p.head==='wife'&&view==='threequarter')return wifeThreeQuarter(p,expression,blink,look,id);
 const wife=p.head==='wife',clin=p.head==='clinician',mech=p.head==='mechanic';const surprised=expression==='surprised',happy=['happy','laugh','excited'].includes(expression),worried=['worried','sad','serious'].includes(expression);
 const eyeH=(surprised?24:happy?15:20)*(1-clamp(blink,0,.94));const face=wife?'M-113 -205 Q-108 -269 -5 -280 Q100 -272 111 -194 L104 -103 Q83 -30 0 -17 Q-83 -30 -104 -103Z':mech?'M-116 -207 Q-100 -269 0 -270 Q110 -267 116 -204 L108 -90 Q85 -24 0 -17 Q-88 -25 -108 -90Z':'M-112 -204 Q-104 -273 0 -273 Q107 -271 113 -203 L107 -108 Q94 -33 0 -17 Q-94 -33 -107 -108Z';
 const mouth=surprised?'<ellipse cx="0" cy="-65" rx="16" ry="21" fill="#663c3a"/>':happy?'<path d="M-24 -70 Q0 -49 24 -70 Q14 -37 0 -39 Q-16 -40 -24 -70Z" fill="#653a39"/><path d="M-20 -68 Q0 -61 20 -68 L15 -58 Q0 -52 -15 -58Z" fill="#fff6e8"/>':worried?'<path d="M-18 -61 Q0 -77 18 -61" fill="none" stroke="#74453b" stroke-width="5" stroke-linecap="round"/>':'<path d="M-18 -66 Q0 -55 18 -66" fill="none" stroke="#74453b" stroke-width="4" stroke-linecap="round"/>';
 const ey=(x)=>`<ellipse cx="${x}" cy="-122" rx="21" ry="${eyeH}" fill="#fff9f1" stroke="#835848" stroke-width="2"/><ellipse cx="${x+clamp(look?.[0]||0,-4,4)}" cy="${-122+clamp(look?.[1]||0,-3,3)}" rx="12" ry="${eyeH*.85}" fill="#483326"/><ellipse cx="${x-3}" cy="${-127}" rx="4" ry="${Math.max(1,eyeH*.22)}" fill="#fff"/>`;
 // Supporting heads have authored front and oblique silhouette; not a real 3D turn.
 return `<g transform="${view==='front'?'':view==='side'?'translate(26 0) scale(.68 1)':'scale(.88 1)'}"><defs><linearGradient id="${id}-skin" x2=".7" y2="1"><stop stop-color="${p.skin}"/><stop offset="1" stop-color="${p.shade}"/></linearGradient></defs>${wife?`<path d="M-124 -196 Q-140 -292 -10 -305 Q122 -310 139 -186 L132 -37 Q112 16 65 5 L-73 9 Q-130 -1 -133 -54Z" fill="${p.hair}"/>`:''}<ellipse cx="-112" cy="-119" rx="19" ry="28" fill="${p.skin}" stroke="${p.shade}" stroke-width="3"/><ellipse cx="112" cy="-119" rx="19" ry="28" fill="${p.skin}" stroke="${p.shade}" stroke-width="3"/><path d="${face}" fill="url(#${id}-skin)" stroke="${p.shade}" stroke-width="3"/>${wife?`<path d="M-116 -177 Q-150 -280 -49 -300 Q43 -320 111 -255 Q130 -217 113 -168 Q95 -220 40 -237 Q-28 -182 -116 -177Z" fill="${p.hair}"/><path d="M-99 -235 Q-70 -285 -6 -287" fill="none" stroke="#68515a" stroke-width="8" stroke-linecap="round"/><circle cx="-115" cy="-92" r="6" fill="#e3bd70"/><circle cx="115" cy="-92" r="6" fill="#e3bd70"/>`:mech?`<path d="M-122 -172 Q-136 -275 -33 -295 Q78 -309 119 -242 L119 -173 L91 -213 L-80 -215Z" fill="${p.hair}"/><path d="M-57 -63 Q-27 -79 0 -65 Q27 -79 57 -63 Q25 -46 0 -54 Q-26 -46 -57 -63Z" fill="${p.hair}"/>`:`<path d="M-119 -180 Q-141 -264 -72 -294 Q13 -317 83 -283 Q133 -250 118 -180 L89 -220 Q26 -197 -30 -241 Q-72 -206 -119 -180Z" fill="${p.hair}"/><path d="M-92 -258 Q-47 -294 12 -285" fill="none" stroke="#655651" stroke-width="6" stroke-linecap="round"/>`}${clin?'<path d="M-112 -221 Q-100 -305 0 -305 Q107 -305 115 -221Z" fill="#bce1df" stroke="#559da3" stroke-width="3"/><path d="M-13 -272 H13 M0 -285 V-259" stroke="#377f87" stroke-width="7"/>':''}<path d="M-70 ${worried?-153:-161} Q-44 ${worried?-176:-168} -23 -155 M23 -155 Q44 ${worried?-176:-168} 70 ${worried?-153:-161}" fill="none" stroke="${p.hair}" stroke-width="8" stroke-linecap="round"/>${view==='side'?'':ey(-47)}${ey(47)}${p.head==='father'?'<rect x="-78" y="-150" width="62" height="55" rx="12" fill="none" stroke="#45414a" stroke-width="5"/><rect x="16" y="-150" width="62" height="55" rx="12" fill="none" stroke="#45414a" stroke-width="5"/><path d="M-16 -128 H16" stroke="#45414a" stroke-width="5"/>':''}<path d="M-3 -115 Q-12 -91 3 -91" fill="none" stroke="${p.shade}" stroke-width="4" stroke-linecap="round"/>${mouth}${wife?'<ellipse cx="-76" cy="-86" rx="17" ry="9" fill="#c87874" opacity=".35"/><ellipse cx="76" cy="-86" rx="17" ry="9" fill="#c87874" opacity=".35"/>':''}</g>`;
}
const line=(pts,color,width)=>`<path d="M${pts.map(fmt).join(' L')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
function limb(ik,color,edge,w){return line([ik.root,ik.joint,ik.end],edge,w+5)+line([ik.root,ik.joint,ik.end],color,w);}
// Hand system (Adam audit 2026-12-09: "tangannya aneh, banyak yang aneh").
// Local frame: wrist at origin, fingers extend +y (caller rotates along the
// forearm). Palm is a rounded, tapered shape ~34 wide; fingers are tapered
// two-segment capsules with knuckle creases and nails; thumb is a separate
// angled capsule on the anatomical side (side=-1 left hand, +1 right hand in
// actor-local space). No mitten blobs, no stacked rectangles.
function finger(x,y,ang,len,w,p,curl=0,nail=true){
 const a=ang*Math.PI/180,seg1=len*.56,seg2=len*.44;
 const jx=x+Math.sin(a)*seg1,jy=y+Math.cos(a)*seg1;
 const a2=a+curl*Math.PI/180,tx=jx+Math.sin(a2)*seg2,ty=jy+Math.cos(a2)*seg2;
 const d1=`M${x.toFixed(1)} ${y.toFixed(1)} Q${((x+jx)/2+Math.sin(a)*1.5).toFixed(1)} ${((y+jy)/2+Math.cos(a)*1.5).toFixed(1)} ${jx.toFixed(1)} ${jy.toFixed(1)}`;
 const d2=`M${jx.toFixed(1)} ${jy.toFixed(1)} Q${((jx+tx)/2).toFixed(1)} ${((jy+ty)/2).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
 return `<path d="${d1}" fill="none" stroke="${p.shade}" stroke-width="${w+2.4}" stroke-linecap="round"/>`
 +`<path d="${d2}" fill="none" stroke="${p.shade}" stroke-width="${w*.82+2.2}" stroke-linecap="round"/>`
 +`<path d="${d1}" fill="none" stroke="${p.skin}" stroke-width="${w}" stroke-linecap="round"/>`
 +`<path d="${d2}" fill="none" stroke="${p.skin}" stroke-width="${(w*.82).toFixed(1)}" stroke-linecap="round"/>`
 +`<path d="M${(jx-w*.30).toFixed(1)} ${jy.toFixed(1)} Q${jx.toFixed(1)} ${(jy+1.4).toFixed(1)} ${(jx+w*.30).toFixed(1)} ${jy.toFixed(1)}" fill="none" stroke="${p.shade}" stroke-width="1.3" opacity=".4"/>`
 +(nail?`<ellipse cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" rx="${(w*.21).toFixed(1)}" ry="${(w*.27).toFixed(1)}" transform="rotate(${ang+curl} ${tx.toFixed(1)} ${ty.toFixed(1)})" fill="#f7dcc6" stroke="${p.shade}" stroke-width="1"/>`:'');
}
export function handMarkup(pt,angle,p,gesture='relaxed',side=1,scale=1){
 // Adam 2026-12-10: "tangan memegang kurang smooth, kelihatan nonhuman".
 // Root causes: straight splayed fingers, thumb sticking out at 57deg,
 // flat rectangular palm, hard wrist ring. Now: fingers shorter with real
 // curl toward the palm, thumb resting diagonally across the palm edge,
 // tapered palm with thenar mound, wrist blends into forearm (no ring),
 // slight constant wrist bend per gesture so the hand is not a rigid
 // extension of the forearm line.
 // Palm wider/rounder and fingers thicker+shorter+closer than the previous
 // pass: thin separated fingers on a long palm read as nonhuman claws,
 // especially palm-up on the belly (S09/S10).
 const palm=`<path d="M-12 -9 Q-17 6 -14 20 Q-11 33 0 34 Q11 33 14 20 Q17 6 12 -9 Q6 -14 0 -14 Q-6 -14 -12 -9Z" fill="${p.skin}" stroke="${p.shade}" stroke-width="2.2" stroke-linejoin="round"/>`
 +`<path d="M${side*11} -5 Q${side*5} 9 ${side*8} 23" fill="none" stroke="${p.shade}" stroke-width="1.8" opacity=".35"/>`
 +`<path d="M-8 13 Q0 19 8 13" fill="none" stroke="${p.shade}" stroke-width="1.5" opacity=".25"/>`;
 const wrist=`<path d="M-10 -16 Q0 -19 10 -16 L12 -4 Q0 -8 -12 -4Z" fill="${p.skin}"/>`;
 let body='',bend=0;
 if(gesture==='grip'){
  const bumps=[-10,-3.4,3.4,10].map((x,i)=>`<path d="M${x-4.2} 20 Q${x-4.6} ${31+(i%2)*2} ${x} ${33+(i%2)*2} Q${x+4.6} ${31+(i%2)*2} ${x+4.2} 20 Q${x} 15.5 ${x-4.2} 20Z" fill="${p.skin}" stroke="${p.shade}" stroke-width="2" stroke-linejoin="round"/>`).join('');
  body=palm+bumps+finger(side*11,4,side*46,27,10,p,-side*44);bend=-6;
 }else if(gesture==='point'){
  body=palm+finger(-7,27,-6,18,8.2,p,128)+finger(0,29,0,31,8.6,p,10)+finger(7,27,7,17,8.2,p,132)+finger(12,21,16,13,7.2,p,136)+finger(side*11,2,side*44,24,9.6,p,-side*40);bend=4;
 }else if(gesture==='open'){
  // Open/cradle palm: fingers together-ish, gently cupped (curl 20-30deg
  // toward palm centre), thumb diagonal and close, never splayed starfish.
  body=finger(-9.5,26,-8,23,9.4,p,26)+finger(-3.2,29,-2,27,9.8,p,21)+finger(3.2,29,2,25,9.8,p,24)+finger(9.5,26,8,20,8.8,p,32)+palm+finger(side*12,-1,side*40,27,11,p,-side*32);bend=10;
 }else{ // relaxed: soft natural curl, fingers resting together
  body=finger(-9.5,26,-4,22,9.4,p,42)+finger(-3.2,29,-1,26,9.8,p,38)+finger(3.2,29,2,24,9.8,p,42)+finger(9.5,26,5,19,8.8,p,49)+palm+finger(side*12,-1,side*38,26,10.8,p,-side*36);bend=7;
 }
 return `<g data-hand="rig" transform="translate(${fmt(pt)}) rotate(${(angle+bend).toFixed(1)}) scale(${(scale*.94).toFixed(3)})">${wrist}${body}</g>`;
}
function hand(pt,angle,p,gesture='relaxed',side=1){return handMarkup(pt,angle,p,gesture,side);}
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
 if(!expressions.has(s.expression)||!['front','threequarter','side'].includes(s.view)||![-1,1].includes(s.facing)||!Number.isFinite(s.month)||s.month<0||s.month>9)throw Error('Invalid pose');
 const belly=s.month===0?0:smooth(s.month/9),front=s.view==='front',side=s.view==='side',half=front?70:side?32:54,hipHalf=front?42:side?18:34;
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
 const half=a.half,side=a.view==='side',b=a.belly;
 // ORIENTATION ROOT FIX (Adam 2026-12-10 "kebalik orang orangnya kebanyakan"):
 // torso path was always profile-asymmetric (belly bulging +x) even in front
 // view, so front-facing heads sat on side-twisted bodies in most shots.
 // Front = symmetric belly widening both sides; 3/4 = mild asymmetry toward
 // facing; side = full profile bulge (unchanged).
 const frontWidth=half+15+b*(a.view==='front'?38:side?53:34),bulge=b*(side?74:a.view==='front'?0:26),backWidth=half+15+b*(a.view==='front'?38:side?15:20),front=frontWidth+bulge;
 const torsoPath=`M${-half} -205 Q${-half-22} -180 ${-half-15} -133 Q${-backWidth} -78 ${-backWidth} -25 Q${-backWidth+6} 16 0 17 Q${front-6} 17 ${front} -36 Q${front+4} -103 ${half+11} -158 Q${half+14} -192 ${half} -205 Q0 -222 ${-half} -205Z`;
 // LOGO 'A' RULE (Adam 2026-12-10: "A nya di belakang atau di muka, ada yang
 // di belakang ada yang di muka jadi aneh keliatan kebalik badannya"): the A
 // lives ONLY on the front of Adam's chest. Root cause: it was drawn
 // unconditionally at local x=-34; in side/profile view local -x is the BACK
 // (belly/front bulges +x), so the logo sat on his back, and facing=-1
 // mirrored it to the other chest. Now view state decides: front = chest,
 // counter-mirrored so it always reads upright on the same (viewer-left)
 // chest; threequarter = on the front (+x) chest, foreshortened; side /
 // profile / back = NO logo at all (chest not visible). POV belly insert
 // (graphics/render.mjs) likewise carries no logo.
 const logoA=a.cast!=='adam'||a.view==='side'?'':a.view==='front'
  ?`<g data-logo="A-front" transform="translate(${a.facing*-34} -176) scale(${a.facing} 1)"><path d="M-13 11 L0 -11 L13 11 M-7.5 3 H7.5" stroke="#d2ae64" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/></g>`
  :`<g data-logo="A-threequarter" transform="translate(17 -176) scale(.62 1) skewY(-3)"><path d="M-13 11 L0 -11 L13 11 M-7.5 3 H7.5" stroke="#d2ae64" stroke-width="4.5" fill="none" stroke-linejoin="round" stroke-linecap="round"/></g>`;
 const torso=`<g transform="translate(${fmt(a.hip)}) rotate(${a.lean})"><defs><linearGradient id="${id}-shirt" x1="0" x2="1" y1="0" y2=".8"><stop stop-color="${p.shirtLight}"/><stop offset=".65" stop-color="${p.shirt}"/><stop offset="1" stop-color="${p.shirt}"/></linearGradient></defs><path d="M-29 -241 Q0 -253 29 -241 L31 -193 Q0 -174 -31 -193Z" fill="${p.skin}" stroke="${p.shade}" stroke-width="3"/><path d="${torsoPath}" fill="url(#${id}-shirt)" stroke="#37414b" stroke-width="4" stroke-linejoin="round"/><path d="M-34 -205 Q0 -177 34 -205" fill="none" stroke="#e9e2d2" stroke-width="5" opacity=".65"/><path d="M${-backWidth+13} -8 Q0 ${12+b*3} ${front-12} -10" stroke="#26384a" stroke-width="4" opacity=".32" fill="none"/>${b>.05?`<path d="M${-backWidth*.72} -96 Q0 ${-150-b*8} ${front*.72} -96" fill="none" stroke="#fff" stroke-width="5" opacity=".16"/><path d="M${front-19} -47 Q${front-28} -18 ${front-48} -12" fill="none" stroke="#263746" stroke-width="3" opacity=".24"/>`:''}${logoA}${a.cast==='clinician'?'<path d="M28 -176 H57 V-149 H28Z" fill="#eef5ee"/><path d="M36 -163 H49 M42 -169 V-157" stroke="#4a929a" stroke-width="3"/>':''}</g>`;
 const h=a.cast==='adam'?adamHead(a.view,a.expression,a.blink,a.look,id+'-head'):newHead(p,a.expression,a.blink,a.look,a.view,id+'-head');
 const head=`<g data-part="head" transform="translate(${a.neck[0]} ${a.neck[1]+18}) rotate(${a.lean+a.headTilt}) scale(${a.cast==='adam'?0.80:0.77})">${h}</g>`;
 const leg=a.legs.map((l,i)=>{
  // Seated (chair/bed edge): IK bend throws knees wide = frog squat. Draw
  // knees forward under the hips with near-vertical shins instead; IK state
  // (segment lengths/contacts) is unchanged, only the drawn joint moves.
  const seated=a.view!=='side'&&a.hip[1]>-175&&l.end[1]>-62;
  // Front knees point at camera: raw IK bend throws them outward (bow legs).
  const frontKnee=a.view==='front'&&!seated?add(l.joint,mul(sub(mul(add(l.root,l.end),.5),l.joint),.55)):null;
  const drawn=seated?{...l,joint:[l.end[0]*.82,a.hip[1]+26]}:frontKnee?{...l,joint:frontKnee}:l;
  return `<g data-part="leg-${i}">${trouserLeg(drawn,p)}${a.view==='front'?frontShoe(l.end,p,i===0?-1:1,a.footwear==='sock'):shoe(l.end,p,side?.9:.82,a.footwear==='sock')}</g>`;}).join('');
 const arm=(i)=>{const l0=a.arms[i];
  // Visual elbow pulled toward the shoulder-hand line: raw IK with 96+96
  // segments flares elbows into wide akimbo triangles (reversed/scary).
  const mid=mul(add(l0.root,l0.end),.5),joint=add(l0.joint,mul(sub(mid,l0.joint),a.view==='side'?.15:.40));
  const l={...l0,joint};const v=sub(l.end,l.joint);const ang=Math.atan2(v[1],v[0])*180/Math.PI-90;const gesture=a.gestures[i];
  const cuff=add(l.joint,mul(v,.66)),skinStart=add(l.joint,mul(v,.71)); // longer sleeve: bare forearm was so long the hand read detached/nonhuman
  // ONE hand per arm (Adam 2026-12-09: "tangan sebelahnya double jadi
  // serem"): when a prop overlay draws the gripping hand (test/cup/phone/
  // mango), or the caller draws hands over a baby bundle (hideHands), the
  // rig hand for that arm must NOT also render underneath.
  const overlayHand=(a.prop&&a.prop.hand===i&&['test','cup','phone','mango'].includes(a.prop.type))||a.hideHands?.includes(i);
  return `<g data-part="arm-${i}">${line([l.root,l.joint,cuff],'#39434b',41)}${line([l.root,l.joint,cuff],p.shirt,36)}${line([add(l.joint,mul(v,.40)),cuff],p.shirtLight,38)}${line([skinStart,l.end],p.shade,23)}${line([skinStart,l.end],p.skin,20)}${overlayHand?'':hand(l.end,ang,p,gesture,a.view==='side'?(i===0?-1:1):(i===0?1:-1))}</g>`;};
 // Far arm behind torso for profile; foreground hands can overlap costume. No detached parts.
 const shadow=a.hideLocalShadow?'':`<ellipse cx="${(a.feet[0][0]+a.feet[1][0])/2}" cy="4" rx="104" ry="13" fill="#34424b" opacity=".15"/>`;
 return `<g data-cast="${a.cast}" transform="translate(${a.x} ${a.y}) scale(${a.scale*a.facing} ${a.scale})">${shadow}${leg}${a.view!=='front'?arm(0):''}<g data-part="torso">${torso}</g>${head}${a.view==='front'?arm(0):''}${arm(1)}</g>`;
}
export function babyMarkup(center,angle=0){return `<g transform="translate(${fmt(center)}) rotate(${angle})"><path d="M-87 -29 Q-72 -85 -15 -78 Q43 -63 90 -25 Q102 8 77 46 Q16 74 -58 43 Q-96 26 -87 -29Z" fill="#e9dfc8" stroke="#a98f76" stroke-width="4"/><path d="M-69 -25 L61 37 M-55 39 L53 -40" stroke="#c7b79d" stroke-width="6" opacity=".8"/><ellipse cx="-56" cy="-33" rx="38" ry="39" fill="#f4c2a1" stroke="#bc8b75" stroke-width="3"/><path d="M-75 -37 Q-68 -31 -61 -37 M-52 -37 Q-45 -31 -38 -37 M-63 -15 Q-56 -9 -49 -15" fill="none" stroke="#925d52" stroke-width="3" stroke-linecap="round"/><path d="M-91 -45 Q-79 -83 -47 -72 Q-24 -67 -18 -44" fill="none" stroke="#dfd3bd" stroke-width="9"/></g>`;}
// Testpack geometry, local frame: origin = holding hand's end point, caller
// rotates (world passes -12deg). Body 36 wide x 156 long (hand fist ~52 wide).
// Adam 2026-12-09: "kebalik gitu tangannya" — the grip was mirrored against
// the wrist. The forearm (prop hand 1) enters from screen-right/below, so the
// wrist, palm mass and finger bases MUST sit on the +x side: back of hand
// facing camera, fingers wrap across the front right->left with fingertips
// curling around the left edge, thumb presses the front-left over the cap
// seam, opposite the finger bases. Palm mass left edge x=8 hides behind body
// (edge x=18). Fingers/thumb are overlay in this markup because props render
// AFTER the actor, so contact stays exact whatever the forearm angle is.
export const TESTPACK={body:{x:[-18,18],y:[-124,32]},window:{x:[-11,11],y:[-98,-60]},resultLinesY:[-88,-74],gripBand:{y:[-42,8]},cap:{x:[-19,19],y:[8,32]},fingerCentersY:[-35,-23.5,-12,-0.5],fingerBaseX:28,fingertipX:[-24,-25,-23,-21],thumbTip:[-11,8],palm:{x:[8,50],y:[-46,27]}};
function testpackMarkup(opts={}){
 const skin=opts.skin||CAST.adam.skin,shade=opts.shade||CAST.adam.shade,grip=opts.grip!==false;
 const pp={skin,shade};
 // Rounded palm mass behind/right of the pack, wrist flowing to lower-right
 // where the forearm enters. Fingers are tapered curved capsules wrapping
 // diagonally across the front, fingertips curling round the left edge;
 // thumb rises from the palm heel and presses diagonally over the cap.
 const palm=grip?`<path d="M6 -38 Q26 -48 40 -34 Q52 -20 50 2 Q48 24 34 33 Q20 41 9 32 Q2 26 3 8 L4 -24 Q4 -34 6 -38Z" fill="${skin}" stroke="${shade}" stroke-width="2.5" stroke-linejoin="round"/><path d="M40 -28 Q46 -4 40 20" fill="none" stroke="${shade}" stroke-width="2" opacity=".45"/>`:'';
 const body=`<rect x="-18" y="-124" width="36" height="132" rx="9" fill="#fbf7ee" stroke="#637985" stroke-width="3"/><path d="M-12 -116 V0" stroke="#e3dcc9" stroke-width="4" stroke-linecap="round"/>`
  +`<text x="0" y="-107" text-anchor="middle" font-family="Arial,sans-serif" font-size="11" font-weight="bold" fill="#52707e">hCG</text>`
  +`<rect x="-11" y="-98" width="22" height="38" rx="5" fill="#e8f0ec" stroke="#8aa39b" stroke-width="2.5"/><path d="M-8 -88 H8 M-8 -74 H8" stroke="#d81f3e" stroke-width="6.5" stroke-linecap="round"/>`
  +`<rect x="-18" y="-42" width="36" height="50" fill="#d7e6ea"/><path d="M-16 -38 L-6 -30 M-2 -38 L8 -30 M-16 -24 L-6 -16 M-2 -24 L8 -16 M-16 -10 L-6 -2 M-2 -10 L8 -2 M-16 2 L-6 7 M-2 2 L8 7" stroke="#9db8c0" stroke-width="2.5" stroke-linecap="round"/><path d="M-4 -50 L0 -44 L4 -50" fill="none" stroke="#52707e" stroke-width="2.5" stroke-linecap="round"/>`
  +`<rect x="-19" y="8" width="38" height="24" rx="7" fill="#2470b8" stroke="#174f82" stroke-width="3"/><path d="M-12 13 V27 M-6 13 V27 M0 13 V27 M6 13 V27 M12 13 V27" stroke="#174f82" stroke-width="2.5" stroke-linecap="round" opacity=".55"/><path d="M-19 11 H19" stroke="#7db4e2" stroke-width="2.5"/>`;
 if(!grip)return palm+body;
 // Each finger: base knuckle on palm (right), two joints, tip curling left.
 const fingers=TESTPACK.fingerCentersY.map((cy,i)=>{
  const w=[10.5,11,10.5,9.5][i],tipX=TESTPACK.fingertipX[i];
  const d=`M30 ${cy-11} Q14 ${cy-12} 0 ${cy-8} Q-14 ${cy-4} ${tipX+4} ${cy+3} Q${tipX} ${cy+7} ${tipX+5} ${cy+8}`;
  return `<path d="${d}" fill="none" stroke="${shade}" stroke-width="${w+2.6}" stroke-linecap="round"/>`
  +`<path d="${d}" fill="none" stroke="${skin}" stroke-width="${w}" stroke-linecap="round"/>`
  +`<path d="M12 ${cy-10} Q13 ${cy-6} 12 ${cy-2} M-4 ${cy-9} Q-3 ${cy-5} -4 ${cy-1}" fill="none" stroke="${shade}" stroke-width="1.7" opacity=".5"/>`
  +`<ellipse cx="${tipX+5}" cy="${cy+4}" rx="3.2" ry="4.2" transform="rotate(38 ${tipX+5} ${cy+4})" fill="#f7dcc6" stroke="${shade}" stroke-width="1.2"/>`;}).join('');
 const thumbD=`M26 34 Q8 34 -4 26 Q-14 19 -15 11`;
 const thumb=`<path d="${thumbD}" fill="none" stroke="${shade}" stroke-width="13.6" stroke-linecap="round"/><path d="${thumbD}" fill="none" stroke="${skin}" stroke-width="11" stroke-linecap="round"/><ellipse cx="-14" cy="12" rx="3.6" ry="4.8" transform="rotate(-32 -14 12)" fill="#f7dcc6" stroke="${shade}" stroke-width="1.2"/>`;
 return palm+body+fingers+thumb;
}
// opts (test only): {skin,shade} for a non-Adam holder, {grip:false} bare pack.
export function propMarkup(type,pt,angle=0,opts={}){const items={cup:'<path d="M-23 -39 H20 L15 5 Q0 13 -17 5Z" fill="#e8d7bf" stroke="#927d69" stroke-width="3"/><path d="M20 -31 Q45 -31 37 -12 Q31 -6 19 -9" fill="none" stroke="#927d69" stroke-width="5"/><ellipse cy="-39" rx="22" ry="7" fill="#72523c"/>',phone:'<rect x="-23" y="-57" width="46" height="72" rx="8" fill="#33444b" stroke="#9faaa9" stroke-width="3"/><rect x="-18" y="-50" width="36" height="54" rx="4" fill="#b9d9d3"/><path d="M-11 -37 H10 M-11 -24 H10 M-11 -11 H3" stroke="#64988f" stroke-width="4"/>',mango:'<path d="M-16 -38 Q18 -58 38 -26 Q43 13 0 23 Q-39 20 -32 -10Z" fill="#9daf59" stroke="#657e44" stroke-width="3"/><path d="M0 -38 Q6 -53 20 -56" stroke="#507044" stroke-width="4" fill="none"/>',fabric:'<path d="M-68 -12 Q0 -26 68 -12 L60 64 L18 64 L0 22 L-18 64 L-60 64Z" fill="#8092a5" stroke="#45586b" stroke-width="3"/>'};const skin=opts.skin||CAST.adam.skin,shade=opts.shade||CAST.adam.shade;
 // Grip fingers wrap AROUND the prop: base knuckle high on the palm side,
 // segment arcs across the front, fingertip curls down around the far edge
 // (not straight parallel bands). Lengths/widths vary per finger.
 const wrap=(ys,x0,x1)=>ys.map((y,i)=>{
  const w=[10,10.6,10,8.8][i%4],tipY=y+7+i*1.5,midX=(x0+x1)/2;
  const d=`M${x0} ${y-6} Q${midX+8} ${y-7} ${midX-4} ${y-2} Q${x1+7} ${y+2} ${x1} ${tipY}`;
  return `<path d="${d}" fill="none" stroke="${shade}" stroke-width="${w+2.4}" stroke-linecap="round"/>`
  +`<path d="${d}" fill="none" stroke="${skin}" stroke-width="${w}" stroke-linecap="round"/>`
  +`<path d="M${midX+2} ${y-6} Q${midX+4} ${y-2} ${midX+2} ${y+2}" fill="none" stroke="${shade}" stroke-width="1.5" opacity=".4"/>`
  +`<ellipse cx="${x1+1}" cy="${tipY}" rx="2.6" ry="3.6" transform="rotate(42 ${x1+1} ${tipY})" fill="#f7dcc6" stroke="${shade}" stroke-width="1"/>`;}).join('');
 const grips={cup:wrap([-24,-13,-2],26,-16),phone:wrap([-34,-21,-8,5],25,-19),mango:wrap([-16,-4,8],34,-22)};
 const thumbD='M26 26 Q10 28 -2 21 Q-9 17 -10 11';const thumb=`<path d="${thumbD}" fill="none" stroke="${shade}" stroke-width="12.4" stroke-linecap="round"/><path d="${thumbD}" fill="none" stroke="${skin}" stroke-width="10" stroke-linecap="round"/><ellipse cx="-9" cy="13" rx="3" ry="4.2" transform="rotate(-38 -9 13)" fill="#f7dcc6" stroke="${shade}" stroke-width="1"/>`;
 // Palm mass behind the prop on the wrist side (+x, where the forearm
 // enters) so the single overlay hand connects to the forearm; the rig
 // hand for this arm is suppressed in renderActor (no double hand).
 const palm=`<path d="M8 -34 Q28 -42 38 -26 Q46 -12 43 6 Q40 26 26 33 Q13 38 7 28 Q2 20 3 2 L4 -22 Q4 -31 8 -34Z" fill="${skin}" stroke="${shade}" stroke-width="2.5" stroke-linejoin="round"/>`;
 const gripHand=grips[type]?`<g data-hand="prop">${grips[type]}${thumb}</g>`:'';
 return `<g data-prop="${esc(type)}" transform="translate(${fmt(pt)}) rotate(${angle})">${type==='test'?`<g data-hand="prop">${testpackMarkup(opts)}</g>`:(grips[type]?palm:'')+(items[type]||'')+gripHand}</g>`;}
