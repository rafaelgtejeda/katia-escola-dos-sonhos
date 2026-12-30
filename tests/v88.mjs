import assert from 'node:assert/strict';
import {DEFAULT,UPGRADES,QUESTS,saveGame,loadGame,changeCampus,resumeLocation} from '../web/model.mjs';
import {EXPANSION,EXPANSION_ROOMS,expansionStatus,expandCampus,buildExpansionRoom,campusBounds,hasExpansionRoom,claimExpansion,expansionComplete} from '../web/expansion.mjs';
import {makeWorld} from '../web/world.mjs';
import {SoftwareRenderer,Mesh,spriteProjection,spriteRows} from '../web/engine.mjs';
import {planWalk,segmentFree,distance,markerHeight} from '../web/navigation.mjs';
import {spatialCollision} from '../web/performance.mjs';
import {mapHTML} from '../web/local-map.mjs';
import {recordLesson} from '../web/missions.mjs';
import {upgradeRoom,roomRank} from '../web/school.mjs';
import {currentReport,startReport} from '../web/management.mjs';
import {journeyGoal,journeyStep} from '../web/journey.mjs';
const old=DEFAULT();assert(!expandCampus(old));assert(!buildExpansionRoom(old,'arts'));assert(!upgradeRoom(old,'music'));assert.equal(old.cash,50);
assert.equal(UPGRADES.length,5);assert.equal(QUESTS.length,8);
const state={...DEFAULT(),cash:5000,xp:855,level:20,built:UPGRADES.map(r=>r.id),unlockedCampuses:['municipal','jardim'],campusData:{municipal:{built:[]},jardim:{built:['garden','library','court']}}};startReport(state);
assert(expandCampus(state));assert(!expandCampus(state));assert.equal(state.cash,4640);assert.deepEqual(campusBounds(state),{w:50,d:37.2});
assert(buildExpansionRoom(state,'arts'));assert(!buildExpansionRoom(state,'arts'));assert(buildExpansionRoom(state,'music'));assert.equal(state.cash,3960);assert.equal(state.built.length,5);
assert(upgradeRoom(state,'arts'));assert.equal(roomRank(state,'arts'),1);assert.equal(state.cash,3870);
assert(!claimExpansion(state));
let now=100000;
for(const r of EXPANSION_ROOMS){for(let i=0;i<EXPANSION.activityGoal;i++){now+=6000;let node=makeWorld(state,r.id).nodes.find(n=>n.id===r.station);assert(recordLesson(state,r.id,node,now)>0);assert.equal(recordLesson(state,r.id,node,now+1),0)}}
assert(expansionComplete(state));const before=state.cash;assert(claimExpansion(state));assert.equal(state.cash,before+EXPANSION.reward);assert(!claimExpansion(state));
const report=currentReport(state);assert.equal(report.categories.construction.out,1040);assert.equal(report.categories.improvements.out,90);assert.equal(report.closing,report.opening+report.income-report.expenses);
state.location={campus:'municipal',area:'campus',x:44.4,z:9.3};assert.equal(resumeLocation(state).x,44.4);
state.location={campus:'municipal',area:'arts',x:5,z:3.3};assert.equal(resumeLocation(state).area,'arts');
const storage={data:{},getItem(k){return this.data[k]||null},setItem(k,v){this.data[k]=v}};assert(saveGame(state,storage));const loaded=loadGame(storage,Date.now());assert.equal(resumeLocation(loaded).area,'arts');assert(expansionStatus(loaded).claimed);assert.equal(roomRank(loaded,'arts'),1);
assert(changeCampus(loaded,'jardim'));assert(!expansionStatus(loaded).opened);assert(!hasExpansionRoom(loaded,'arts'));assert(expandCampus(loaded));assert(buildExpansionRoom(loaded,'music'));assert(!hasExpansionRoom(loaded,'arts'));assert.equal(roomRank(loaded,'music'),0);
assert(changeCampus(loaded,'municipal'));assert(expansionStatus(loaded).claimed);assert.equal(expansionStatus(loaded).rooms.length,2);
const malformed={...DEFAULT(),expansion:{municipal:{opened:false,rooms:['arts'],claimed:true,activities:{arts:999}}}};assert(!hasExpansionRoom(malformed,'arts'));assert(!expansionStatus(malformed).claimed);
// Every new construction combination, both campuses: old positions, real new terrain, path and markers.
let checked=0;
for(const campus of ['municipal','jardim']){
 const base={...DEFAULT(),campus,level:20,xp:855,cash:5000,built:UPGRADES.map(r=>r.id)},original=makeWorld(base),start=campus==='municipal'?{x:9.6,z:12.3}:{x:12.2,z:14.3};
 for(const rooms of [[],['arts'],['music'],['arts','music']]){
  const s={...base,expansion:{[campus]:{opened:true,rooms}}},w=makeWorld(s),solid=spatialCollision(w.blocks,w.bounds);
  assert.equal(w.bounds.w,original.bounds.w+14);
  for(const n of original.nodes){if(n.id==='city-gate')continue; /* Transit stop follows the expanded south gate. */let actual=w.nodes.find(a=>a.id===n.id);assert.equal(actual.x,n.x);assert.equal(actual.z,n.z)}
  for(const r of EXPANSION_ROOMS){
   const node=w.nodes.find(n=>n.id===r.id);assert.equal(node.kind,rooms.includes(r.id)?'enter':'build');
   assert(node.x>original.bounds.w);assert(!solid(node.x,node.z,.46));assert(markerHeight(w,node)>.05);
   const path=planWalk(start,node,solid,w.bounds);assert(path.length);let p=start;for(const q of path){assert(segmentFree(p,q,solid));p=q}assert(distance(p,node)<.08);
   const html=mapHTML(w,start,s,n=>n.minLevel||1);assert(html.includes('data-act="local:'+r.id+'"'));
   if(rooms.includes(r.id)){
    const inside=makeWorld(s,r.id),collision=spatialCollision(inside.blocks,inside.bounds),spawn={x:5,z:6.85},station=inside.nodes.find(n=>n.id===r.station);
    assert.equal(inside.title,r.name);assert(journeyStep(journeyGoal(r.id,r.station),'campus',w.nodes));assert.equal(journeyStep(journeyGoal(r.id,r.station),r.id,inside.nodes).node.id,r.station);
    for(const q of [station,inside.nodes.find(n=>n.kind==='exit')]){assert(!collision(q.x,q.z,.46));assert(planWalk(spawn,q,collision,inside.bounds).length)}
   }checked++;
  }
 }
}
console.log('PASS: optional per-campus expansion, unchanged original campaign and positions, real new land, all 16 plot states, paths, save migration, rewards and room upgrades.');

