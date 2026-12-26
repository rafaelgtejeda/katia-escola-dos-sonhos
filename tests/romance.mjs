import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LOVE,LOVE_BENCH,activateLove,loveStatus,seatedFrame,seatedActor,seatedLabelPoint,seatedHit,timeLabel} from '../web/romance.mjs';
import {DEFAULT,saveGame,loadGame} from '../web/model.mjs';
import {makeWorld} from '../web/world.mjs';
import {spriteDrawOrder,spriteProjection,spriteRows,Renderer,SoftwareRenderer,Mesh} from '../web/engine.mjs';
const now=1000000,s=DEFAULT(),cash=s.cash;
assert.equal(loveStatus(s,now).multiplier,1);
assert(activateLove(s,now));
assert.equal(s.cash,cash);
assert.equal(loveStatus(s,now+59999).multiplier,1.5);
assert.equal(loveStatus(s,now+60000).multiplier,1);
assert(!activateLove(s,now+179999));
const store={data:{},getItem(k){return this.data[k]},setItem(k,v){this.data[k]=v}};
saveGame(s,store);
assert.equal(loveStatus(loadGame(store,now+30000),now+30000).active,30000);
assert(activateLove(s,now+180000));
assert.equal(loveStatus({love:{until:'oops',readyAt:NaN}},now).multiplier,1);
assert.equal(timeLabel(59001),'1:00');
assert.deepEqual(seatedFrame(0),{row:0,col:0});assert.deepEqual(seatedFrame(.8),{row:1,col:0});assert.deepEqual(seatedFrame(-.8),{row:0,col:1});assert.deepEqual(seatedFrame(Math.PI),{row:1,col:1});
let w=makeWorld(s);assert.equal(w.romanceBench,LOVE_BENCH);assert.equal(w.nodes.filter(n=>n.kind==='romance').length,1);
assert(!makeWorld(s,'library').romanceBench);assert(!makeWorld({...s,campus:'jardim'}).romanceBench);
assert.deepEqual(spriteDrawOrder({project:x=>({depth:x})},[{x:2},{x:1}]),[{x:1},{x:2}]);
for(const asset of ['rafael-seated.webp','katia-seated.webp']){assert(readFileSync('web/assets/'+asset).length>1000);assert(readFileSync('web/sw.js','utf8').includes('/assets/'+asset))}
console.log('PASS: romance duration, cooldown, persistence, camera angles, single bench, sprite layering and offline assets.');

for(const yaw of [0,.78,1.57,2.35,Math.PI,-.78,-1.57,-2.35]){
 const renderer={yaw,pitch:.75,target:[15.2,0,27.5],half:4,width:400,height:600,project:Renderer.prototype.project};
 Renderer.prototype.basis.call(renderer);
 for(const person of ['rafael','katia']){
  const actor=seatedActor(person,LOVE_BENCH[person],{naturalWidth:768,naturalHeight:768},yaw),rect=spriteProjection(renderer,actor);
  const hip=renderer.project(actor.x,actor.seat.height,actor.z+.06),foot=renderer.project(actor.x,.07,actor.z+actor.seat.forward);
  assert.equal(rect.split.y,hip.y);assert(Math.abs(rect.left+(rect.right-rect.left)*actor.seat.anchorX-hip.x)<1e-8);
  assert.equal(rect.bottom,Math.max(foot.y,hip.y+1));assert(rect.top<rect.split.y&&rect.split.y<rect.bottom);
  assert.equal(spriteRows(rect,rect.top).v,0);assert.equal(spriteRows(rect,rect.split.y).v,actor.seat.anchorY);assert.equal(spriteRows(rect,rect.bottom).v,1);
  assert(Number.isFinite(rect.split.depth));
 }
}
console.log('PASS: seat contact anchors and continuous depth/UV mapping over eight camera rotations.');

// Depth regression on the real plaza mesh, not only an isolated projection.
const context={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};
for(const yaw of [.78,-.78,Math.PI]){
 const canvas={clientWidth:420,clientHeight:420,width:0,height:0,getContext:()=>context},r=new SoftwareRenderer(canvas);
 r.yaw=yaw;r.target=[15.2,.7,27.5];r.half=3;r.basis();r.setStatic(w.mesh);r.render(new Mesh(),0,null,true);
 const actor=seatedActor('rafael',LOVE_BENCH.rafael,{naturalWidth:768,naturalHeight:768},yaw),rect=spriteProjection(r,actor);
 const y=rect.split.y+(rect.bottom-rect.split.y)*.45,x=rect.left+(rect.right-rect.left)*.5;
 const value=spriteRows(rect,y).depth+r.target.reduce((sum,v,i)=>sum+v*r.view[i],0);
 const i=Math.floor(y*r.canvas.height/r.height)*r.canvas.width+Math.floor(x*r.canvas.width/r.width);
 if(Math.abs(yaw)<1)assert(value>=r.depth[i]-.04,'front legs must not be hidden behind bench');
 else assert(value<r.depth[i],'rear backrest correctly occludes seated legs');
 const label=seatedLabelPoint(rect,x,32);assert(label.y+16<rect.top);assert(seatedHit(rect,x,(rect.top+rect.bottom)/2));assert(!seatedHit(rect,x,rect.top-1));
}
console.log('PASS: real bench occlusion, label clearance and direct avatar touch target.');
