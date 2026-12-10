import fs from 'node:fs';import path from 'node:path';import {graphicsFrame} from '../src/graphics/render.mjs';
const t=JSON.parse(fs.readFileSync('data/timeline.json'));const dir=process.argv[2];const mode=process.argv[3]||'stills';fs.mkdirSync(dir,{recursive:true});
let list=mode==='full'?Array.from({length:433},(_,i)=>i*6):mode==='motion'?[...Array.from({length:64},(_,i)=>400+i*2),...Array.from({length:92},(_,i)=>1794+i*2),...Array.from({length:51},(_,i)=>2128+i*2)]:[...new Set([...t.shots.map(s=>Math.floor((s.startFrame+s.endFrame-1)/2)),100,200,349,420,463,500,565,650,806,1923,1924,1950,2020,2178,2220,2306])];
for(let f of list)fs.writeFileSync(path.join(dir,`${f}.svg`),graphicsFrame(t,f));console.log(mode,list.length);
