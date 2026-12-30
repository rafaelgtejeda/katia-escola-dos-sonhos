import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {APPAREL_ATLASES,SPORTSWEAR,apparelFrame} from '../web/apparel.mjs';
import {DEFAULT,loadGame,saveGame} from '../web/model.mjs';
import {DRESSES,visitCity,enterCityRoom,purchaseDress,equipDress,activeDress,leaveCity} from '../web/city.mjs';
import {startWorkout,workoutFrame,advanceWorkout,WORKOUTS} from '../web/workout.mjs';
for(const [kind,atlas] of Object.entries(APPAREL_ATLASES)){
 const b=readFileSync(new URL('../web/assets/'+atlas.file,import.meta.url));
 assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,16),'WEBPVP8X');
 assert.equal(b.readUIntLE(24,3)+1,1024);assert.equal(b.readUIntLE(27,3)+1,256*atlas.rows);assert(b[20]&16);
 const idle=new Set();for(let a=0;a<8;a++){
  const f=apparelFrame(kind,a);idle.add(f.col+':'+f.row);
  for(let p=0;p<4;p++){const step=apparelFrame(kind,a,'walk',p);assert(step.row>=0&&step.row<atlas.rows);assert.equal(step.col,f.col)}
  assert.notEqual(apparelFrame(kind,a,'walk',0).row,apparelFrame(kind,a,'walk',2).row);
  if(kind==='gym')assert.notEqual(apparelFrame(kind,a,'squat').row,f.row);
 }
 assert.equal(idle.size,8);
}
assert.equal(apparelFrame('__proto__'),null);assert.equal(DRESSES.length,6);assert.equal(SPORTSWEAR.id,'gym');assert(!DRESSES.some(d=>d.id===SPORTSWEAR.id));
const s=DEFAULT();visitCity(s);enterCityRoom(s,'city-boutique');s.city.balance=400;
for(const d of ['rose','wrap-rose','summer-gingham'])assert(purchaseDress(s,d));
assert(!purchaseDress(s,'wrap-rose'));assert(!purchaseDress(s,'gym'));assert.equal(s.city.balance,120);assert(equipDress(s,'rose'));
const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
assert(saveGame(s,storage));const restored=loadGame(storage);assert.deepEqual(restored.city.owned,['rose','wrap-rose','summer-gingham']);assert.equal(activeDress(restored).id,'rose');assert.equal(restored.city.balance,120);
leaveCity(restored);assert.equal(activeDress(restored),null);assert.equal(restored.city.outfit,'rose');
for(const hz of [12,30,60,120]){const run=startWorkout('strength',WORKOUTS.strength.safe),seen=new Set();let last='idle',reps=0;
 for(let i=0;i<hz*12;i++){const finished=advanceWorkout(run,1/hz),f=workoutFrame(run);if(f.phase==='exercise'){assert.deepEqual(f.player,WORKOUTS.strength.active);assert(!f.walking);seen.add(f.pose);if(last!=='squat'&&f.pose==='squat')reps++;last=f.pose}if(finished)break}
 assert.deepEqual(seen,new Set(['idle','squat']));assert.equal(reps,3);assert(run.completed);
}
console.log('PASS: three original alpha atlases, eight direction cells, distinct strides, anchored three-repetition squats, existing and new dresses persisted, no sportswear purchase.');
