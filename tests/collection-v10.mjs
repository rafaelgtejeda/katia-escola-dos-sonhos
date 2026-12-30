import assert from 'node:assert/strict';
import {collectionReady,stationaryTime,collectionMovement,collectionBlocked,collectionContext,COLLECTION_SETTLE_SECONDS} from '../web/collection.mjs';
import {advanceBenchGaze} from '../web/couple-animation.mjs';
import {journeyGoal,journeyStep} from '../web/journey.mjs';
import {makeWorld} from '../web/world.mjs';
import {DEFAULT} from '../web/model.mjs';
import {CITY_ROOMS} from '../web/city.mjs';
import {spatialCollision} from '../web/performance.mjs';
import {planWalk} from '../web/navigation.mjs';
let near={id:'paper',kind:'collect'},base={near,automatic:true,stationary:.16};
assert(collectionReady(base));assert(!collectionReady({...base,walking:true}));assert(!collectionReady({...base,moving:true}));assert(!collectionReady({...base,stationary:.05}));assert(!collectionReady({...base,automatic:false,holdNode:'plastic'}));assert(collectionReady({...base,automatic:false,holdNode:'paper'}));assert.equal(stationaryTime(.16,.05,true,false),0);
let bench={x:6.28,z:8.9,benchX:5.8,benchZ:8};let gaze={looking:false,elapsed:0};gaze=advanceBenchGaze(gaze,{x:6.3,z:8.8},bench,.15);assert(gaze.looking);gaze=advanceBenchGaze(gaze,{x:1,z:1},bench,.15);assert(!gaze.looking);
let s=DEFAULT(),scene=area=>makeWorld(s,area).nodes,goal=journeyGoal('gym');
for(const [area,id,final] of [['classroom','exit',false],['campus','city-gate',false],['city','gym',true]]) assert.deepEqual({id:journeyStep(goal,area,scene(area)).node.id,final:journeyStep(goal,area,scene(area)).final},{id,final});
goal=journeyGoal('classroom','lesson');for(const [area,id,final] of [['city-gym','city-exit',false],['city','city-return',false],['campus','classroom',false],['classroom','lesson',true]])assert.deepEqual({id:journeyStep(goal,area,scene(area)).node.id,final:journeyStep(goal,area,scene(area)).final},{id,final});
goal=journeyGoal('home');assert.equal(journeyStep(goal,'city-boutique',scene('city-boutique')).node.id,'city-exit');assert.equal(journeyStep(goal,'city',scene('city')).node.id,'home');
for(const [area,r] of Object.entries(CITY_ROOMS)){const w=makeWorld(s,area),solid=spatialCollision(w.blocks,w.bounds);for(const a of w.nodes)for(const b of w.nodes)if(a!==b)assert(planWalk(a,b,solid,w.bounds).length,area+' '+a.id+' → '+b.id)}
console.log('PASS: intentional collection, gaze, multi-scene journeys and room route clearance.');

// The movement predicate is shared by the player, the contextual HUD and feedback.
for(const intent of [{pathLength:1},{keys:{ArrowLeft:true,ArrowRight:true}},{joy:{x:.001,z:0}},{pointerActive:true},{velocity:{x:.04,z:0}}]){
 assert(collectionMovement(intent));
 const state={...base,moving:collectionMovement(intent)};
 assert(!collectionReady(state));assert(!collectionReady({...state,manual:true}));assert.equal(collectionContext(near,state),null);assert(collectionBlocked(state));
}
for(const blocked of [{walking:true},{modal:true},{paused:true},{encounter:true}]){
 assert(!collectionReady({...base,...blocked}));assert.equal(collectionContext(near,{...base,...blocked}),null);
}
assert(!collectionMovement({velocity:{x:.001,z:0}}));
assert.equal(collectionContext(near,{...base,stationary:.08}),null);
assert.equal(collectionContext(near,base),near);
assert.equal(collectionContext({kind:'enter'},{moving:true}).kind,'enter');
for(const hz of [12,30,60,120]){
 let steady=COLLECTION_SETTLE_SECONDS,awards=0;
 for(let i=0;i<hz*2;i++){const moving=collectionMovement({joy:{x:.005,z:0}});steady=stationaryTime(steady,1/hz,false,moving);if(collectionReady({...base,stationary:steady,moving}))awards++}
 assert.equal(awards,0);assert.equal(steady,0);
 for(let i=0;i<hz;i++)steady=stationaryTime(steady,1/hz,false,false);
 assert(collectionReady({...base,stationary:steady}));
}
console.log('PASS: slow joystick, braking, path, opposing keys, paused/modal/encounter, intentional collection HUD at 12/30/60/120 Hz.');
