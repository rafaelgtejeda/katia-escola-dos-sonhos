import assert from 'node:assert/strict';
import {DEFAULT,UPGRADES,QUESTS,saveGame,loadGame,total} from '../web/model.mjs';
import {makeWorld} from '../web/world.mjs';
import {mapHTML} from '../web/local-map.mjs';
import {journeyGoal,journeyStep} from '../web/journey.mjs';
import {careerStatus,claimCareer} from '../web/career.mjs';
import {workReady,scheduledWork,routineCare,WORK_MINUTES} from '../web/work-cycle.mjs';
import {schoolStock,depositSupply,withdrawSupply,supplyNetwork} from '../web/school-stock.mjs';
import {settleDay,profile,life,needsTick} from '../web/life.mjs';
import {npcStats} from '../web/npc.mjs';
import {spatialCollision} from '../web/performance.mjs';
import {planWalk,distance} from '../web/navigation.mjs';
function storage(){return {d:{},getItem(k){return this.d[k]||null},setItem(k,v){this.d[k]=v}}}
let s={...DEFAULT(),built:UPGRADES.map(x=>x.id),level:20,xp:855,staff:['recycling','kitchen','cleaning'],quest:QUESTS.length};
for(const campus of ['municipal','jardim']){
 s.campus=campus;
 for(const [id,station] of [['library','bookstock'],['library','organize'],['classroom','lesson'],['kitchen','cook'],['canteen','servebig']]){
  const g=journeyGoal(id,station),steps=[];let area='classroom',start={x:5,z:6.85};
  for(let i=0;i<4;i++){
   const w=makeWorld(s,area),step=journeyStep(g,area,w.nodes);assert(step,id+' step');
   const solid=spatialCollision(w.blocks,w.bounds);
   assert(planWalk(start,step.node,solid,w.bounds).length||distance(start,step.node)<.08,area+' reachable');
   steps.push(step.node.id);
   const html=mapHTML(w,start,s,()=>1,0,step.node.id,planWalk(start,step.node,solid,w.bounds));
   assert(html.includes('plan-target'));assert(html.includes('data-act="local:'+step.node.id+'"'));
   if(step.final){assert.equal(step.node.id,station);assert.equal(area,id);break}
   if(step.node.kind==='exit'){let previous=area;area='campus';const w=makeWorld(s,area);start=w.nodes.find(n=>n.area===previous)||{x:9.6,z:12.3}}
   else{area=step.node.area;start={x:5,z:6.85}}
  }
  assert.equal(steps.at(-1),station);
 }
 assert.equal(journeyStep(journeyGoal('library','bookstock'),'campus',makeWorld({...s,built:[]}).nodes),null);
}
s.campus='municipal';s.sold=100;let cash=s.cash;assert.equal(careerStatus(s).length,9);assert(claimCareer(s,'recycling100'));assert.equal(s.cash,cash+100);assert(!claimCareer(s,'recycling100'));assert(!claimCareer(s,'lessons100'));assert(!claimCareer({...s,quest:0},'recycling100'));
let st=storage();assert(saveGame(s,st));s=loadGame(st);assert(careerStatus(s).find(g=>g.id==='recycling100').claimed);
s.staff=['recycling','kitchen','cleaning'];s.minutes=420;s.day=1;
assert(workReady(s,'recycling'));assert(scheduledWork(s,'recycling')>0);assert.equal(scheduledWork(s,'recycling'),0);
assert(saveGame(s,st));s=loadGame(st);assert.equal(scheduledWork(s,'recycling'),0);
s.minutes+=WORK_MINUTES;assert(scheduledWork(s,'recycling')>0);
let morale=npcStats(s,'cleaning');morale.morale=20;profile(s,'cleaning').hunger=12;assert(routineCare(s,'cleaning',morale));assert.equal(morale.morale,32);assert(!routineCare(s,'cleaning',morale));
s.minutes+=WORK_MINUTES;assert(routineCare(s,'cleaning',morale));assert.equal(morale.morale,44);
let supplies=schoolStock(s).items;supplies.food=0;assert.equal(scheduledWork(s,'kitchen'),0);supplies.food=4;assert(scheduledWork(s,'kitchen')>0);assert.equal(scheduledWork(s,'kitchen'),0);
s.food=5;let before=s.food+supplies.food;assert.equal(depositSupply(s,'food',s.food),5);assert.equal(s.food+supplies.food,before);assert.equal(withdrawSupply(s,'food',5),5);assert.equal(s.food+supplies.food,before);assert(total(s)<=s.capacity);
// Extended economy run with presence changes and payroll, no duplicate staff output in any slot.
s.cash=1000;s.day=1;s.minutes=360;let maxDaily=0;
for(let day=1;day<=30;day++){
 s.day=day;supplyNetwork(s);settleDay(s);let count=0;
 for(let minute=360;minute<1110;minute+=75){s.minutes=minute;
  for(const id of s.staff){let stats=npcStats(s,id);needsTick(s,id,stats);routineCare(s,id,stats);
   if(scheduledWork(s,id))count++;assert.equal(scheduledWork(s,id),0);}
 }
 maxDaily=Math.max(maxDaily,count);assert(s.cash>=0);assert(life(s).debt>=0);
}
assert(maxDaily<=s.staff.length*10);
console.log('PASS: guided room-to-room journeys, permanent career goals, shared staff cadence, save persistence, autonomous care, bulk stock conservation and 30-day payroll simulation.');