// At the precise interaction spot Kátia should be visible in every camera rotation.
const canvas={clientWidth:430,clientHeight:800,width:0,height:0,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})};
for(const campus of ['municipal','jardim']){
 const world=makeWorld({...DEFAULT(),campus,built:UPGRADES.map(r=>r.id),expansion:{[campus]:{opened:true,rooms:['arts','music']}}}),renderer=new SoftwareRenderer(canvas);renderer.setStatic(world.mesh);renderer.half=8.3;
 for(const {id} of EXPANSION_ROOMS){const node=world.nodes.find(n=>n.id===id);
  for(let a=0;a<8;a++){renderer.target=[node.x,.6,node.z];renderer.yaw=a*Math.PI/4;renderer.render(new Mesh());
   const rect=spriteProjection(renderer,{...node,height:2.48,image:{naturalWidth:384,naturalHeight:768},cols:1,rows:1});let count=0;
   for(let i=1;i<=9;i++)for(let j=1;j<=5;j++){const y=rect.top+(rect.bottom-rect.top)*i/10,x=rect.left+(rect.right-rect.left)*j/6,index=Math.floor(y/renderer.height*renderer.canvas.height)*renderer.canvas.width+Math.floor(x/renderer.width*renderer.canvas.width),d=spriteRows(rect,y).depth+renderer.target.reduce((v,b,k)=>v+b*renderer.view[k],0);if(d+.008>=renderer.depth[index])count++}
   assert.equal(count,45,campus+'/'+id+' at rotation '+a);
  }
 }
}
console.log('PASS: all 32 new-door camera rotations retain full visibility of Kátia.');
