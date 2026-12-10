// EP05 unified 2D hand renderer. Wrist is (0,0), finger direction +Y.
// All poses use a single continuous silhouette (4 fingers + 1 thumb), mirrored
// for handedness. No detached fingernails, independent palm blobs or extra
// hands on attached objects. Deliberately stylized to match Adam's chibi head.
const num=n=>Number(n.toFixed(3));
const xy=p=>p.map(num).join(' ');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const path=(d,p,extra='')=>`<path d="${d}" fill="${p.skin}" stroke="${p.shade}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const crease=(d,p)=>`<path d="${d}" fill="none" stroke="${p.shade}" stroke-width="1.1" stroke-linecap="round" opacity=".50"/>`;
// Compact chibi-human hand: broad metacarpals, rounded tapered digits,
// narrow wrist, opposing thumb. Relaxed digits are gathered rather than spread.
const shapes={
 open:{l:[13,16,14,10],s:.32,c:0},relaxed:{l:[7,9,8,5],s:.08,c:1},grip:{l:[3,4,4,3],s:0,c:2},point:{l:[20,4,4,3],s:.09,c:1.6},support:{l:[8,10,9,6],s:.10,c:.9},
};
export function poseShape(gesture='relaxed',blend){
 const to=shapes[gesture]||shapes.relaxed;
 if(!blend)return to;
 const from=shapes[blend.from]||shapes.relaxed,t=smooth(blend.t);
 return {l:to.l.map((v,i)=>lerp(from.l[i],v,t)),s:lerp(from.s,to.s,t),c:lerp(from.c,to.c,t)};
}
// Open cuff contour: no artificial stroke across the wrist. The hand and
// forearm overlap at the same solved joint, with a small highlight on palm.
function skinContour(d,p){return `<path d="${d} Z" fill="${p.skin}"/><path d="${d}" fill="none" stroke="${p.shade}" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>`;}
export function handMarkup(pt,angle,p,gesture='relaxed',side=1,scale=1,options={}){
 const {l,s,c}=poseShape(gesture,options.blend);
 // Each finger shares a web with its neighbor. Curled gestures shorten
 // the projected digits and retain the opposing thumb on the palm edge.
 const tips=[l[3]+15,l[2]+17,l[1]+18,l[0]+17],edges=[-13,-6.8,0,6.9,13.6];
 let d='M-8.5 -6 C-9 1 -12.8 6 -13 14';
 for(let i=0;i<4;i++){
  const x=edges[i],right=edges[i+1],mid=(x+right)/2,tip=tips[i],shift=(i-1.5)*s;
  const valley=i===3?15:Math.min(tip,tips[i+1])-Math.max(2,Math.min(8,4.5-c));
  d+=` Q${num(x+shift)} ${num(tip-3)} ${num(x+shift+.8)} ${num(tip-1)} Q${num(mid+shift)} ${num(tip+3)} ${num(right+shift-.8)} ${num(tip-1)} Q${num(right+shift)} ${num(tip-3)} ${num(right)} ${num(valley)}`;
 }
 const tx=lerp(21,16,c/2),ty=lerp(12,16,c/2);
 d+=` Q${num(tx-5)} ${num(ty+7)} ${num(tx-1)} ${num(ty+4)} Q${num(tx+4)} ${num(ty+1)} ${num(tx+1)} ${num(ty-3)} Q${num(tx-1)} ${num(ty-7)} ${num(tx-5)} ${num(ty-4)} L12 8 Q9 4 8.5 -6`;
 const width=options.width??1;
 const detail=options.dorsal?'':crease('M10 7 Q5 11 6 15',p);
 return `<g data-hand="rig" data-gesture="${gesture}" transform="translate(${xy(pt)}) rotate(${num(angle)}) scale(${num(scale*side*width)} ${num(scale)})">${skinContour(d,p)}${detail}</g>`;
}
// Short, curled digits wrap the lower blanket edge; no splayed fan of fingers.
export function cradleSupportMarkup(pt,forearm,p,side=1,variant='near',angle=0){
 const d='M-8.4 6 C-9 1 -14 -4 -15 -10 Q-16 -15 -12 -16 Q-8 -17 -5 -10 L-4 -17 Q-3 -22 1 -22 Q5 -22 5 -18 L6 -13 Q9 -20 12 -18 Q15 -17 14 -12 L14 -8 Q18 -13 20 -9 Q21 -5 15 -1 Q11 3 8.4 6';
 return `<g data-hand="rig" data-gesture="support" data-cradle="${variant}" transform="translate(${xy(pt)}) rotate(${num(angle)}) scale(${side} 1)">${skinContour(d,p)}${crease('M-5 -9 Q1 -5 8 -7 M6 -13 L5 -9 M14 -8 L10 -5',p)}</g>`;
}
// Bare objects and dimensions are independent of hand geometry. A grip is
// palm-behind -> object -> four bent fingers + opposing thumb. Coordinates
// originate at the wrist, not at the centre of the object.
const objects={
 test:`<rect x="-15" y="-108" width="30" height="119" rx="7" fill="#fbf7ee" stroke="#637985" stroke-width="2.5"/><rect x="-9" y="-86" width="18" height="28" rx="4" fill="#e8f0ec" stroke="#8aa39b" stroke-width="1.5"/><path d="M-6 -78H6 M-6 -67H6" stroke="#d81f3e" stroke-width="4.5" stroke-linecap="round"/><path d="M-12 -38H12" stroke="#a8bac0" stroke-width="2"/><rect x="-16" y="-1" width="32" height="23" rx="5" fill="#2470b8" stroke="#174f82" stroke-width="2"/><path d="M-9 4V17 M0 4V17 M9 4V17" stroke="#7db4e2" stroke-width="1.8"/>`,
 cup:`<path d="M18 -33 Q41 -35 37 -16 Q33 -5 17 -9" fill="none" stroke="#927d69" stroke-width="8"/><path d="M18 -33 Q41 -35 37 -16 Q33 -5 17 -9" fill="none" stroke="#e8d7bf" stroke-width="4"/><path d="M-24 -40 H24 L18 4 Q0 12 -18 4Z" fill="#e8d7bf" stroke="#927d69" stroke-width="2.5"/><ellipse cy="-40" rx="24" ry="7" fill="#72523c"/><path d="M-20 -38 Q0 -30 20 -38" stroke="#a77c54" stroke-width="1.5" fill="none"/>`,
 phone:`<rect x="-22" y="-60" width="44" height="76" rx="7" fill="#33444b" stroke="#9faaa9" stroke-width="2.5"/><rect x="-18" y="-54" width="36" height="60" rx="4" fill="#b9d9d3"/><path d="M-11 -42 H10 M-11 -29 H10 M-11 -16 H3" stroke="#64988f" stroke-width="3"/><circle cy="11" r="2" fill="#ccc"/>`,
 mango:`<path d="M-16 -38 Q18 -58 34 -26 Q39 13 0 23 Q-36 20 -30 -10Z" fill="#9daf59" stroke="#657e44" stroke-width="2.5"/><path d="M0 -38 Q6 -53 20 -56" stroke="#507044" stroke-width="3" fill="none"/>`,
};
export const GRIP_PROPS=Object.freeze(Object.keys(objects));
const dims={test:{x:15,y:-16,span:11},cup:{x:22,y:-10,span:10},phone:{x:22,y:-12,span:11},mango:{x:28,y:-8,span:10}};
export function bareProp(type){return objects[type]||'';}

// Frontal-view grip: used only when the actor is facing front. The object is
// presented toward camera and the fingers read as a balanced frontal hold,
// avoiding the accidental three-quarter / back-facing impression.
// V10: one mirrored anatomical grip, with a wrist bridge and prop-specific
// opposing thumb. Front view is balanced, not two artificial symmetric fists.
export function frontGripMarkup(pt,p,type,side=1,forearm=[0,-1]){
 if(!objects[type])throw Error('Unknown held prop '+type);
 const len=Math.max(.001,Math.hypot(...forearm)),vx=side*forearm[0]/len,vy=forearm[1]/len;
 const n=[-vy*8.5,vx*8.5],u=[vx*5,vy*5];
 const [w1,w2]=[[n[0]-u[0],n[1]-u[1]],[-n[0]-u[0],-n[1]-u[1]]].sort((a,b)=>a[0]-b[0]);
 const palm=skinContour(`M${xy(w1)} Q${num(w1[0]*.65-6)} ${num(w1[1]*.65-7)} -11 -12 Q-11 -22 -2 -23 Q11 -25 14 -13 Q16 -5 10 1 Q${num(w2[0]*.65+5)} ${num(w2[1]*.65-1)} ${xy(w2)}`,p);
 const finger=d=>`<path d="${d}" fill="${p.skin}" stroke="${p.shade}" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round"/>`;
 let prop='',digits='',contact='';
 if(type==='test'){
  contact='pinch';prop=`<g transform="translate(-10 -5) scale(.74)">${objects.test}</g>`;
  digits=finger('M10 -17 Q5 -24 -1 -22 L-12 -18 Q-16 -16 -14 -12 Q-12 -9 -6 -11 L1 -13 Q3 -7 -3 -6 L-10 -3 Q-13 -1 -11 3 Q-9 6 -4 4 L6 1 Q13 -2 14 -10 Q14 -15 10 -17Z')+crease('M1 -13 Q6 -11 8 -7 M-5 3 L0 1',p);
 }else if(type==='cup'){
  contact='handle';prop=`<g transform="translate(-28 3)">${objects.cup}</g>`;
  digits=finger('M9 -23 Q3 -29 -3 -25 Q-7 -23 -5 -19 L-1 -15 Q-10 -16 -10 -10 Q-10 -7 -5 -6 Q-9 -4 -6 0 Q-2 3 5 -2 Q13 -5 14 -14 Q14 -20 9 -23Z')+crease('M-1 -15 Q4 -14 7 -10 M-5 -6 Q0 -8 4 -7',p);
 }else if(type==='phone'){
  contact='edge';prop='<g transform="translate(-15 -7)"><rect x="-22" y="-60" width="44" height="76" rx="7" fill="#354752" stroke="#748791" stroke-width="2.5"/><rect x="-17" y="-55" width="15" height="18" rx="4" fill="#24343b"/><circle cx="-12" cy="-50" r="3.6" fill="#83a5b6"/><circle cx="-7" cy="-43" r="3.1" fill="#83a5b6"/><path d="M-16 9 H16" stroke="#758992" opacity=".5"/></g>';
  digits=finger('M11 -24 Q5 -29 -1 -25 Q-6 -23 -4 -19 Q-2 -16 3 -17 Q-5 -15 -5 -11 Q-5 -7 1 -8 Q-5 -5 -2 -1 Q0 2 6 -1 Q12 4 15 -2 Q19 -12 15 -20 Q14 -23 11 -24Z')+crease('M-3 -18 L4 -20 M-3 -9 L4 -11 M6 -1 Q9 -6 11 -8',p);
 }else{
  contact='cradle';prop=`<g transform="translate(-9 -23) scale(.86)">${objects.mango}</g>`;
  digits=finger('M-10 -3 Q-15 -7 -15 -13 Q-15 -17 -11 -17 Q-6 -15 -4 -8 Q0 -15 4 -13 Q8 -10 5 -5 Q10 -9 13 -6 Q16 -1 10 3 Q3 8 -7 5Z')+crease('M-4 -8 L-1 -5 M4 -5 L4 -1',p);
 }
 return `<g data-hand="grip" data-view-grip="front" data-grip-contact="${contact}" data-prop="${type}" transform="translate(${xy(pt)}) scale(${side} 1)">${palm}${prop}${digits}</g>`;
}

