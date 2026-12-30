import assert from 'node:assert/strict';
import {BUS,BUS_STAGES,TRANSIT_APRON_DEPTH,startBusTrip,busFrame,busPhase,advanceBusTrip,setBusDestination,busStatus} from '../web/transit.mjs';
import {DEFAULT,UPGRADES,resumeLocation} from '../web/model.mjs';
import {makeWorld} from '../web/world.mjs';
import {Mesh} from '../web/engine.mjs';
import {drawBus} from '../web/bus-art.mjs';
import {spatialCollision} from '../web/performance.mjs';
import {planWalk} from '../web/navigation.mjs';
const city=makeWorld(DEFAULT(),'city').busStop;
for(const campus of ['municipal','jardim'])for(const opened of [false,true])for(const built of [[],UPGRADES.map(x=>x.id)]){
 const state={...DEFAULT(),campus,built,level:25,expansion:{[campus]:{opened,rooms:['arts','music']}}};
 const world=makeWorld(state),stop=world.busStop,n=world.nodes.find(n=>n.id===stop.id),solid=spatialCollision(world.blocks,world.bounds),core=world.bounds.d-TRANSIT_APRON_DEPTH;
 assert(n.z>core&&n.z<core+2);assert(!solid(n.x,n.z,.46));assert(!solid(n.x,n.z-.75,.46));assert(solid(stop.dock.x,stop.dock.z));
 assert(Math.abs(stop.door.x-n.x)<1e-8);assert(stop.door.z>n.z);assert(world.mesh.mapSurfaces.some(x=>x.type==='road'));
 const from=campus==='municipal'?{x:9.6,z:12.3}:{x:12.2,z:14.3};assert(planWalk(from,n,solid,world.bounds).length);
 const save={...state,location:{campus,area:'campus',x:n.x,z:n.z}};assert.deepEqual(resumeLocation(save),{area:'campus',x:n.x,z:n.z});
 for(const hz of [12,30,60,120]){
  const trip=startBusTrip(stop,n,'TaquaCity'),phases=[busPhase(trip)];let horns=0,swaps=0,done=0;
  for(let i=0;i<hz*20&&busPhase(trip)!=='done';i++){
   for(const e of advanceBusTrip(trip,1/hz)){phases.push(e);if(e==='opening'||e==='opening-destination')horns++;if(e==='arriving'){swaps++;setBusDestination(trip,city)}if(e==='done')done++}
   const f=busFrame(trip);assert(Number.isFinite(f.bus.x)&&Number.isFinite(f.player.z));assert(f.door>=0&&f.door<=1);assert(f.elevation>=0&&f.elevation<=BUS.stepHeight);
   if(f.phase==='boarding'||f.phase==='disembarking')assert.equal(f.door,1);if(['closing','leaving','travel','arriving','opening-destination'].includes(f.phase))assert(!f.visible);
  }
  assert.deepEqual(phases,[...BUS_STAGES.map(q=>q.id),'done']);assert.equal(horns,2);assert.equal(swaps,1);assert.equal(done,1);assert.equal(busStatus('boarding','TaquaCity')[0],'Kátia embarcando');
 }
 const trip=startBusTrip(stop,n,'TaquaCity');const a=busFrame(trip),m=new Mesh(.6);drawBus(m,a,.6);assert(m.data.length>1000&&m.data.length<120000);assert(m.data.every(Number.isFinite));
 trip.stage=2;trip.elapsed=.6;const b=busFrame(trip),open=new Mesh(.6);drawBus(open,b,.6);assert.notDeepEqual(m.data,open.data);assert.equal(b.door,1);
}
assert(Math.abs(city.door.x-city.boarding.x)<1e-8);assert(city.door.z<city.boarding.z);
console.log('PASS: dedicated gate-side transit aprons, save compatibility, approach routes, 11 stages at 12/30/60/120 Hz, exactly two horns and one scene transfer, door and animated mesh.');
