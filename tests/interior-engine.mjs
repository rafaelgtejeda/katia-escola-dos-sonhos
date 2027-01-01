import assert from 'node:assert/strict';
import {DEFAULT,STAFF,loadGame,saveGame} from '../web/model.mjs';
import {makeWorld} from '../web/world.mjs';
import {spatialCollision} from '../web/performance.mjs';
import {planWalk,segmentFree,distance} from '../web/navigation.mjs';
import {Mesh} from '../web/engine.mjs';
import {createNPCs,tickNPC,npcStats,npcVisible} from '../web/npc.mjs';
import {isOnDuty} from '../web/life.mjs';
import {interiorState,useInterior,interiorLights,interiorNight,drawInteriorActivity,NPC_BODY,NPC_SPACING,reserveDestination,releaseDestination,crowdStep} from '../web/interior-engine.mjs';
const rooms=['classroom','kitchen','library','lab','canteen','admin','arts','music','city-boutique','city-gym','city-home'];
let checked=0,peak=0,leastGap=Infinity,totalActivities=0;
const state=()=>({...DEFAULT(),level:24,xp:1035,staff:STAFF.map(a=>a.id),built:['library','lab','canteen','garden','court'],minutes:485});
for(const campus of ['municipal','jardim'])for(const area of rooms){
 const s=state();s.campus=campus;
 for(let variant=0;variant<2;variant++){
  if(variant)s.life={decor:{[campus+':'+area]:['plant','shelf','rug','plant']}};
  const world=makeWorld(s,area),solid=spatialCollision(world.blocks,world.bounds),exit=world.nodes.find(n=>['exit','cityExit'].includes(n.kind));
  assert(world.interior,area);assert.equal(world.nodes.filter(n=>n.kind==='interiorControl').length,2,area);
  for(const n of world.nodes){
   assert(!solid(n.x,n.z,.28),area+' '+n.id);
   if(n===exit)continue;const path=planWalk(exit,n,solid,world.bounds);assert(path.length,area+' '+n.id);assert(path.every((q,i)=>segmentFree(i?path[i-1]:exit,q,solid)));checked++;
  }
  const mesh=new Mesh();assert.equal(useInterior(s,area,'device'),true);drawInteriorActivity(mesh,world,s,1.1);assert(mesh.data.length>0&&mesh.data.every(Number.isFinite));
  assert.equal(useInterior(s,area,'device'),false);assert.equal(useInterior(s,area,'lights'),false);assert.deepEqual(interiorLights(world,s),[]);assert(interiorNight(world,s,0)>0);
  assert.equal(useInterior(s,area,'lights'),true);assert(interiorLights(world,s).length>0);
 }
}
// Worst-case attendance and player positioned at the shared activity: reserve
// every destination once, simulate arrival, break/lunch transition and release.
for(const area of ['campus','classroom','library','lab','canteen','arts','music','kitchen','admin']){
 const s=state(),world=makeWorld(s,area),solid=spatialCollision(world.blocks,world.bounds),player=world.nodes.find(n=>n.kind==='lesson'||n.kind==='serve')||{x:5,z:6.85};
 const people=createNPCs(s,world,p=>p,[player]),initialPupils=people.filter(n=>n.student&&npcVisible(s,n));peak=Math.max(peak,people.length);
 for(let i=0;i<people.length;i++)for(let j=i+1;j<people.length;j++)assert(distance(people[i],people[j])>=NPC_SPACING-1e-7,area+' spawn');
 let completed=0;
 for(let i=0;i<2200;i++){
  if(i===1000)s.minutes=550;if(i===1500)s.minutes=745;if(i===2000)s.minutes=1200;
  const active=people.filter(n=>npcVisible(s,n));
  for(const n of people)tickNPC(n,s,world,.05,solid,()=>completed++,[...active,player]);
  for(let a=0;a<active.length;a++){
   const n=active[a];assert(!solid(n.x,n.z,.14),area+' collision');assert(Number.isFinite(n.x)&&Number.isFinite(n.z));
   for(let b=a+1;b<active.length;b++){
    const other=active[b],gap=distance(n,other);leastGap=Math.min(leastGap,gap);assert(gap>=NPC_BODY-1e-6,area+' crowd gap '+gap);
    if(n.destination&&other.destination)assert(distance(n.destination,other.destination)>=NPC_SPACING-1e-7,area+' duplicate reservation');
   }
  }
 }
 assert(people.every(n=>!n.destination),area+' leaked reservation after closing');totalActivities+=completed;
 if(['campus','classroom','library'].includes(area)&&initialPupils.length)assert(initialPupils.some(n=>npcStats(s,n.id).learning>0),area+' students unable to learn');
}
assert(totalActivities>10);
// Commercial actors have dedicated schedules and never change school economy.
for(const area of ['city-boutique','city-gym']){
 const s=state(),world=makeWorld(s,area),solid=spatialCollision(world.blocks,world.bounds),cash=s.cash,personal=s.city.balance;
 s.minutes=660;const actors=createNPCs(s,world,p=>p,[]).filter(n=>!n.student),start=actors.map(a=>({x:a.x,z:a.z}));
 assert.equal(actors.length,2);assert(actors.every(a=>a.cityActor&&npcVisible(s,a)));
 for(let i=0;i<700;i++)for(const n of actors)tickNPC(n,s,world,.05,solid,()=>assert.fail('commercial actor awarded funds'),actors);
 assert(actors.every((n,i)=>distance(n,start[i])>.2));assert(actors.some(n=>n.stationIndex>=1));
 assert.equal(s.cash,cash);assert.equal(s.city.balance,personal);assert(!Object.keys(s.staffStats).some(k=>k.startsWith('city-')));
 s.minutes=1300;for(const n of actors){tickNPC(n,s,world,.05,solid,()=>{},actors);assert(!npcVisible(s,n));assert(!n.destination)}
}
const saved=state();const cash=saved.cash;
assert.equal(useInterior(saved,'classroom','lights'),false);assert.equal(useInterior(saved,'city-home','device'),true);assert.equal(useInterior(saved,'__proto__','lights'),null);
saved.interiors.rooms['bogus']={device:true};const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
assert(saveGame(saved,storage));const restored=loadGame(storage);assert.equal(interiorState(restored,'classroom').lights,false);assert.equal(interiorState(restored,'city-home').device,true);assert.equal(restored.cash,cash);assert(!Object.hasOwn(restored.interiors.rooms,'bogus'));
restored.campus='jardim';assert.equal(interiorState(restored,'classroom').lights,true);assert.equal(interiorState(restored,'city-home').device,true);
console.log('PASS: 11 interiors × 2 campuses × 2 decor states, '+checked+' reachable markers; '+peak+' NPCs, minimum separation '+leastGap.toFixed(3)+', '+totalActivities+' completed callbacks, persisted lights/furniture and independent campus saves.');
