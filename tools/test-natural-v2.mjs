import fs from 'node:fs';
import assert from 'node:assert/strict';
import {animationState,blocking} from '../src/animation/world.mjs';
import {cinematicFrame} from '../src/cinematic/render.mjs';
import {renderActor} from '../src/characters/rig.mjs';
const t=JSON.parse(fs.readFileSync('data/timeline.json'));
let bedFrames=0,dialogueFrames=0,profileFrames=0,heldBabyFrames=0;
for(let f=0;f<t.durationInFrames;f++){
 const s=animationState(t,f),id=s.shot.id;
 if(['S06','S07','S11'].includes(id)){
  const {b}=cinematicFrame(s);assert(b.night);
  for(const e of b.entries){assert.equal(e.p[1],.69);assert.equal(e.a.rotation??0,0);assert(e.p[0]>=-1.65&&e.p[0]<=1.65);assert(e.p[2]>=.18&&e.p[2]<=2.02);}
  if(id==='S06'||id==='S11'){assert(s.actors.every(a=>a.view==='side'&&a.facing===1));profileFrames++;}
  if(id==='S07'){assert(s.actors[0].view==='threequarter'&&s.actors[0].facing===1);assert(s.actors[1].view==='threequarter'&&s.actors[1].facing===-1);dialogueFrames++;}
  bedFrames++;
 }
 if(s.baby){const a=s.actors[s.baby.actor],svg=renderActor({...a,heldBaby:s.baby},'natural-cradle');assert(svg.indexOf('data-part="arm-0"')<svg.indexOf('data-bundle="infant"'));assert(svg.indexOf('data-bundle="infant"')<svg.indexOf('data-cradle="head"'));assert.equal((svg.match(/data-hand-owner=/g)||[]).length,2);heldBabyFrames++;}
}
const report={status:'PASS',bedFrames,profileFrames,dialogueFrames,heldBabyFrames,scope:'mattress anchor and consistent view, paired dialogue orientation, cradle arm-layer order. Not pixel-level collision or subjective naturalness certification.'};fs.writeFileSync('test-results-natural-v2.json',JSON.stringify(report,null,2));console.log(report);
