import assert from 'node:assert/strict';
import {DEFAULT,loadGame,saveGame} from '../web/model.mjs';
import {CITY_RULES,CITY_SPAWN,CITY_ROOMS,visitCity,enterCityRoom,exitCityRoom,workCredit,settlePersonalSalary,cityTrain,salaryStatus} from '../web/city.mjs';
import {WORKOUTS,startWorkout,advanceWorkout,workoutFrame,workoutPhase,cancelWorkout} from '../web/workout.mjs';
import {journeyGoal,journeyStep} from '../web/journey.mjs';
import {makeWorld} from '../web/world.mjs';
import {spatialCollision} from '../web/performance.mjs';
import {planWalk,segmentFree} from '../web/navigation.mjs';
import {mapHTML} from '../web/local-map.mjs';
import {personalMissionFocus,claimMission,pinMission,journal} from '../web/mission-engine.mjs';
const state=DEFAULT(),city=makeWorld(state,'city'),solid=spatialCollision(city.blocks,city.bounds);
const crossing=x=>Math.abs(x-6.5)<1.45||Math.abs(x-20)<1.45;
for(let x=.7;x<25.3;x+=.2)if(!crossing(x))assert(solid(x,11.55,.05),'unsafe crossing '+x);
for(const x of [6.5,20])assert(segmentFree({x,z:9.05},{x,z:14.05},solid));
for(const a of city.nodes)for(const b of city.nodes){if(a===b)continue;const path=planWalk(a,b,solid,city.bounds);assert(path.length,a.id+'->'+b.id);let p=a;for(const q of path){assert(segmentFree(p,q,solid));p=q}}
const map=mapHTML(city,CITY_SPAWN,state,()=>1);assert.equal((map.match(/plan-crosswalk"/g)||[]).length,2);assert(map.includes('plan-road'));assert(map.includes('Faixa de pedestres'));
for(const campus of ['municipal','jardim'])for(const [id,station,room] of [['boutique','boutique-counter','city-boutique'],['gym','gym-cardio','city-gym'],['home','home-wardrobe','city-home']]){
 const src={...state,campus},goal=journeyGoal(id,station),route=[['classroom','exit',false],['campus','city-gate',false],['city',id,false],[room,station,true]];
 for(const [scene,node,final] of route){const step=journeyStep(goal,scene,makeWorld(src,scene).nodes);assert.equal(step?.node.id,node);assert.equal(step?.final,final)}
 const other=id==='gym'?'city-home':'city-gym';assert.equal(journeyStep(goal,other,makeWorld(src,other).nodes).node.id,'city-exit');
}
const gym=makeWorld(state,'city-gym'),gymSolid=spatialCollision(gym.blocks,gym.bounds);
assert(!startWorkout('__proto__',{x:1,z:1}));
for(const id of Object.keys(WORKOUTS))for(const hz of [12,30,60,120]){
 const spec=WORKOUTS[id],node=gym.nodes.find(n=>n.id===spec.station);assert.deepEqual({x:node.x,z:node.z},spec.safe);assert(!gymSolid(node.x,node.z,.46));
 assert(planWalk(CITY_ROOMS['city-gym'].spawn,node,gymSolid,gym.bounds).length);
 const run=startWorkout(id,{...node}),phases=new Set();let complete=false,f;
 for(let i=0;i<hz*12&&!complete;i++){complete=advanceWorkout(run,1/hz);f=workoutFrame(run);phases.add(f.phase);assert(f.height>=0&&f.height<=spec.height);assert(f.scale>=.9&&f.scale<=1)}
 assert(complete&&run.completed&&!run.cancelled);assert.deepEqual(f.player,spec.safe);assert(phases.has('exercise'));assert(phases.has('dismount'));assert(!cancelWorkout(run));
 for(const moment of [.2,1.2,2.8]){const interrupted=startWorkout(id,node);for(let t=0;t<moment;t+=1/hz)advanceWorkout(interrupted,1/hz);assert(cancelWorkout(interrupted));for(let i=0;i<hz*4&&workoutPhase(interrupted)!=='done';i++)advanceWorkout(interrupted,1/hz);assert.equal(workoutPhase(interrupted),'done');assert(!interrupted.completed);assert.deepEqual(workoutFrame(interrupted).player,spec.safe)}
}
state.minutes=100;assert.equal(salaryStatus(state).phase,'before');state.minutes=600;assert.equal(salaryStatus(state).phase,'working');
for(let i=0;i<CITY_RULES.workGoal;i++)assert(workCredit(state));assert.equal(salaryStatus(state).phase,'earned');
state.minutes=CITY_RULES.shiftEnd;assert.equal(settlePersonalSalary(state),65);assert.equal(salaryStatus(state).phase,'paid');assert(!settlePersonalSalary(state));const cash=state.cash;
assert(visitCity(state));assert.equal(personalMissionFocus(state).id,'city:first-visit');assert(pinMission(state,'style:first-outfit'));assert.equal(personalMissionFocus(state).id,'style:first-outfit');
const schoolPin=journal(state).find(m=>!m.personal);assert(pinMission(state,schoolPin.id));assert(personalMissionFocus(state).personal);assert.equal(state.missions.pinned,schoolPin.id);
assert.equal(claimMission(state,'city:first-visit').personalCash,25);
assert(enterCityRoom(state,'city-gym'));const balance=state.city.balance;const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
state.city.position={...WORKOUTS.cardio.safe};assert(saveGame(state,storage));const restored=loadGame(storage);
assert.equal(restored.city.balance,balance);assert.equal(restored.city.training,0);assert.deepEqual(restored.city.position,WORKOUTS.cardio.safe);
assert(cityTrain(restored));assert.equal(restored.city.balance,balance-CITY_RULES.gymCost);assert(!cityTrain(restored));assert.equal(restored.cash,cash);assert(exitCityRoom(restored));assert(!cityTrain(restored));
const closed=DEFAULT();closed.minutes=CITY_RULES.shiftEnd;assert.equal(salaryStatus(closed).phase,'closed');
console.log('PASS: pedestrian-only crossings, connected city and indoor routes, city mission focus, 2 animated workouts at 12/30/60/120 Hz, cancellation and safe save, one-time salary and training charges.');
