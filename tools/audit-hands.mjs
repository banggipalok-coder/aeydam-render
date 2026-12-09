import fs from 'node:fs';
import {animationState,animatedSVG,crowd} from '../src/animation/world.mjs';
import {graphicsFrame} from '../src/graphics/render.mjs';
const t=JSON.parse(fs.readFileSync('data/timeline.json'));
let bad=[],checked=0,maxHands=0;
for(let f=0;f<t.durationInFrames;f+=3){
 const s=animationState(t,f);
 const svg=animatedSVG(s);
 const hands=(svg.match(/data-hand=/g)||[]).length;
 const actors=(svg.match(/data-cast=/g)||[]).length;
 checked++;maxHands=Math.max(maxHands,hands);
 // exactly 2 hands per rendered actor (rig or prop-overlay or baby-overlay)
 if(hands!==actors*2) bad.push({f,shot:s.shot.id,hands,actors,expected:actors*2});
}
console.log({checked,maxHands,badCount:bad.length,bad:bad.slice(0,20)});
