import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';
import {animationState} from '../src/animation/choreography.mjs';import {handWorld,dist} from '../src/characters/rig.mjs';import {graphicsFrame} from '../src/graphics/render.mjs';
const t=JSON.parse(fs.readFileSync('data/timeline.json'));let last=null,owners=[],frames=0,maxError=0,maxStep=0;let infantFrames=0;
for(let f=0;f<t.durationInFrames;f++){
 const s=animationState(t,f);if(!s.baby)continue;frames++;let b=s.baby,a=s.actors[b.actor];assert(b.targets.length===2);
 for(let i=0;i<2;i++){let err=dist(handWorld(a,i),b.targets[i]);maxError=Math.max(maxError,err);assert(err<.01,`bundle support ${f} ${err}`);}
 if(s.shot.id==='S23'){if(!owners.length||owners.at(-1).actor!==b.actor)owners.push({f,actor:b.actor});if(last)maxStep=Math.max(maxStep,dist(last,b.center));last=b.center;}
 if(f===s.shot.startFrame||f===s.shot.endFrame-1||f%11===0){let svg=graphicsFrame(t,f);assert.equal((svg.match(/data-bundle="infant"/g)||[]).length,1,`single infant ${f}`);assert.equal((svg.match(/data-cradle=/g)||[]).length,2,`two support hands ${f}`);infantFrames++;}
}
assert.deepEqual(owners.map(o=>o.actor),[2,0]);assert(maxStep<10,'bundle transfer discontinuity');assert.equal(frames,590);
let report={status:'PASS',frames:t.durationInFrames,heldBabyFrames:frames,supportContacts:frames*2,maxSupportErrorStagePx:maxError,handoverOwnerChanges:owners,maxHandoverCenterDisplacementPerFrame:maxStep,svgInfantSamples:infantFrames,voiceSHA256:crypto.createHash('sha256').update(fs.readFileSync('public/audio/voice-original.wav')).digest('hex'),scope:'Checks authored 2D contact anchors, single baby, owner transfer, not hand mesh/collision or naturalness.'};assert.equal(report.voiceSHA256,t.voiceSha256);fs.writeFileSync('test-results-v5.json',JSON.stringify(report,null,2));console.log(report);
