import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DEFAULT} from '../web/model.mjs';
import {validateSnapshot} from '../web/save-tools.mjs';
import {visitCity,enterCityRoom,cityState,workCredit} from '../web/city.mjs';
import {makeWorld,sleepingRafael} from '../web/world.mjs';
import {spatialCollision} from '../web/performance.mjs';
import {planWalk,segmentFree,canInteract} from '../web/navigation.mjs';
import {journeyGoal,journeyStep} from '../web/journey.mjs';
import {Mesh} from '../web/engine.mjs';
import {NIGHT,BED,rafaelRoutine,onBench,atHome,sampleRafaelRoute,rafaelWalkFrame,canSleep,wakeTarget,minutesUntilDawn,settleRest,sanitizeNight,rested,restFrame,REST_DURATION} from '../web/night-routine.mjs';
import {advanceClockMinute} from '../web/game-clock.mjs';
import {life} from '../web/life.mjs';
import {startReport} from '../web/management.mjs';
for(const [m,id] of [[0,'sleeping'],[359,'sleeping'],[360,'cityWalk'],[384,'cityWalk'],[385,'transit'],[395,'schoolWalk'],[419,'schoolWalk'],[420,'bench'],[1139,'bench'],[1140,'schoolWalk'],[1160,'transit'],[1170,'cityWalk'],[1194,'cityWalk'],[1195,'sleeping'],[1439,'sleeping']])assert.equal(rafaelRoutine(m).id,id);
for(let minute=0;minute<1440;minute++){const r=rafaelRoutine(minute);assert(r.progress>=0&&r.progress<=1)}
let state=DEFAULT();
for(const minute of [419,420,1139,1140,1195]){
 state.minutes=minute;const world=makeWorld(state,'campus',{coupleArt:true});
 assert.equal(world.rafaelBenchOccupied,onBench(minute));assert.equal(world.nodes.some(n=>n.id==='rafael'),onBench(minute));assert(world.romanceBench);
}
for(const [area,startId,endId] of [['campus',null,'city-gate'],['city','home','city-return']]){
 const world=makeWorld(state,area),solid=spatialCollision(world.blocks,world.bounds);
 const start=startId?world.nodes.find(n=>n.id===startId):{x:world.romanceBench.x,z:world.romanceBench.z+1.05},end=world.nodes.find(n=>n.id===endId);
 const path=planWalk(start,end,(x,z,r)=>solid(x,z,Math.max(r||.28,.36)),world.bounds),points=[start,...path];assert(path.length);
 for(let i=0;i<1000;i++){const q=sampleRafaelRoute(points,i/1000),r=sampleRafaelRoute(points,1-i/1000,true);assert(!solid(q.x,q.z));assert(Math.hypot(q.x-r.x,q.z-r.z)<.001)}
 for(let i=1;i<points.length;i++)assert(segmentFree(points[i-1],points[i],solid));
}
let home=makeWorld(state,'city-home'),bed=home.nodes.find(n=>n.id==='home-bed'),solid=spatialCollision(home.blocks,home.bounds);
assert(bed&&home.rafaelBed);assert.deepEqual({x:bed.x,z:bed.z},BED.approach);assert(!solid(bed.x,bed.z,.46));assert(planWalk({x:6,z:8.25},bed,solid,home.bounds).length);
assert(canInteract(bed,bed));assert.equal(journeyStep(journeyGoal('home','home-bed'),'city-home',home.nodes).node.id,'home-bed');
const mesh=new Mesh();sleepingRafael(mesh,BED,1);assert(mesh.data.length>0&&mesh.data.every(Number.isFinite));
for(let i=0;i<=20;i++)assert([0,1,2].includes(rafaelWalkFrame(i*.1)));
state=DEFAULT();state.cash=700;state.staff=['recycling'];state.minutes=660;life(state);startReport(state);for(let i=0;i<3;i++)workCredit(state);state.minutes=1220;
assert(!canSleep(state));assert(visitCity(state));assert(enterCityRoom(state,'city-home'));assert(canSleep(state));cityState(state).owned=['rose'];cityState(state).outfit='rose';
const target=wakeTarget(state),count=minutesUntilDawn(state);assert.deepEqual(target,{day:2,minutes:360});assert.equal(count,580);
let rollovers=0,earned=0;for(let i=0;i<count;i++){const e=advanceClockMinute(state);if(e.rollover)rollovers++;earned+=e.earned}
assert.equal(rollovers,1);assert.equal(earned,65);assert.equal(state.day,2);assert.equal(state.minutes,360);assert.equal(life(state).payDay,2);assert.equal(cityState(state).outfit,'rose');assert.equal(cityState(state).room,'city-home');assert(settleRest(state,target));assert(!settleRest(state,target));assert.equal(state.night.nights,1);assert(rested(state));
const restored=validateSnapshot(state);assert.equal(restored.night.nights,1);assert.equal(restored.night.lastRestDay,2);assert(rested(restored));restored.minutes=480;assert(!rested(restored));restored.minutes=30;assert(!canSleep(restored));
state=DEFAULT();assert(visitCity(state));assert(enterCityRoom(state,'city-home'));state.minutes=5;assert.deepEqual(wakeTarget(state),{day:1,minutes:360});assert.equal(minutesUntilDawn(state),355);assert(canSleep(state));assert(!settleRest(state,{day:1,minutes:5}));
state.night={lastRestDay:999,nights:-1};assert.deepEqual(sanitizeNight(state),{lastRestDay:1,nights:0});
let seen=new Set();for(let t=0;t<REST_DURATION;t+=.033)seen.add(restFrame(t).frame);assert.deepEqual([...seen],[6,7,8,9,10,11]);assert(restFrame(REST_DURATION+.001).done);
for(const name of ['rafael-walk-night-v10.webp','couple-night-v10.webp']){const file=readFileSync('web/assets/'+name);assert.equal(file.toString('ascii',8,12),'WEBP');assert(file.length>10000);assert(readFileSync('web/sw.js','utf8').includes('/assets/'+name))}
assert(readFileSync('web/sw.js','utf8').includes('/night-routine.mjs'));console.log('PASS: clock phases, empty bench, obstacle-free routes, bedroom interaction, single payroll/mission rollover, sleep persistence, no duplicate rest and approved animation atlas.')
