// Authored, frame-pure 2D action accents, independent of captions and HUD.
// No flashing full-screen, no duplicated hands, no effects on the emotional climax.
const clamp=x=>Math.max(0,Math.min(1,x)), n=x=>Number(x.toFixed(2));
const pulse=(p,c,w)=>Math.exp(-Math.pow((p-c)/w,2));
const fade=(p)=>Math.sin(Math.PI*clamp(p))**2;
function marks(x,y,a,color,turn=0){return `<g transform="translate(${n(x)} ${n(y)}) rotate(${turn})" opacity="${n(a)}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"><path d="M-25 -24L-51 -52 M1 -38L-4 -79 M26 -24L54 -54"/></g>`;}
function streaks(p,amp){return `<g opacity="${n(amp)}" stroke="#fdf6de" stroke-width="5" stroke-linecap="round">${Array.from({length:12},(_,i)=>{let side=i%2?-1:1,x=side===1?15:1065,y=210+(i*143+p*300)%1120;return `<path d="M${x} ${n(y)}l${side*(45+(i%4)*24)} ${n(-10+8*(i%3))}"/>`;}).join('')}</g>`;}
function motes(p,color,a){return `<g fill="${color}" opacity="${n(a)}">${Array.from({length:16},(_,i)=>{let x=35+((i*137.5+p*35)%1000),y=200+((i*211-p*85+1400)%1100),r=2.5+i%4;return `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" opacity="${n(.25+.5*Math.sin(i+p*5)**2)}"/>`;}).join('')}</g>`;}
function steam(x,y,p){return `<g fill="none" stroke="#fff7e3" stroke-width="5" stroke-linecap="round">${Array.from({length:3},(_,i)=>{let q=(p+i/3)%1,xx=x+(i-1)*22,yy=y-q*65;return `<path opacity="${n(.45*Math.sin(Math.PI*q))}" d="M${n(xx)} ${n(yy)}q-16 -15 0 -30t0 -33"/>`;}).join('')}</g>`;}
function sweat(x,y,a){return `<g opacity="${n(a)}" fill="#76c6e8"><path d="M${n(x)} ${n(y)}q-18 23 -4 38q14 15 27 -1q10 -13 -23 -37Z"/><path d="M${n(x+28)} ${n(y+18)}q-11 15 -2 25q9 9 17 -1q8 -10 -15 -24Z"/></g>`;}
function burst(x,y,a,color){return `<g transform="translate(${n(x)} ${n(y)})" opacity="${n(a)}" stroke="${color}" stroke-width="6" stroke-linecap="round" fill="none"><path d="M0 -44L0 -78 M31 -31L56 -56 M44 0L78 0 M31 31L56 56 M0 44L0 78 M-31 31L-56 56 M-44 0L-78 0 M-31 -31L-56 -56"/></g>`;}
export function actionFX(s,cf){const p=s.phase,id=s.shot.id;let out='';const e=cf.b.entries[0],f=cf.f;
 const anchor=e?[clamp(((e.x-f.x)*f.zoom+540)/1080)*1080,clamp(((e.y-e.k*e.a.scale*520-f.y)*f.zoom+960)/1920)*1920]:[540,600];
 // Keep accents to edges near the action, away from eyes and subtitles.
 const x=anchor[0]<540?Math.min(985,anchor[0]+340):Math.max(95,anchor[0]-340),y=Math.max(240,Math.min(1080,anchor[1]+25));
 if(id==='S01'||id==='S02')out+=marks(x,y,.9*pulse(p,.32,.22),'#ffc749',anchor[0]<540?25:-25);
 if(id==='S03'){
   out+=motes(p,'#fff4d3',.16*fade(p));
   // steam follows the actual held cup instead of a fixed point in the viewport
   const a=e?.a;if(a?.prop?.type==='cup'){
     const w=a.arms[a.prop.hand].end,k=e.k*a.scale;
     const sx=((e.x+w[0]*k*a.facing-f.x)*f.zoom+540),sy=((e.y+w[1]*k-f.y)*f.zoom+960);
     out+=steam(sx+(a.prop.hand===0?28:-28)*a.facing*k*f.zoom,sy-37*k*f.zoom,p*2.2);
   }
 }
 if(id==='S10')out+=marks(x,y,.54*pulse(p,.4,.19),'#ffe09a',25);
 if(id==='S19')out+=motes(p,'#fff4b2',.19*fade(p));
 if(id==='S04'||id==='S05')out+=sweat(Math.max(120,Math.min(960,anchor[0]+(anchor[0]<540?180:-180))),Math.max(280,anchor[1]-30),.62*fade(p));
 if(id==='S04')out+=streaks(p,.64*fade(p));
 if(id==='S05'){let a=.8*pulse(p,.39,.25);out+=`<g fill="#65bada" opacity="${n(a)}" transform="translate(${n(x)} ${n(y+95)})"><path d="M0 -21Q-18 2 -11 13Q0 25 11 13Q18 2 0 -21Z"/><path transform="translate(29 29) scale(.57)" d="M0 -21Q-18 2 -11 13Q0 25 11 13Q18 2 0 -21Z"/></g>`;}
 if(id==='S06'||id==='S11')out+=motes(p,'#cbd9ff',.16*fade(p));
 if(id==='S07'||id==='S10'||id==='S12')out+=marks(x,y,.75*pulse(p,.55,.23),id==='S07'?'#eab9f4':'#ff9a68',anchor[0]<540?35:-35);
 if(id==='S08'||id==='S14')out+=motes(p,'#ffe5a2',.26*fade(p));
 if(id==='S15'||id==='S16')out+=motes(p,'#fcd990',.16*fade(p));
 if(id==='S17')out+=marks(x,y,.76*pulse(p,.35,.23),'#76e6b9',-25);
 if(id==='S23'||id==='S24')out+=motes(p,'#fff0b5',.12*fade(p));
 if(id==='S18'||id==='S19')out+=streaks(p,.19*fade(p));
 if(id==='S20')out+=marks(x,y,.64*pulse(p,.50,.27),'#ff977f',15);
 if(id==='S25'||id==='S26')out+=motes(p,'#ffdfa3',.25*fade(p));
 return `<g data-fx="action-v3" pointer-events="none">${out}</g>`;
}

