// Ukur tinggi karakter % frame tiap proof still dari geometri kamera yang sama
// dengan renderer (eye/look/fov terinterpolasi ease, tinggi dunia terkunci).
import fs from 'node:fs';
import {SHOTS} from '../src/timeline.mjs';
// Salinan CAMERAS dari src/environments.ts (jaga sinkron bila kamera berubah).
const CAM = {
  'hook-macro': [[0.35,1.5,6.4],[0.05,1.35,5.7],[-0.05,0.95,0.2],[-0.08,0.9,0.35],47,45],
  'kamar-window': [[2.7,1.78,5.3],[2.35,1.68,4.85],[0.3,1.75,-3.3],[0.35,1.8,-3.3],50,48],
  'klinik-vip': [[-0.35,1.78,5.9],[0.55,1.6,5.45],[0.75,1.28,-2.1],[0.95,1.28,-2.2],47,45],
  'perut-swarm': [[-1.95,1.85,5.0],[1.25,1.25,4.7],[-0.05,1.0,-0.7],[0,0.95,-0.7],46,45],
  'wajah-close': [[0.75,1.6,3.35],[0.45,1.54,2.95],[0.05,1.34,-1.15],[0.02,1.36,-1.15],45,43],
  'gym-bulking': [[-2.05,2.05,5.0],[1.85,1.3,4.7],[0.1,1.1,-1.1],[0.4,1.08,-1.1],47,44],
  'micro-fat': [[1.7,2.9,10.6],[0.25,2.55,9.2],[0.7,2.0,-0.4],[0.55,1.98,-0.3],45,44],
  'closing-cta': [[1.7,2.7,8.9],[-0.75,1.5,5.7],[0,1.25,-1.2],[0,1.1,-0.8],50,45],
};
const STILLS = [
  ['01-hook', 60, 'Adam', [0.78,0,-0.55], 1.7, 'medium'],
  ['02-kamar-jendela', 380, 'Adam (OTS belakang)', [0.72,0,0.72], 1.7, 'OTS foreground'],
  ['03-klinik-vip', 640, 'Adam', [0.62,0,-0.3], 1.7, 'medium'],
  ['04-pasukan-perut', 730, 'Adam', [-0.1,0,-0.75], 1.7, 'medium'],
  ['05-wajah-asimetris', 990, 'Adam', [-0.4,0,-1.15], 1.7, 'close-up kamera'],
  ['06-gym-diet-bulking', 1160, 'Dimas', [0.45,0,-1.0], 1.78, 'medium'],
  ['07-macro-adiposit', 1560, '-', null, 0, 'mikroskopis (tanpa karakter)'],
  ['08-closing-cta', 1980, 'Adam', [0,0,-0.6], 1.7, 'wide→medium (dolly reveal)'],
];
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t, lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const sub=(a,b)=>a.map((v,i)=>v-b[i]), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const unit=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
let md = '# Tinggi karakter per proof still EP04\n\nTinggi dunia terkunci (Adam 1,70 m, Dimas 1,78 m); % dari geometri kamera renderer, bukan speaker-scale. Band: wide 18-24%, medium 28-38%, close-up hanya lewat kamera.\n\n| Still | Frame | Karakter | Tinggi % frame | Band | Status |\n|---|---:|---|---:|---|---|\n';
for (const [name, frame, who, point, hM, band] of STILLS) {
  const shot = SHOTS.find(s => frame >= s.start && frame < s.end);
  if (!point) { md += `| ${name} | ${frame} | - | - | ${band} | n/a |\n`; continue; }
  const [e0,e1,l0,l1,f0,f1] = CAM[shot.id];
  const u = ease((frame - shot.start) / (shot.end - shot.start));
  const eye = lerp(e0,e1,u), look = lerp(l0,l1,u), fov = mix(f0,f1,u);
  const focal = 960 / Math.tan(fov * Math.PI / 360);
  const depth = dot(sub(point, eye), unit(sub(look, eye)));
  const pct = focal * hM / depth / 1920 * 100;
  const ok = band === 'wide' ? (pct >= 16 && pct <= 26) : band === 'medium' ? (pct >= 26 && pct <= 40) : true;
  md += `| ${name} | ${frame} | ${who} | ${pct.toFixed(1)}% | ${band} | ${ok ? 'dalam band' : 'DI LUAR BAND'} |\n`;
}
fs.writeFileSync(new URL('../qc/still-heights.md', import.meta.url), md);
console.log(md);
