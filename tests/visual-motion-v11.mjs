import assert from 'node:assert/strict';
import {sampleSprite,spriteSampleAxis,samplePreparedSprite} from '../web/render-stability.mjs';
import {Renderer,SoftwareRenderer} from '../web/engine.mjs';
import {sampleActorPose} from '../web/animation.mjs';
import {beginEncounter,stepEncounter,encounterApproach} from '../web/couple-animation.mjs';
import {recreationPlan,activityOf} from '../web/npc-activities.mjs';
import {DEFAULT} from '../web/model.mjs';
import {makeWorld} from '../web/world.mjs';
import {periodAt} from '../web/school.mjs';
let seed=11;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const atlas=Uint8ClampedArray.from({length:37*31*4},(_,i)=>i%4===3&&i%7===0?0:Math.floor(rand()*256));
for(let i=0;i<20000;i++){
 const x=rand()*45-3,y=rand()*39-3;
 assert.deepEqual(samplePreparedSprite(atlas,37,spriteSampleAxis(x,2,34),spriteSampleAxis(y,1,29),[]),sampleSprite(atlas,37,x,y,2,1,34,29,[]));
}
// A complete offscreen GPU sprite must neither compile shaders nor upload a texture.
Renderer.prototype.drawSprite.call({width:100,height:100,project:(x,y,z)=>({x:900,y:20-y,depth:z})},{x:0,z:0,height:2,image:{complete:true,naturalWidth:64,naturalHeight:64}});
let pose=sampleActorPose({angle:Math.PI-.1,gait:.95},{angle:-Math.PI+.1,gait:.05},.5);
assert(Math.abs(pose.angle-Math.PI)<1e-9);assert(pose.gait<1e-9||pose.gait>1-1e-9);
assert.deepEqual(sampleActorPose({angle:1,gait:.25},{angle:1,gait:.25},.5),{angle:1,gait:.25});
for(const hz of [12,30,60,120]){
 const state=beginEncounter({x:1,z:2},{x:1.7,z:2.4});let p=state.from,distance=0,walks=0;
 while(state.elapsed<.42){stepEncounter(state,1/hz);const n=encounterApproach(state,p);p=n.position;distance+=n.distance;walks+=Number(n.walking)}
 assert(Math.hypot(p.x-state.to.x,p.z-state.to.z)<1e-9);assert(Math.abs(distance-Math.hypot(.7,.4))<1e-9);assert(walks>0);
 const blocked=encounterApproach(state,state.from,()=>false);assert.deepEqual(blocked.position,state.from);assert.equal(blocked.distance,0);
}
const s={...DEFAULT(),level:20,built:['court','garden','library'],day:1};for(let i=0;i<1440;i++)if(periodAt(i).id==='break'){s.minutes=i;break}
const w=makeWorld(s,'campus'),n={id:'student1',home:{x:9,z:12}};
const plans=Array.from({length:3},(_,round)=>recreationPlan({...n,recreationRound:round},s,w)[0]);
assert.equal(new Set(plans.map(p=>p.activity==='chat'?'social':p.node.id)).size,3);
assert(plans.some(p=>p.activity==='ball'));assert(plans.some(p=>p.node.id==='npc-playground'));
console.log('PASS: 20,000 exact prepared RGBA samples, GPU offscreen culling, circular gait, bench anchor at four rates, varied recreation');
