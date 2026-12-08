// One mouth coordinate system, one consistent silhouette topology.
// Width, upper lip, lower lip, corner lift, teeth height, tongue amount, closed smile.
export const VISEMES={
 REST:[25,0,0,5,0,0,1], MBP:[20,0,0,0,0,0,0],
 A:[24,7,20,0,4,0.85,0], E:[25,5,11,3,3.5,0.3,0],
 I:[27,3,7,3,2,0,0], O:[12,10,16,0,0,0.35,0],
 U:[8,6,9,0,0,0,0], FV:[20,4,5,1,4.5,0,0],
 L:[20,5,13,2,3.5,1,0], C:[18,3,8,0,1.7,0.15,0]
};
export const labels={REST:'Diam / senyum',MBP:'M · B · P',A:'A',E:'E / pepet',I:'I',O:'O',U:'U',FV:'F · V',L:'L',C:'Konsonan umum'};
export function phonemeToViseme(p){
 if(!p||p.startsWith('_'))return 'REST';
 if(/^[mbp]/.test(p))return 'MBP'; if(/^[fv]/.test(p))return 'FV';
 if(/^l/.test(p))return 'L'; if(/^[aA]/.test(p))return 'A';
 if(/^[eE@3]/.test(p))return 'E'; if(/^[iIjy]/.test(p))return 'I';
 if(/^[oO]/.test(p))return 'O'; if(/^[uUw]/.test(p))return 'U'; return 'C';
}
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const clamp=t=>Math.max(0,Math.min(1,t));
// Preserve closures during M/B/P. Crossfade only at short cue edges, not over the whole phoneme.
export function poseAt(ms,cues){
 let i=0;while(i+1<cues.length&&cues[i+1].ms<=ms)i++;
 const a=cues[i], b=cues[i+1]; if(!a||ms<a.ms)return VISEMES.REST;
 if(!b)return VISEMES[a.viseme];
 const window=Math.min(42,(b.ms-a.ms)*.3);const t=window>0?smooth(clamp((ms-(b.ms-window))/window)):0;
 return VISEMES[a.viseme].map((x,j)=>mix(x,VISEMES[b.viseme][j],t));
}
export function mouthMarkup(p){
 const [w,up,down,lift,teeth,tongue,smile]=p, x=215,y=270;
 const fmt=v=>Number(v.toFixed(3)); const n=fmt;
 const d=`M${n(x-w)} ${n(y-lift)} C${n(x-w*.55)} ${n(y-up)} ${n(x+w*.55)} ${n(y-up)} ${n(x+w)} ${n(y-lift)} C${n(x+w*.72)} ${n(y+down)} ${n(x-w*.72)} ${n(y+down)} ${n(x-w)} ${n(y-lift)}Z`;
 const closed=`<path d="M${n(x-w)} ${n(y-lift)} Q${x} ${n(y+12*smile)} ${n(x+w)} ${n(y-lift)}" fill="none" stroke="#74392e" stroke-width="3.6" stroke-linecap="round"/>`;
 const openAlpha=clamp((up+down)/5);
 const lip=`<g opacity="${n(openAlpha)}"><path d="${d}" fill="#71352f" stroke="#74392e" stroke-width="1.4" stroke-linejoin="round"/><clipPath id="viseme-clip"><path d="${d}"/></clipPath><g clip-path="url(#viseme-clip)"><path d="M${n(x-w)} ${n(y-up-4)} H${n(x+w)} V${n(y-up+teeth+1)} Q${x} ${n(y-up+teeth+3)} ${n(x-w)} ${n(y-up+teeth+1)}Z" fill="#fff8ed" opacity="${n(clamp(teeth/2))}"/><ellipse cx="${x}" cy="${n(y+down*.76+4)}" rx="${n(w*.65)}" ry="${n(5+down*.20)}" fill="#ef8c81" opacity="${n(tongue)}"/></g></g>`;
 return `<g id="mouth" data-pivot="215 270">${lip}<g opacity="${n(1-openAlpha)}">${closed}</g></g>`;
}
// Target precisely the mouth group in the approved front artwork; no raster crops.
export function renderMouth(master,pose){
 const match=/<g\b[^>]*\bid=["']mouth["'][^>]*>/.exec(master);
 if(!match)throw Error('Expected AEYDAM front master mouth group');
 const a=match.index, tags=/<\/?g\b[^>]*>/g;tags.lastIndex=a;let depth=0,tag,b=-1;
 while((tag=tags.exec(master))){if(tag[0].startsWith('</'))depth--;else if(!tag[0].endsWith('/>'))depth++;if(depth===0){b=tags.lastIndex;break;}}
 if(b<0)throw Error('Unclosed mouth group');
 return master.slice(0,a)+mouthMarkup(pose)+master.slice(b);
}
export function renderSpeech(master,cues,frame,fps=30,expression='neutral'){let p=[...poseAt(frame*1000/fps,cues)];if(['worried','confused','serious','sad','surprised'].includes(expression)){p[3]=Math.min(p[3],0)-2.8;p[6]=-.42;p[0]*=.79;p[1]*=.87;p[2]*=.91;if(p[1]+p[2]<1)p[0]*=.82;}return renderMouth(master,p);}
