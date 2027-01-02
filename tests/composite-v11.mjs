import assert from 'node:assert/strict';
import {SoftwareRenderer,Mesh} from '../web/engine.mjs';
import {beginEncounter,stepEncounter,encounterFrame,encounterVisualFrame,ENCOUNTER_DURATION} from '../web/couple-animation.mjs';
import {LOVE} from '../web/romance.mjs';

const canvas=()=>({width:0,height:0,clientWidth:480,clientHeight:320,getContext(){
 const c=this;return {createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(_image,_x,_y,x,y,w,h){
  if(!c.display||c.display.length!==c.width*c.height*4)c.display=new Uint8ClampedArray(c.width*c.height*4);
  for(let i=y??0;i<(y??0)+(h??c.height);i++){const start=(i*c.width+(x??0))*4,end=start+(w??c.width)*4;c.display.set(_image.data.subarray(start,end),start)}
 }};
}});
const optimized=new SoftwareRenderer(canvas()),reference=new SoftwareRenderer(canvas());
const ground=new Mesh().plane(10,0,10,30,30,'#83b782').box(11,1,10,1,2,1,'#b28958');
const image={complete:true,naturalWidth:16,naturalHeight:16};
const data=Uint8ClampedArray.from({length:16*16*4},(_,i)=>i%4===3?(i%17===0?0:150):i%256);
for(const r of [optimized,reference]){r.setStatic(ground);r.spriteCache=new WeakMap([[image,{width:16,height:16,data}]]);}
let partial=0,full=0;
function frame(mesh,actors,night=0){
 reference.compositeRect=undefined;optimized.render(mesh,night,actors);reference.render(mesh,night,actors);
 assert.deepEqual(optimized.colors,reference.colors);assert.deepEqual(optimized.depth,reference.depth);
 assert.deepEqual(optimized.canvas.display,reference.canvas.display);
 partial+=optimized.compositePixels;full+=reference.compositePixels;
}
for(let i=0;i<20;i++){
 const x=9+i*.07;
 frame(new Mesh().ellipse(x,.02,9,.28,.25,'#447766'),[{x,z:9,image,cols:1,rows:1,col:0,row:0,height:2,breath:i%2?.004:0}]);
}
assert(optimized.compositePixels<full/20/2);
frame(new Mesh(),null);frame(new Mesh(),null);assert.equal(optimized.compositePixels,0);
for(const r of [optimized,reference])r.target=[11,0,10];
frame(new Mesh().box(10,.5,10,1,1,1,'#ffc266'),null);
assert.equal(optimized.compositePixels,optimized.colors.length);
frame(new Mesh(),null,.7);assert.equal(optimized.compositePixels,optimized.colors.length);
for(const r of [optimized,reference])r.canvas.clientWidth=320;
frame(new Mesh(),null,.7);assert.equal(optimized.compositePixels,optimized.colors.length);
for(const r of [optimized,reference])r.setStatic(new Mesh().plane(10,0,10,30,30,'#ffccaa'));
frame(new Mesh(),null,.7);
for(const hz of [12,30,60,120]){
 const s=beginEncounter({x:0,z:0},{x:1,z:1});let exit=false;
 for(let i=0;i<hz*LOVE.encounter;i++){
  const before=encounterFrame(s);stepEncounter(s,ENCOUNTER_DURATION/(LOVE.encounter*hz));
  assert.equal(encounterVisualFrame(s,0).pose,before.pose);
  assert.equal(encounterVisualFrame(s,1).pose,encounterFrame(s).pose);
  exit ||= encounterFrame(s).pose==='exit';
 }
 assert(exit);assert(encounterFrame(s).done);
}
console.log('PASS: compositor incremental, cor/profundidade/upload idênticos em movimento, transparência, desaparecimento, pan, noite, resize e troca de mapa; encontro sincronizado a quatro frequências. Pixels compostos:',partial,'/',full);
