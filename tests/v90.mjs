import assert from 'node:assert/strict';
import {MotionTrack,npcVisualPosition,FixedStepper,sceneLights} from '../web/performance.mjs';
import {atlasUVBounds} from '../web/render-stability.mjs';
import {showWorldLabel} from '../web/hud-layout.mjs';
import {DEFAULT,loadGame,saveGame} from '../web/model.mjs';
import {makeWorld} from '../web/world.mjs';
import {SoftwareRenderer,Mesh} from '../web/engine.mjs';
// Fixed-step interpolation at different display refresh rates. Never advances
// simulation ahead of the authoritative position or crosses a blocked point.
for(const rate of [30,60,90,120,144]){
 let p={x:2,z:3},track=new MotionTrack(p),stepper=new FixedStepper(),last=2;
 for(let i=0;i<rate*3;i++){
  stepper.advance(1/rate,dt=>{track.begin(p);p.x+=dt*3.6;p.z+=dt*.5});
  const vis=track.sample(p,stepper.carry/stepper.step);
  assert(vis.x>=last-1e-8&&vis.x<=p.x+1e-8);
  assert(p.x-vis.x<=.061);last=vis.x;
 }
 assert(Math.abs(p.x-12.8)<1e-8);
 track.snap({x:20,z:10});assert.deepEqual(track.sample({x:20,z:10},0),{x:20,z:10});
 track.begin({x:20,z:10});assert.deepEqual(track.sample({x:21,z:11},.5,()=>true),{x:21,z:11});
}
assert.deepEqual(npcVisualPosition({prevX:1,prevZ:2,x:3,z:4},.025),{x:2,z:3});
assert.deepEqual(npcVisualPosition({x:3,z:4},0),{x:3,z:4});
for(const [w,h,cols,rows] of [[2048,2048,4,4],[1025,1023,4,4],[768,768,2,2],[384,768,1,1]]){
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const uv=atlasUVBounds(w,h,cols,rows,col,row);
  assert(uv.u0>=col/cols&&uv.u1<=(col+1)/cols+.5/w&&uv.v0>=row/rows&&uv.v1<=(row+1)/rows+.5/h);
  assert(uv.u0<=uv.u1&&uv.v0<=uv.v1);
  assert(Math.abs(uv.u0*w-.5-Math.ceil(col*w/cols))<1e-7);
  assert(Math.abs(uv.u1*w+.5-Math.ceil((col+1)*w/cols))<1e-7);
 }
}
const node={id:'library',x:15,z:10},pos={x:3,z:4};
assert(showWorldLabel(node,pos));assert(!showWorldLabel(node,pos,{focused:true}));
for(const key of ['nearId','targetId','journeyId'])assert(showWorldLabel(node,pos,{focused:true,[key]:'library'}));
assert(showWorldLabel(node,{x:12,z:10},{focused:true}));
const state=DEFAULT(),storage={data:{},getItem(k){return this.data[k]||null},setItem(k,v){this.data[k]=v}};
assert(saveGame(state,storage));assert.equal(loadGame(storage).focusLabels,false);
state.focusLabels=true;assert(saveGame(state,storage));assert.equal(loadGame(storage).focusLabels,true);
state.focusLabels='true';assert(saveGame(state,storage));assert.equal(loadGame(storage).focusLabels,false);
// At night in the real municipal scene, camera motion cannot invalidate lighting
// just because the nearest twelve lights change. Verify image and depth parity.
const world=makeWorld(DEFAULT());assert(world.lights.length>12);
const canvas=()=>({clientWidth:240,clientHeight:340,width:0,height:0,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})});
const a=new SoftwareRenderer(canvas()),b=new SoftwareRenderer(canvas()),legacy=new SoftwareRenderer(canvas()),empty=new Mesh();
for(const r of [a,b,legacy]){r.setStatic(world.mesh);r.half=8.3;r.target=[8,.6,12];r.lights=r===legacy?sceneLights(world.lights,{x:8,z:12},false):world.lights;r.render(empty,1)}
const selection=new Set();
for(let i=0;i<16;i++){
 // Include the eastern campus after adding the new transit light, so the
 // legacy nearest-12 selection still crosses multiple boundaries.
 const cam={x:8+i*1.1,z:12+i*.6};
 selection.add(sceneLights(world.lights,cam,false).map(l=>world.lights.indexOf(l)).sort((x,y)=>x-y).join(','));
 legacy.lights=sceneLights(world.lights,cam,false);legacy.target=[cam.x,.6,cam.z];legacy.basis();legacy.render(empty,1,null,true);
 a.lights=sceneLights(world.lights,cam,true);assert.equal(a.lights,world.lights);
 a.target=[cam.x,.6,cam.z];a.basis();a.render(empty,1,null,true);
 b.target=a.target.slice();b.staticView=null;b.render(empty,1);
 let mismatch=0;for(let k=0;k<a.staticColors.length;k++)if(a.staticColors[k]!==b.staticColors[k]||Math.abs(a.staticDepth[k]-b.staticDepth[k])>.0001)mismatch++;
 assert(mismatch/a.staticColors.length<.006);
}
assert(selection.size>1);assert(legacy.fullStaticRenders>a.fullStaticRenders);assert.equal(a.fullStaticRenders,1);assert(a.scrollStaticRenders>=14);
console.log('PASS: 30–144 Hz visual interpolation, collision fallback and scene reset, synchronized NPC positions, atlas isolation, saved label preference and nighttime cache parity. Full night renders:',a.fullStaticRenders,'vs',legacy.fullStaticRenders,'with old light selection; full reference',b.fullStaticRenders);
