// Frozen Beta 8 CPU sprite reference for breathing pixel parity.
import assert from 'node:assert/strict';
import {SoftwareRenderer,Mesh,spriteProjection,spriteRows,localLight,lerp} from '../web/engine.mjs';
import {sampleSprite,spriteSampleAxis,samplePreparedSprite} from '../web/render-stability.mjs';
import {advanceRestVisual,coupleMotionFrame,sleepingSprite,coupleBedSprite,COUPLE_ATLAS} from '../web/bed-sprites.mjs';
import {BED,REST_DURATION} from '../web/night-routine.mjs';
import {CallbackDiagnostics} from '../web/performance.mjs';
import {cityPupilPlan,recreationPlan} from '../web/npc-activities.mjs';
import {makeWorld} from '../web/world.mjs';
import {DEFAULT} from '../web/model.mjs';
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const reference={drawSprite(sprite,night=0){
 if(!sprite?.image?.complete||!sprite.image.naturalWidth)return;
 let r=spriteProjection(this,sprite),W=this.canvas.width,H=this.canvas.height,sxScale=W/this.width,syScale=H/this.height,L=r.left*sxScale,R=r.right*sxScale,T=r.top*syScale,B=r.bottom*syScale;
 const left=Math.max(0,Math.floor(L)),right=Math.min(W,Math.ceil(R)),top=Math.max(0,Math.floor(T)),bottom=Math.min(H,Math.ceil(B));
 if(left>=right||top>=bottom||R<=L||B<=T)return;
 if(!this.spriteCache?.has(sprite.image))SoftwareRenderer.prototype.prepareSpriteImage.call(this,sprite.image);let atlas=this.spriteCache.get(sprite.image);
 let base=dot(this.target,this.view),cols=sprite.cols||4,rows=sprite.rows||4,aw=atlas.width/cols,ah=atlas.height/rows,src=atlas.data,dst=this.image.data;
 let sx0=sprite.col*aw,sy0=sprite.row*ah,sample=[0,0,0,0],minSX=Math.ceil(sx0),minSY=Math.ceil(sy0),maxSX=Math.max(minSX,Math.ceil(sx0+aw)-1),maxSY=Math.max(minSY,Math.ceil(sy0+ah)-1),local=night>0?localLight(sprite.x,.9,sprite.z,this.lights).power:0;
 const columns=sprite.breath?null:Array.from({length:right-left},(_,i)=>{
  const u=(left+i+.5-L)/(R-L);return u<0||u>=1?null:spriteSampleAxis(sx0+(sprite.flipX?1-u:u)*aw-.5,minSX,maxSX);
 });
 const tintR=1-night*.60+night*local*.84,tintG=1-night*.43+night*local*.72,tintB=1-night*.22+night*local*.45,outfit=sprite.outfit;
 for(let y=top;y<bottom;y++){let row=spriteRows(r,(y+.5)/syScale),v=row.v;if(v<0||v>=1)continue;let sy=sy0+v*ah-.5,depth=base+row.depth,breathY=0;
 if(sprite.breath){const by=Math.max(0,1-Math.abs((v-.58)/.23));breathY=sprite.breath*by*by*(ah-1)}
 const rowSample=columns?spriteSampleAxis(sy,minSY,maxSY):null;
 for(let x=left;x<right;x++){let ind=y*W+x;if(depth+0.008<this.depth[ind])continue;
 if(columns){const column=columns[x-left];if(!column)continue;samplePreparedSprite(src,atlas.width,column,rowSample,sample)}
 else {const u=(x+.5-L)/(R-L);if(u<0||u>=1)continue;const sx=sx0+(sprite.flipX?1-u:u)*aw-.5;let sampleY=sy;if(breathY){const bx=Math.max(0,1-Math.abs((u-.48)/.32));sampleY-=breathY*bx*bx}sampleSprite(src,atlas.width,sx,sampleY,minSX,minSY,maxSX,maxSY,sample)}
 let a=sample[3];if(a<.035)continue;
 let di=ind*4,red=sample[0],green=sample[1],blue=sample[2];if(outfit){const r=red/255,g=green/255,b=blue/255,mask=clamp((Math.min(g,b)-r-.025)*7,0,1)*clamp((g-.18)*7,0,1);
  if(mask){const value=Math.max(g,b)*1.16*255;red=lerp(red,value*outfit[0],mask);green=lerp(green,value*outfit[1],mask);blue=lerp(blue,value*outfit[2],mask)}}
 if(night>0||outfit){red=clamp(red*tintR,0,255);green=clamp(green*tintG,0,255);blue=clamp(blue*tintB,0,255);}
 
 dst[di]=Math.round(red*a+dst[di]*(1-a));dst[di+1]=Math.round(green*a+dst[di+1]*(1-a));dst[di+2]=Math.round(blue*a+dst[di+2]*(1-a));dst[di+3]=Math.round((a+dst[di+3]/255*(1-a))*255);
 }}
 }}.drawSprite;
