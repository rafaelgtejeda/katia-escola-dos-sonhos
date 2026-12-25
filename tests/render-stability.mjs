import assert from 'node:assert/strict';
import {SoftwareRenderer,Mesh} from '../web/engine.mjs';
import {renderDimensions,exposedRects,scrollBuffer,projectionShift,sampleSprite} from '../web/render-stability.mjs';
import {makeQuality,adaptQuality} from '../web/performance.mjs';
import {makeWorld} from '../web/world.mjs';
import {DEFAULT} from '../web/model.mjs';
// Regressions: resolution must be close to device CSS resolution, with a strict
// limit on downscaling and no loss of detail during camera motion.
for(const [w,h,dpr] of [[390,844,2.75],[430,932,3],[360,800,2],[1366,768,1]]){
 for(const software of [true,false]){
  const q=makeQuality(w<700,software,'auto'),first=renderDimensions(w,h,{software,scale:q.scale,dpr});
  for(let i=0;i<20;i++)adaptQuality(q,60,10,true);
  assert.deepEqual(renderDimensions(w,h,{software,scale:q.scale,dpr}),first);
  for(let i=0;i<20;i++)adaptQuality(q,60,10,false);
  assert(q.scale>=.90);assert(first.width>=Math.min(w,software?1100:w)*.84);
 }
}
const W=9,H=7;
for(let dx=-3;dx<=3;dx++)for(let dy=-3;dy<=3;dy++){
 const original=Int32Array.from({length:W*H},(_,i)=>i+1),shifted=original.slice();
 scrollBuffer(shifted,W,H,dx,dy,-1);
 const rects=exposedRects(W,H,dx,dy);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const sx=x-dx,sy=y-dy,valid=sx>=0&&sx<W&&sy>=0&&sy<H;
  assert.equal(shifted[y*W+x],valid?original[sy*W+sx]:-1);
  assert.equal(rects.some(r=>x>=r.x0&&x<=r.x1&&y>=r.y0&&y<=r.y1),!valid);
 }
}
function fakeCanvas(w=320,h=240){return {width:0,height:0,clientWidth:w,clientHeight:h,getContext:()=>({createImageData:(width,height)=>({data:new Uint8ClampedArray(width*height*4)}),putImageData(){}})}}
const renderer=new SoftwareRenderer(fakeCanvas()),reference=new SoftwareRenderer(fakeCanvas());
const scene=makeWorld(DEFAULT()).mesh,empty=new Mesh();
renderer.half=reference.half=9;
renderer.target=reference.target=[9, .6, 10];
renderer.setStatic(scene);reference.setStatic(scene);
renderer.render(empty);reference.render(empty);
assert.deepEqual(renderer.staticColors,reference.staticColors);
let worstMismatch=0;
for(const [dx,dz] of [[.16,.14],[.35,-.12],[-.19,.15],[-.40,-.16],[.35,.22],[6,1]]){
 renderer.target=[renderer.target[0]+dx,.6,renderer.target[2]+dz];renderer.basis();
 const shift=projectionShift(renderer,renderer.staticView);assert(Math.abs(shift.x-Math.round(shift.x))<1e-4);assert(Math.abs(shift.y-Math.round(shift.y))<1e-4);
 renderer.render(empty,0,null,true);
 reference.target=renderer.target.slice();reference.staticView=null;reference.render(empty);
 let mismatch=0,depthMismatch=0;
 for(let i=0;i<renderer.staticColors.length;i++){
  if(renderer.staticColors[i]!==reference.staticColors[i])mismatch++;
  if(Math.abs(renderer.staticDepth[i]-reference.staticDepth[i])>.0001)depthMismatch++;
 }
 // Triangle tie-breaking on coplanar boundaries may differ within 1 pixel.
 worstMismatch=Math.max(worstMismatch,mismatch/renderer.staticColors.length);
 assert(mismatch/renderer.staticColors.length<.006,'cached movement must match full image');
 assert(depthMismatch/renderer.staticColors.length<.006,'cached movement must match full depth');
}
assert(renderer.scrollStaticRenders>=5);assert.equal(renderer.fullStaticRenders,1);
renderer.yaw+=.2;renderer.render(empty);assert.equal(renderer.fullStaticRenders,2);
renderer.render(empty,.3);assert.equal(renderer.fullStaticRenders,3);
// Bilinear filtering must blend only the current atlas cell and preserve
// edge alpha rather than borrowing neighboring animation frames.
const src=new Uint8ClampedArray([255,0,0,255,0,0,255,0,0,255,0,255,255,255,255,255]);
const result=sampleSprite(src,4,.5,0,0,0,1,0,[0,0,0,0]);
assert.equal(result[0],255);assert.equal(result[1],0);assert.equal(result[2],0);assert.equal(result[3],.5);
assert.deepEqual(sampleSprite(src,4,1.5,0,0,0,1,0,[0,0,0,0]),[0,0,0,0]);
console.log('PASS: stable high-resolution policy, 49 signed scroll directions, cached pixels/depth vs full render, rotation/lighting invalidation and sprite filtering. Worst pixel mismatch:',(worstMismatch*100).toFixed(3)+'%');