// V3: prop-specific contact silhouettes. Each hand has a cuff-aligned wrist
// bridge, a single metacarpal volume, and curved finger pads at contact points.
// Use the same wrist transform/owner as the limb; do not draw overlay hands.
export function gripMarkup(pt,forearm,p,type,side=1){
 if(!objects[type])throw Error('Unknown held prop '+type);
 const len=Math.max(.001,Math.hypot(...forearm));
 const vx=forearm[0]/len*side,vy=forearm[1]/len;
 const tilt=clamp(vx,-1,1)*(type==='cup'?3:9);
 const rad=-tilt*Math.PI/180, ux=vx*Math.cos(rad)-vy*Math.sin(rad),uy=vx*Math.sin(rad)+vy*Math.cos(rad);
 const center=[ux*12,uy*12], [cx,cy]=center;
 const normal=[-uy*8.5,ux*8.5];
 const w1=[normal[0]-ux*5,normal[1]-uy*5],w2=[-normal[0]-ux*5,-normal[1]-uy*5];
 const c1=[cx+normal[0],cy+normal[1]],c2=[cx-normal[0],cy-normal[1]];
 const bridge=skinContour(`M${xy(w1)} Q${xy(c1)} ${xy(c1)} Q${num(cx+ux*9)} ${num(cy+uy*9)} ${xy(c2)} Q${xy(c2)} ${xy(w2)}`,p);
 const outline=(d,extra='')=>`<path d="${d}" fill="${p.skin}" stroke="${p.shade}" stroke-width="1.35" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
 const seam=d=>`<path d="${d}" fill="none" stroke="${p.shade}" stroke-width=".85" opacity=".48" stroke-linecap="round"/>`;
 let ox=0,oy=0,face='';
 if(type==='test'){
  ox=-15;oy=-11;
  // Pinch the lower body, leave the result window completely visible.
  face=outline('M8 -13 Q1 -17 -6 -13 Q-12 -9 -9 -5 Q-6 -1 1 -3 L-3 0 Q-10 3 -6 7 Q-3 10 5 6 L2 9 Q-2 13 4 15 Q13 15 16 7 Q19 -3 12 -10Z')+seam('M-7 -4 Q0 -6 5 -8 M-3 7 Q2 5 6 3')+outline('M10 -4 Q4 -11 -1 -9 Q-6 -6 -1 -2 L7 5 Q13 10 16 4 Q17 0 10 -4Z');
 }else if(type==='phone'){
  ox=-22;oy=3;
  // Three curled fingertips emerge from the phone edge, thumb at lower corner.
  face=outline('M9 -18 Q2 -20 -5 -17 Q-10 -14 -7 -10 Q-3 -7 3 -9 Q-5 -6 -6 -2 Q-5 3 3 1 Q-4 5 -3 9 Q0 14 9 11 Q19 8 18 -4 Q18 -13 9 -18Z')+seam('M-5 -10 Q1 -11 6 -13 M-3 1 Q2 0 7 -3')+outline('M12 5 Q6 -1 1 1 Q-4 4 1 8 L8 14 Q14 18 18 12 Q19 8 12 5Z');
 }else if(type==='cup'){
  ox=-29;oy=17;
  // Handle-side curled fist: fingers occupy the handle opening, never the cup face.
  face=outline('M-4 -18 Q-13 -18 -14 -10 Q-14 -5 -9 -4 Q-15 0 -11 6 Q-7 12 3 10 Q13 9 14 0 Q14 -11 5 -16Z')+seam('M-12 -5 Q-7 -7 -2 -8 M-10 5 Q-4 2 1 2')+outline('M8 -14 Q2 -23 -4 -19 Q-8 -15 -2 -11 L5 -5 Q11 -1 14 -7 Q15 -11 8 -14Z');
 }else{
  ox=-18;oy=-17;
  // Broad cradle supports fruit from below, with tapered curled fingers.
  face=outline('M8 -4 Q3 -8 -2 -4 L-8 6 Q-13 12 -9 16 Q-5 18 0 12 Q-3 18 2 20 Q7 22 12 15 Q18 9 17 3 Q16 -2 8 -4Z')+seam('M-7 16 Q-2 11 1 7 M1 20 Q5 14 8 11')+outline('M10 1 Q5 -9 0 -9 Q-5 -7 -2 -2 L5 9 Q9 14 14 10 Q18 6 10 1Z');
 }
 const object=`<g transform="translate(${ox} ${oy})">${objects[type]}</g>`;
 return `<g data-hand="grip" data-prop="${type}" data-grip-contact="${type==='cup'?'handle':type==='test'?'pinch':type==='phone'?'edge':'cradle'}" transform="translate(${xy(pt)}) rotate(${num(side*tilt)}) scale(${side} 1)">${bridge}<g transform="translate(${xy(center)})">${object}${face}</g></g>`;
}
