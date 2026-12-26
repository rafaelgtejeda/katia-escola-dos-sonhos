import assert from 'node:assert/strict';
import {DEFAULT,saveGame,loadGame} from '../web/model.mjs';
import {npcStats,createNPCs,tickNPC,STUDENTS} from '../web/npc.mjs';
import {profile,needsTick} from '../web/life.mjs';
import {pupilReady,finishPupilActivity,careNeed,actionableNeed,completeNeed,pupilSubject,routineKey,routineLocation} from '../web/routines.mjs';
import {routineCare} from '../web/work-cycle.mjs';
import {schoolStock} from '../web/school-stock.mjs';
import {makeWorld} from '../web/world.mjs';
import {spatialCollision} from '../web/performance.mjs';
const s=DEFAULT();s.level=20;s.xp=855;s.staff=['cleaning','kitchen'];const id='student1',st=npcStats(s,id);s.minutes=420;
assert(pupilReady(s,id));assert(finishPupilActivity(s,id,st).done);assert.equal(st.learning,4);assert(!finishPupilActivity(s,id,st).done);
const storage={data:{},getItem(k){return this.data[k]||null},setItem(k,v){this.data[k]=v}};
assert(saveGame(s,storage));const loaded=loadGame(storage);assert(!pupilReady(loaded,id));assert(!finishPupilActivity(loaded,id,npcStats(loaded,id)).done);
s.minutes=465;assert(finishPupilActivity(s,id,st).done);assert.equal(st.learning,8);
s.minutes=540;let energy=st.energy,learning=st.learning;assert(finishPupilActivity(s,id,st).done);assert(st.energy>energy);assert.equal(st.learning,learning);
s.minutes=720;profile(s,id).hunger=95;schoolStock(s).items.meal=3;let initial=s.cash;assert.equal(finishPupilActivity(s,id,st).reward,12);assert.equal(s.cash,initial+12);assert.equal(schoolStock(s).items.meal,2);
s.minutes=765;profile(s,id).hunger=95;assert.equal(finishPupilActivity(s,id,st).reward,0);assert.equal(completeNeed(s,id,st,'meal').done,false);assert.equal(schoolStock(s).items.meal,2);
s.minutes=800;schoolStock(s).items.meal=0;st.energy=20;assert.equal(careNeed(s,id,st),'meal');assert.equal(actionableNeed(s,id,st),'rest');assert(completeNeed(s,id,st,'rest').done);assert.equal(actionableNeed(s,id,st),null);assert.equal(completeNeed(s,id,st,'meal').done,false);
st.morale=20;assert(routineCare(s,id,st,true));assert.equal(st.morale,26);assert(!routineCare(s,id,st,true));assert.equal(profile(s,id).hunger,95);
s.minutes=1200;assert(!pupilReady(s,id));assert(!completeNeed(s,id,st,'rest').done);
s.built=[];s.minutes=420;for(const a of STUDENTS)assert.equal(pupilSubject(s,a.id).area,'classroom');s.built=['library','lab'];assert(new Set(STUDENTS.map(a=>pupilSubject(s,a.id).area)).size>=3);
s.built.push('canteen');s.minutes=740;assert.equal(routineLocation(s,id),'Refeitório');
const w=makeWorld(s),solid=spatialCollision(w.blocks,w.bounds);const npc=createNPCs(s,w,p=>p).find(n=>n.student);
npc.wait=0;tickNPC(npc,s,w,.05,solid);assert.equal(npc.routineKey,routineKey(s));npc.path=[{x:10,z:10}];npc.phase='walk';npc.wait=7;s.minutes=790;tickNPC(npc,s,w,.05,solid);assert.equal(npc.routineKey,routineKey(s));assert(npc.wait!==7);assert(npc.status!=='Almoçando');
for(const campus of ['municipal','jardim']){
 const state={...DEFAULT(),campus,level:20,xp:855,staff:['kitchen','cleaning','teaching'],built:['library','lab','canteen']};
 const world=makeWorld(state),collision=spatialCollision(world.blocks,world.bounds);
 const people=createNPCs(state,world,p=>{if(!collision(p.x,p.z))return p;for(let z=1;z<world.bounds.d-1;z+=.5)for(let x=1;x<world.bounds.w-1;x+=.5)if(!collision(x,z))return {x,z};return p});
 state.minutes=360;
 // One entire school day with accelerated clock and the actual NPC state machine.
 for(let i=0;i<3750;i++){state.minutes=360+Math.floor(i/5);for(const n of people)tickNPC(n,state,world,.05,collision,()=>{},people)}
 for(const n of people){const stats=npcStats(state,n.id);assert(Number.isFinite(n.x)&&Number.isFinite(n.z));assert(stats.energy>=0&&stats.energy<=100);assert(stats.morale>=0&&stats.morale<=100);}
 assert(people.filter(n=>n.student).some(n=>npcStats(state,n.id).learning>0));
 assert(state.served<=30);assert(state.cash>=0);
}
console.log('PASS: clock-driven pupil activities, shared persistence, recess, real lunch inventory, unmet needs recovery, timetable changes and full-day NPC simulation in both campuses.');
