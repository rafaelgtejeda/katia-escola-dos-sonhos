import assert from 'node:assert/strict';
import {DEFAULT,UPGRADES} from '../web/model.mjs';
import {spatialCollision} from '../web/performance.mjs';
import {makeWorld} from '../web/world.mjs';
import {distance,planWalk,segmentFree,markerHeight,canInteract} from '../web/navigation.mjs';
import {mapHTML} from '../web/local-map.mjs';
import {SLOTS} from '../web/life.mjs';
let checked=0;
for(const campus of ['municipal','jardim'])for(const built of [[],UPGRADES.map(u=>u.id)])for(const area of ['campus','classroom','kitchen','library','lab','canteen','admin']){
 const s={...DEFAULT(),campus,built,level:20};
 const w=makeWorld(s,area),solid=spatialCollision(w.blocks,w.bounds),start=area==='campus'?(campus==='jardim'?{x:12.2,z:14.3}:{x:9.6,z:12.3}):{x:5,z:6.85};
 assert(!solid(start.x,start.z),area+' spawn');
 for(const n of w.nodes){
  const context=[campus,built.length,area,n.id].join('/');
  assert(!solid(n.x,n.z,.46),context+' marker clearance');
  assert(canInteract(n,n));
  const path=planWalk(start,n,solid,w.bounds);
  assert(path.length||distance(start,n)<.08,context+' reachable');
  let prior=start;
  for(const q of path){assert(segmentFree(prior,q,solid),context+' path segment');prior=q}
  assert(distance(prior,n)<.08,context+' exact stopping point');
  assert(markerHeight(w,n)>.05,context+' surface height');
  checked++;
 }
 const html=mapHTML(w,start,s,()=>1);
 assert(html.includes(w.title));assert(html.includes('plan-katia'));
 for(const n of w.nodes)assert(html.includes('data-act="local:'+n.id+'"'));
}
const s={...DEFAULT(),built:UPGRADES.map(u=>u.id)},campus=makeWorld(s),library=campus.nodes.find(n=>n.id==='library'),plot=campus.mesh.mapSites.find(n=>n.id==='library');
assert(plot.x<5&&plot.z<6&&library.z>plot.z+plot.d/2);
const court=campus.nodes.find(n=>n.id==='court');assert(markerHeight(campus,court)>.264);
console.log('PASS:',checked,'interaction points checked in both campuses and all rooms; exact walkable endpoints, obstacle-free routes, elevation, map coordinates and library frontage.');
// Camera keeps moving continuously and never changes quality during walking.
import {cameraFollow,smoothValue,makeQuality,adaptQuality} from '../web/performance.mjs';
let cam={x:0,z:0};
assert.deepEqual(cameraFollow(cam,{x:.3,z:0},1/30,.4),cam);
for(let i=0;i<100;i++){let next=cameraFollow(cam,{x:5,z:2},1/30,.4);assert(distance(next,{x:5,z:2})<=distance(cam,{x:5,z:2})+1e-9);assert(distance(next,cam)<1);cam=next}
assert(Math.abs(distance(cam,{x:5,z:2})-.4)<.01);
assert.equal(smoothValue(1.001,1,1/30),1);
const quality=makeQuality(true,false,'auto'),scale=quality.scale,detail=quality.detail;
for(let i=0;i<10;i++)adaptQuality(quality,60,12,true);
assert.equal(quality.scale,scale);assert.equal(quality.detail,detail);
for(let i=0;i<10;i++)adaptQuality(quality,1,3,false);
assert.equal(quality.scale,scale,'external RAF throttling is not a reason to blur the scene');
for(let i=0;i<2;i++)adaptQuality(quality,60,12,false);
assert(quality.scale<scale);
console.log('PASS: continuous camera, stationary cache, quality locked during motion, no degradation from cheap rate-limited frames.');
