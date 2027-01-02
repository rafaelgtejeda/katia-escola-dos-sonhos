import assert from 'node:assert/strict';
import {Renderer,SoftwareRenderer} from '../web/engine.mjs';
import {sampleSprite} from '../web/render-stability.mjs';
import {DEFAULT} from '../web/model.mjs';
import {pupilScene} from '../web/npc-activities.mjs';
import {STUDENTS} from '../web/npc.mjs';
// Reference exactly matches the previous premultiplied four-tap implementation.
function reference(src,stride,x,y,minX,minY,maxX,maxY,out){
 x=Math.max(minX,Math.min(maxX,x));y=Math.max(minY,Math.min(maxY,y));
 const x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(maxX,x0+1),y1=Math.min(maxY,y0+1),u=x-x0,v=y-y0;
 const i00=(y0*stride+x0)*4,i10=(y0*stride+x1)*4,i01=(y1*stride+x0)*4,i11=(y1*stride+x1)*4;
 const w00=(1-u)*(1-v)*src[i00+3]/255,w10=u*(1-v)*src[i10+3]/255,w01=(1-u)*v*src[i01+3]/255,w11=u*v*src[i11+3]/255;
 const a=w00+w10+w01+w11;
 if(a){const inv=1/a;for(let c=0;c<3;c++)out[c]=(src[i00+c]*w00+src[i10+c]*w10+src[i01+c]*w01+src[i11+c]*w11)*inv}else out[0]=out[1]=out[2]=0;
 out[3]=a;return out;
}
let seed=23;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const src=Uint8ClampedArray.from({length:16*16*4},(_,i)=>i%4===3&&i<512?0:Math.floor(rand()*256));
for(let i=0;i<20000;i++){const x=rand()*20-2,y=rand()*20-2;assert.deepEqual(sampleSprite(src,16,x,y,1,1,14,14,[]),reference(src,16,x,y,1,1,14,14,[]))}
const canvas={clientWidth:390,clientHeight:844,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})})};
const r=new SoftwareRenderer(canvas);
for(let i=0;i<400;i++){r.yaw=rand()*6.28;r.target=[rand()*30,.6,rand()*30];r.basis();const p=[rand()*30,rand()*6,rand()*30],d=p.map((x,j)=>x-r.target[j]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);const q=Renderer.prototype.project.call(r,...p);assert.deepEqual(q,{x:r.width*(.5+dot(d,r.right)/r.halfW/2),y:r.height*(.5-dot(d,r.up)/r.half/2),depth:dot(d,r.view)})}
// Offscreen sprites must not allocate canvas/atlas memory.
r.drawSprite({x:1e6,z:1e6,height:2,image:{complete:true,naturalWidth:64,naturalHeight:64}});
assert.equal(r.spriteCache,undefined);
for(const day of [5,10,15])for(let minute=1100;minute<1185;minute++)for(const student of STUDENTS){const s={...DEFAULT(),day,minutes:minute};assert(['city-boutique','city-gym'].includes(pupilScene(s,student.id)))}
console.log('PASS: 20,000 exact RGBA samples, 400 exact camera projections, offscreen atlas avoidance and rain-aware city timetable.');
