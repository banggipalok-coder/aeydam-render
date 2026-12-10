import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {renderActor,actorState} from '../src/characters/rig.mjs';
import {GRIP_PROPS,gripMarkup,handMarkup,poseShape} from '../src/characters/hands.mjs';
import {animationState,blocking,crowd} from '../src/animation/world.mjs';
import {cinematicFrame} from '../src/cinematic/render.mjs';
import {graphicsFrame} from '../src/graphics/render.mjs';
const t=JSON.parse(fs.readFileSync('data/timeline.json'));
const count=(s,re)=>(s.match(re)||[]).length;
let actorFrames=0,grips=0,logoChecks=0,handChecks=0,renderSamples=0,povSamples=0,transitions=0;
const gripKinds=new Set(),viewChecks=new Set();
function audit(a,id){
 const svg=renderActor(a,id);
 assert(!/NaN|Infinity|undefined/.test(svg));
 assert.equal(count(svg,/data-hand="(?:grip|rig)"/g),2,`two hands: ${id}`);
 for(let i=0;i<2;i++){
  const marker=`<g data-hand-owner="${i}">`;
  assert.equal(svg.split(marker).length-1,1,`one owner ${id}/${i}`);
  // Direct child of each unique hand owner uses this exact IK wrist.
  const rest=svg.split(marker)[1];
  const tag=rest.slice(0,rest.indexOf('>'));
  const coords=tag.match(/transform="translate\(([-\d.]+) ([-\d.]+)\)/);
  assert(coords,`${id} no wrist transform`);
  assert(Math.hypot(+coords[1]-a.arms[i].end[0],+coords[2]-a.arms[i].end[1])<.002,`${id} wrist detached`);
  const holding=a.prop?.hand===i&&GRIP_PROPS.includes(a.prop.type);
  assert(tag.includes(`data-hand="${holding?'grip':'rig'}"`));
  if(holding){assert(tag.includes(`data-prop="${a.prop.type}"`));gripKinds.add(a.prop.type);grips++;}
  handChecks++;
 }
 assert.equal(count(svg,/data-logo=/g),a.cast==='adam'&&a.view==='front'?1:0,`logo ${id}`);
 for(const part of ['head','torso','arm-0','arm-1','leg-0','leg-1'])assert.equal(svg.split(`data-part="${part}"`).length-1,1);
 viewChecks.add(a.view);logoChecks++;actorFrames++;
}
for(let f=0;f<t.durationInFrames;f++){
 const s=animationState(t,f),{b,c}=cinematicFrame(s),ext=crowd(s,c);
 b.entries.forEach((e,i)=>audit({...e.a,heldBaby:s.baby?.actor===i?s.baby:null},`main-${i}`));
 ext.forEach((e,i)=>audit(e.a,`extra-${i}`));
 transitions+=s.actors.reduce((n,a)=>n+(a.handBlend||[]).filter(Boolean).length,0);
 if(f%83===0||f===s.shot.startFrame||f===s.shot.endFrame-1||f===Math.floor((s.shot.startFrame+s.shot.endFrame)/2)){
  const svg=graphicsFrame(t,f);assert.equal(svg,graphicsFrame(t,f));assert(!/NaN|Infinity|undefined/.test(svg));
  const actors=count(svg,/data-cast=/g),hands=count(svg,/data-hand="(?:grip|rig)"/g),owners=count(svg,/data-hand-owner=/g);
  const pov=svg.includes('id="p06-pov-sandal"');
  assert.equal(hands,pov?2:actors*2);assert.equal(owners,hands);
  if(pov){assert.equal(actors,0);povSamples++;}renderSamples++;
 }
}
// All turnarounds, including back (not authored in the episode) and mirror.
for(const view of ['front','threequarter','side','back'])for(const facing of [-1,1])audit(actorState({cast:'adam',x:0,y:0,scale:1,view,facing,month:7}),`turn-${view}-${facing===1?'r':'l'}`);
for(const type of GRIP_PROPS)for(const side of [-1,1])for(let i=0;i<=20;i++){const x=gripMarkup([10,20],[side*-60,i-10],{skin:'#ffc7a0',shade:'#d58d70'},type,side);assert.equal(count(x,/data-hand=/g),1);assert(!/NaN|Infinity|undefined/.test(x));}
assert.deepEqual(poseShape('grip',{from:'open',t:0}),poseShape('open'));assert.deepEqual(poseShape('grip',{from:'open',t:1}),poseShape('grip'));
const report={status:'PASS',frames:t.durationInFrames,actorFramesIncluding8Turnarounds:actorFrames,uniqueHandOwners:handChecks,gripFrames:grips,gripKinds:[...gripKinds],logoChecks,views:[...viewChecks],gestureBlendSamples:transitions,renderedSvgStateSamples:renderSamples,povSamples,sourceAudioSha256:crypto.createHash('sha256').update(fs.readFileSync('public/audio/voice-original.wav')).digest('hex'),scope:'Ownership, exact 2D wrist origin, logo visibility, numeric validity and deterministic SVG. Not a pixel collision audit or full Remotion render.'};
assert.equal(report.sourceAudioSha256,t.voiceSha256);fs.writeFileSync('test-results-rig-repair.json',JSON.stringify(report,null,2));console.log(report);
