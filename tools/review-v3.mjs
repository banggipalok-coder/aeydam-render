import fs from 'node:fs';import {graphicsFrame} from '../src/graphics/render.mjs';
const t=JSON.parse(fs.readFileSync('data/timeline.json'));const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
const frames=new Set([...t.shots.map(s=>Math.floor((s.startFrame+s.endFrame-1)/2)),100,200,650,1250,730,810,1440,2020,400,430,463,500,527]);
for(const [a,b] of [[78,126],[180,222],[420,504],[1240,1280],[1430,1480]])for(let f=a;f<b;f+=3)frames.add(f);
for(const f of frames)fs.writeFileSync(`${out}/${f}.svg`,graphicsFrame(t,f));console.log(frames.size,'SVG sample frames');
