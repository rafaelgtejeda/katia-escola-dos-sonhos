// Visual regression: the actual scene depth must not cut the home interaction
// ring or the standing avatar when seen from the entrance or either side.
import assert from 'node:assert/strict';
import {DEFAULT} from '../web/model.mjs';
import {validateSnapshot} from '../web/save-tools.mjs';
import {CITY_SPAWN,CITY_ROOMS,HOME_ENTRANCE,visitCity,enterCityRoom,exitCityRoom} from '../web/city.mjs';
import {makeWorld} from '../web/world.mjs';
import {spatialCollision} from '../web/performance.mjs';
import {MARKER_RADIUS,markerHeight,groundOffset,canInteract,segmentFree,planWalk} from '../web/navigation.mjs';
import {SoftwareRenderer,Mesh,spriteProjection,spriteRows} from '../web/engine.mjs';

const state=DEFAULT(),world=makeWorld(state,'city'),node=world.nodes.find(n=>n.id==='home');
const solid=spatialCollision(world.blocks,world.bounds),landing=HOME_ENTRANCE.landing,returnPoint=CITY_ROOMS['city-home'].exit;
const legacy={x:22.3,z:20.4},legacyReturn={x:22.3,z:20.8};
assert.deepEqual({x:node.x,z:node.z},HOME_ENTRANCE.marker);
const maxRadius=MARKER_RADIUS+.08;
assert(Math.abs(node.x-landing.x)+maxRadius<landing.w/2);
assert(Math.abs(node.z-landing.z)+maxRadius<landing.d/2);
for(const point of [node,returnPoint,legacy,legacyReturn]){
 assert(!solid(point.x,point.z,.46),'entrance must be navigable');
 assert(canInteract(point,node)&&segmentFree(point,node,solid));
 assert(planWalk(CITY_SPAWN,point,solid,world.bounds).length);
}
assert(visitCity(state));state.city.position={...legacy};state.city.owned=['rose'];state.city.outfit='rose';state.city.balance=42;
const restored=validateSnapshot(state);
assert.deepEqual(restored.city.position,legacy);assert.equal(restored.city.outfit,'rose');
assert(enterCityRoom(restored,'city-home'));assert(exitCityRoom(restored));
assert.deepEqual(restored.city.position,returnPoint);assert.equal(restored.city.balance,42);

const canvas=(width,height)=>({clientWidth:width,clientHeight:height,width:0,height:0,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})});
function pixel(renderer,x,y){
 return Math.floor(y/renderer.height*renderer.canvas.height)*renderer.canvas.width+Math.floor(x/renderer.width*renderer.canvas.width)
}
const points=[node,returnPoint,legacy,legacyReturn];
const frontAngles=[0,1,2,6,7]; // rear views may legitimately be occluded by the house itself.
let checkedSprites=0,checkedRings=0;
for(const [width,height] of [[430,800],[844,390]]){
 const r=new SoftwareRenderer(canvas(width,height));r.setStatic(world.mesh);r.half=8.3;r.lights=world.lights;
 for(const a of frontAngles){
  r.yaw=a*Math.PI/4;
  for(const point of points){
   r.target=[point.x,.6,point.z];r.render(new Mesh());
   const rect=spriteProjection(r,{...point,height:2.48,baseY:.07+groundOffset(world,point),image:{naturalWidth:384,naturalHeight:768},cols:1,rows:1});
   const base=r.target.reduce((sum,v,i)=>sum+v*r.view[i],0);
   let visible=0;
   for(let i=1;i<=9;i++)for(let j=1;j<=5;j++){
    const y=rect.top+(rect.bottom-rect.top)*i/10,x=rect.left+(rect.right-rect.left)*j/6;
    if(spriteRows(rect,y).depth+base+.008>=r.depth[pixel(r,x,y)])visible++;
   }
   assert.equal(visible,45,`Kátia clipped at ${point.x},${point.z} / angle ${a} / ${width}x${height}`);checkedSprites++;
  }
  // Render the same two depth-tested disks used by nodeMarkers(), with both
  // inactive and active sizes; compare ring pixels with the static scene.
  r.target=[node.x,.6,node.z];
  for(const active of [false,true])for(const night of [0,1]){
   const radius=MARKER_RADIUS+(active?.08:0),y=markerHeight(world,node),marker=new Mesh();
   marker.ellipse(node.x,y,node.z,radius,radius,active?'#2c8a72':'#759d86',16);
   marker.ellipse(node.x,y+.008,node.z,radius*.69,radius*.69,active?'#e8ffe3':'#f6f1d5',16);
   r.render(marker,night);
   for(let i=0;i<32;i++){
    const angle=i*Math.PI/16,rad=radius*.84,q=r.project(node.x+rad*Math.cos(angle),y,node.z+rad*Math.sin(angle)),idx=pixel(r,q.x,q.y);
    assert.notEqual(r.colors[idx],r.staticColors[idx],`marker clipped at angle ${a}, sector ${i}, active=${active}, night=${night}`);
   }
   checkedRings++;
  }
 }
}
console.log(`PASS: house entrance, legacy saves, free landing, return flow, ${checkedSprites} fully visible sprite views and ${checkedRings} complete marker renderings (day/night, active/inactive, phone portrait/landscape).`);
