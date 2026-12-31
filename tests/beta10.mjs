import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GAME_VERSION,isNewerVersion} from '../web/version.mjs';
import {DEFAULT,saveGame,loadGame} from '../web/model.mjs';
import {visitCity,enterCityRoom,cityTrain,CITY_RULES} from '../web/city.mjs';
import {WORKOUTS,startWorkout,advanceWorkout,workoutFrame,cancelWorkout,settleWorkout} from '../web/workout.mjs';
assert(isNewerVersion('10.0.0-beta.10','10.0.0-beta.9'));
assert(isNewerVersion(GAME_VERSION,'10.0.0-beta.10'));
assert(isNewerVersion('10.0.0','10.0.0-beta.10'));
assert(isNewerVersion('10.0.0-rc.1','10.0.0-beta.10'));
assert(isNewerVersion('9.2.1','9.2.0'));
for(const v of [null,42,'','banana','10.0.0-beta.9','10.0.0-beta.10',GAME_VERSION,'9.2.0','10.0.0-beta.01','10.0.0-beta.999999999999999999999'])assert(!isNewerVersion(v,GAME_VERSION),String(v));
assert.equal(JSON.parse(readFileSync('package.json')).version,GAME_VERSION);
assert.equal(JSON.parse(readFileSync('web/version.json')).version,GAME_VERSION);
for(const id of ['cardio','strength'])for(const hz of [12,30,60,120]){
 const s=DEFAULT();visitCity(s);enterCityRoom(s,'city-gym');
 const workout=startWorkout(id,WORKOUTS[id].safe),balance=s.city.balance;
 let paid=0;
 while(!workout.completed){advanceWorkout(workout,1/hz);if(settleWorkout(workout,()=>cityTrain(s)))paid++}
 assert.equal(paid,1);assert.equal(s.city.balance,balance-CITY_RULES.gymCost);
 assert.equal(s.city.training,1);assert.equal(workoutFrame(workout).phase,'dismount');
 const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
 assert(saveGame(s,storage));const restored=loadGame(storage);
 assert.equal(restored.city.training,1);assert.equal(restored.city.balance,s.city.balance);assert(!cityTrain(restored));
 while(!advanceWorkout(workout,1/hz)){assert(!settleWorkout(workout,()=>cityTrain(s)));if(id==='cardio'&&workoutFrame(workout).phase==='recover')assert.equal(workoutFrame(workout).angle,0)}
 assert(!settleWorkout(workout,()=>cityTrain(s)));
 const cancelled=startWorkout(id,WORKOUTS[id].safe);
 advanceWorkout(cancelled,.25);assert(cancelWorkout(cancelled));
 while(!advanceWorkout(cancelled,1/hz))assert(!settleWorkout(cancelled,()=>{throw Error('Cancelled workout charged')}));
 assert(!cancelled.completed);
}
const worker=await import('../dist/server/index.js');
const response=await worker.default.fetch(new Request('https://example.test/version.json'),{});
assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/application\/json/);assert.equal((await response.json()).version,GAME_VERSION);
console.log('PASS: version ordering, Worker version endpoint, completed workout persisted before dismount, cancellation and recovery heading at four simulation rates.');
