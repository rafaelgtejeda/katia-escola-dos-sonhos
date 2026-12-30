import assert from 'node:assert/strict';
import {DEFAULT,loadGame,saveGame,UPGRADES} from '../web/model.mjs';
import {CITY_RULES,CITY_SPAWN,CITY_ROOMS,DRESSES,cityState,cityScene,isCityScene,enterCityRoom,exitCityRoom,visitCity,leaveCity,rememberCityPosition,workCredit,settlePersonalSalary,purchaseDress,equipDress,activeDress,cityTrain,fitnessActive} from '../web/city.mjs';
import {makeWorld} from '../web/world.mjs';
import {route} from '../web/engine.mjs';
import {planWalk,segmentFree} from '../web/navigation.mjs';
import {mapHTML} from '../web/local-map.mjs';
import {spatialCollision} from '../web/performance.mjs';
import {journal,claimMission,syncMissions} from '../web/mission-engine.mjs';
import {validateSnapshot} from '../web/save-tools.mjs';
import {readFileSync} from 'node:fs';
const s=DEFAULT(),schoolCash=s.cash;let c=cityState(s);
assert.equal(c.balance,CITY_RULES.initialSavings);
assert(!purchaseDress(s,'teal'));assert(!cityTrain(s));assert(!equipDress(s,'rose'));
s.minutes=100;assert(!workCredit(s));s.minutes=500;for(let i=0;i<CITY_RULES.workGoal;i++)assert(workCredit(s));assert(!workCredit(s));assert(!settlePersonalSalary(s));s.minutes=CITY_RULES.shiftEnd;assert.equal(settlePersonalSalary(s),CITY_RULES.salary);assert(!settlePersonalSalary(s));assert.equal(s.cash,schoolCash);
syncMissions(s);assert(visitCity(s));assert(!visitCity(s));assert(!workCredit(s));assert.equal(c.visits,1);
let m=journal(s).find(v=>v.id==='city:first-visit');assert(m?.ready&&m.personal);let before=c.balance;let reward=claimMission(s,m.id);assert.equal(c.balance,before+reward.personalCash);assert.equal(s.cash,schoolCash);assert(!claimMission(s,m.id));
assert.equal(cityScene(s),'city');assert(!purchaseDress(s,'rose'));assert(!cityTrain(s));assert(!enterCityRoom(s,'__proto__'));assert(enterCityRoom(s,'city-boutique'));assert.equal(cityScene(s),'city-boutique');assert(isCityScene(cityScene(s)));assert(!enterCityRoom(s,'city-gym'));assert.deepEqual(c.position,CITY_ROOMS['city-boutique'].spawn);
before=c.balance;assert(purchaseDress(s,'rose'));assert.equal(c.balance,before-DRESSES.find(x=>x.id==='rose').price);assert(!purchaseDress(s,'rose'));assert(!purchaseDress(s,'unknown'));assert.equal(activeDress(s).id,'rose');assert.equal(s.cash,schoolCash);
m=journal(s).find(x=>x.id==='style:first-outfit');assert(m?.ready);assert(claimMission(s,m.id).personalCash);
assert(!cityTrain(s));assert(exitCityRoom(s));assert.equal(cityScene(s),'city');assert.deepEqual(c.position,CITY_ROOMS['city-boutique'].exit);assert(enterCityRoom(s,'city-gym'));assert(!purchaseDress(s,'teal'));assert(cityTrain(s));assert(fitnessActive(s));assert(!cityTrain(s));assert.equal(s.cash,schoolCash);assert(journal(s).find(x=>x.id==='fitness:first-training')?.ready);
rememberCityPosition(s,{x:5.1,z:7.2});
const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
assert(saveGame(s,storage));let restored=loadGame(storage);assert.equal(restored.city.balance,c.balance);assert.deepEqual(restored.city.owned,['rose']);assert.equal(restored.city.location,'city');assert.equal(cityScene(restored),'city-gym');assert.deepEqual(restored.city.places,['city-boutique','city-gym']);assert.deepEqual(restored.city.position,{x:5.1,z:7.2});assert.equal(activeDress(restored).id,'rose');assert(fitnessActive(restored));
restored=validateSnapshot(restored);assert.deepEqual(restored.city.owned,['rose']);assert(!claimMission(restored,'style:first-outfit'));assert(!cityTrain(restored));
assert(exitCityRoom(restored));assert(enterCityRoom(restored,'city-home'));let exploration=journal(restored).find(v=>v.id==='city:interiors');assert(exploration?.ready);const oldBalance=restored.city.balance;assert.equal(claimMission(restored,exploration.id).personalCash,30);assert.equal(restored.city.balance,oldBalance+30);assert(!claimMission(restored,exploration.id));assert(restored.city.personalClaims.includes(exploration.id));
// Rotating history must never mint the same permanent personal reward again.
let rotated=structuredClone(restored);rotated.missions.history=[];rotated.missions.generated=[];rotated.missions.active=[];syncMissions(rotated);assert(!journal(rotated).some(v=>v.id===exploration.id));assert(!claimMission(rotated,exploration.id));assert.equal(rotated.city.balance,restored.city.balance);assert(exitCityRoom(restored));assert(enterCityRoom(restored,'city-home'));assert.equal(restored.city.places.length,3);
leaveCity(restored);assert.equal(cityScene(restored),'campus');assert.equal(activeDress(restored),null);assert.equal(restored.city.outfit,'rose');assert(visitCity(restored));assert.equal(activeDress(restored).id,'rose');
restored.minutes+=CITY_RULES.gymDuration;assert(!fitnessActive(restored));restored.day++;restored.minutes=500;leaveCity(restored);assert(workCredit(restored));assert.equal(restored.city.workActions,1);assert(!settlePersonalSalary(restored));
let v=validateSnapshot({...DEFAULT(),day:8,city:{schema:1,balance:-500,owned:['not-real','teal','teal'],outfit:'invalid',location:'bad',position:{x:999,z:-999},ledger:[{day:8,kind:'<script>',amount:33}]}});
assert.equal(v.city.balance,0);assert.deepEqual(v.city.owned,['teal']);assert.equal(v.city.outfit,null);assert.equal(v.city.location,'school');assert(!v.city.ledger.length);
let old={...DEFAULT(),day:18};delete old.city;v=validateSnapshot(old);assert.equal(v.city.workDay,18);assert.equal(v.city.balance,CITY_RULES.initialSavings);
for(const campus of ['municipal','jardim'])for(const built of [[],UPGRADES.map(x=>x.id)]){const w=makeWorld({...DEFAULT(),campus,built}),gate=w.nodes.find(n=>n.id==='city-gate'),solid=spatialCollision(w.blocks,w.bounds);assert(gate&&!solid(gate.x,gate.z));const start=campus==='municipal'?{x:9.6,z:12.3}:{x:12.2,z:14.3};assert(route(start,gate,solid,w.bounds,.35).length);assert(!solid(gate.x,gate.z-.75))}
const w=makeWorld(DEFAULT(),'city'),solid=spatialCollision(w.blocks,w.bounds);
assert.equal(w.area,'city');assert(!solid(CITY_SPAWN.x,CITY_SPAWN.z));assert.equal(w.nodes.length,5);
for(const a of w.nodes)for(const b of w.nodes){assert(!solid(a.x,a.z),a.id);assert(route(a,b,solid,w.bounds,.35).length,a.id+' to '+b.id)}
// Physical transit shelter and its separate boarding point. Keep every
// destination reachable and the accessible path unobstructed in both campuses.
for(const campus of ['municipal','jardim'])for(const built of [[],UPGRADES.map(x=>x.id)]){
 const state={...DEFAULT(),campus,built,level:25};
 const school=makeWorld(state),stop=school.busStop,gate=school.nodes.find(n=>n.id===stop.id),collision=spatialCollision(school.blocks,school.bounds);
 assert.equal(stop.destination,'TaquaCity');assert.equal(stop.id,'city-gate');
 assert.deepEqual({x:gate.x,z:gate.z},stop.boarding);assert(gate.label.includes('Ponto de ônibus'));
 assert(school.blocks.includes(stop.footprint));assert(collision(stop.footprint.x,stop.footprint.z));
 assert(!collision(gate.x,gate.z,.46));assert(!collision(gate.x,gate.z-.75,.46));
 assert(segmentFree({x:gate.x,z:gate.z-.75},gate,collision));
 const overlaps=(a,b)=>Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.z-b.z)<(a.d+b.d)/2;
 for(const b of school.blocks.slice(0,-2))assert(!overlaps(stop.footprint,b),'stop overlaps scenery');
 assert(school.lights.some(l=>l.x===stop.footprint.x&&l.z===stop.footprint.z));
 const map=mapHTML(school,gate,state,()=>0);assert(map.includes('plan-transit-pin'));assert(map.includes('plan-shape plan-transit'));assert(map.includes('Ir para Ponto de ônibus · TaquaCity'));
 const from=campus==='municipal'?{x:9.6,z:12.3}:{x:12.2,z:14.3};assert(planWalk(from,gate,collision,school.bounds).length);
}
assert.equal(w.busStop.destination,'DobraCity');
assert.deepEqual(w.busStop.boarding,CITY_SPAWN);assert(w.blocks.includes(w.busStop.footprint));
assert(solid(w.busStop.footprint.x,w.busStop.footprint.z));assert(!solid(CITY_SPAWN.x,CITY_SPAWN.z,.46));
assert(w.nodes.find(n=>n.id==='city-return').label.includes('Ponto de ônibus'));
assert(mapHTML(w,CITY_SPAWN,DEFAULT(),()=>0).includes('Ir para Ponto de ônibus · DobraCity'));
const oldArrival=validateSnapshot({...DEFAULT(),city:{...DEFAULT().city,location:'city',position:{x:3.1,z:18.6}}});
assert.deepEqual(oldArrival.city.position,{x:3.1,z:18.6});assert(!solid(oldArrival.city.position.x,oldArrival.city.position.z));
assert(planWalk(oldArrival.city.position,CITY_SPAWN,solid,w.bounds).length);
assert.equal(makeWorld(DEFAULT(),'classroom').busStop,undefined);
console.log('PASS: covered transit stops in both campuses and TaquaCity, physical collisions, lighting, map pins and clear boarding/arrival paths.');
// Old beta.2 snapshots resume on the street, with the same outfit and funds.
let legacy=DEFAULT();visitCity(legacy);legacy.city.owned=['teal'];legacy.city.outfit='teal';legacy.city.balance=92;delete legacy.city.room;delete legacy.city.places;
legacy=validateSnapshot(legacy);assert.equal(cityScene(legacy),'city');assert.equal(legacy.city.balance,92);assert.equal(activeDress(legacy).id,'teal');assert.deepEqual(legacy.city.places,[]);
let malformed=validateSnapshot({...DEFAULT(),city:{...legacy.city,room:'__proto__',places:['city-boutique','city-boutique','constructor','city-home'],position:{x:999,z:-999}}});
assert.equal(cityScene(malformed),'city');assert.deepEqual(malformed.city.places,['city-boutique','city-home']);assert.equal(malformed.city.position.z,.7);
for(const [area,room] of Object.entries(CITY_ROOMS)){
 const interior=makeWorld(DEFAULT(),area),collision=spatialCollision(interior.blocks,interior.bounds),blocked=(x,z)=>collision(x,z,.28);
 assert.equal(interior.area,area);assert(interior.blocks.length>=6);assert(!blocked(room.spawn.x,room.spawn.z));assert(!solid(room.exit.x,room.exit.z,.28));
 assert(interior.nodes.some(n=>n.id==='city-exit'));assert(route(CITY_SPAWN,room.exit,(x,z)=>solid(x,z,.28),w.bounds).length);
 for(const a of [room.spawn,...interior.nodes])for(const b of interior.nodes){assert(!blocked(a.x,a.z));assert(!blocked(b.x,b.z));assert(route(a,b,blocked,interior.bounds).length,area+': '+(a.id||'spawn')+' to '+b.id)}
}
for(const file of ['katia-dress-walk-v10.webp','katia-dress-diagonal-v10.webp','katia-dress-idle-v10.webp']){const buf=readFileSync('web/assets/'+file);assert.equal(buf.toString('ascii',8,12),'WEBP');assert(buf.length<500000)}
console.log('PASS: city travel, three navigable interiors, safe routes, migration and restore, outfit assets, personal wallet isolation, salary, fitness and unique exploration mission.');