const canvas=()=>({width:0,height:0,clientWidth:480,clientHeight:680,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})});
const r=new SoftwareRenderer(canvas()),ref=new SoftwareRenderer(canvas());ref.drawSprite=reference;
const image={complete:true,naturalWidth:128,naturalHeight:128};
let seed=1;const data=Uint8ClampedArray.from({length:128*128*4},()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>24));
for(const v of [r,ref]){v.target=[BED.x,.7,BED.z];v.half=3;v.spriteCache=new WeakMap([[image,{width:128,height:128,data}]]);}
for(const hz of [12,30,60,120]){
 let t=0,old=0,steps=0;
 while(t<REST_DURATION){t=advanceRestVisual(t,1/hz);const f=coupleMotionFrame(t).index;assert(f-old<=1);old=f;steps++;assert(steps<2000)}
 assert(Math.abs(steps/hz-REST_DURATION)<.2);
}
let t=0;for(const delta of [1,2,5,3,.016]){const before=t;t=advanceRestVisual(t,delta);assert(t-before<=.0840001)}
assert(t<.5);
assert(advanceRestVisual(1,999,true)<=1.25);assert.equal(advanceRestVisual(1,-5),1);
let n=0,oldMs=0,newMs=0;
for(let a=0;a<8;a++){
 for(const v of [r,ref]){v.yaw=Math.PI/4-a*Math.PI/4;v.basis()}
 const fixed=sleepingSprite(r,image,0).rect;
 for(const time of [0,.7,1.6,3]){
  const sp=sleepingSprite(r,image,time);assert.deepEqual(sp.rect,fixed);assert(Math.abs(sp.breath)<=.003);
  assert.equal(sleepingSprite(r,image,time,true).breath,0);
  for(const v of [r,ref]){v.colors.fill(0xFF998877);v.depth.fill(-1e9)}
  const start=performance.now();ref.drawSprite(sp,.5);oldMs+=performance.now()-start;
  const next=performance.now();r.drawSprite(sp,.5);newMs+=performance.now()-next;
  assert.deepEqual(r.colors,ref.colors);n++;
 }
}
for(const v of [r,ref]){v.setStatic(new Mesh());v.render(new Mesh(),0,coupleBedSprite(v,image,0,BED,COUPLE_ATLAS,.006))}
assert.deepEqual(r.colors,ref.colors);assert.equal(r.lastRenderMetrics.cacheMode,'integral');
r.render(new Mesh(),0,coupleBedSprite(r,image,1,BED,COUPLE_ATLAS,.006));assert.equal(r.lastRenderMetrics.cacheMode,'reuso');assert(r.lastRenderMetrics.pixels<r.colors.length);
const diag=new CallbackDiagnostics();for(let i=0;i<70;i++)diag.record(i*40,2,i%2===0,{renderBreakdown:{cacheMode:i===0?'integral':'reuso',staticMs:2,composeMs:1,geometryMs:3,spriteMs:4,uploadMs:5}});
const details=diag.report(30).renderBreakdown;assert.equal(details.count,35);assert.equal(details.full,1);assert.equal(details.spriteMs,4);assert.equal(details.uploadMs,5);
const s={...DEFAULT(),minutes:1120};const world=makeWorld(s,'city');
const options=Array.from({length:5},(_,i)=>cityPupilPlan({id:'student1'},world,i));
assert.equal(new Set(options.map(x=>x.activity)).size,5);assert(options.every(x=>x.node));assert(options.some(x=>x.activity==='read')&&options.some(x=>x.activity==='hop'));
console.log('PASS: bounded sleep timeline at four rates, pause/stall, 8 anchored orientations, '+n+' exact breathing frames, CPU phase metrics only rendered, 5 city leisure activities. Sprite benchmark ms (synthetic): '+oldMs.toFixed(1)+' → '+newMs.toFixed(1));
