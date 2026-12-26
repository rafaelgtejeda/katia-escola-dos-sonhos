import assert from 'node:assert/strict';
import {DEFAULT,UPGRADES} from '../web/model.mjs';
import {makeWorld} from '../web/world.mjs';
import {SoftwareRenderer,Mesh,spriteProjection,spriteRows} from '../web/engine.mjs';
import {spatialCollision} from '../web/performance.mjs';
import {segmentFree} from '../web/navigation.mjs';
const canvas={clientWidth:430,clientHeight:800,width:0,height:0,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})};
const w=makeWorld({...DEFAULT(),built:UPGRADES.map(x=>x.id)}),solid=spatialCollision(w.blocks,w.bounds),r=new SoftwareRenderer(canvas);r.setStatic(w.mesh);r.half=8.3;
const lab=w.nodes.find(x=>x.id==='lab'),canteen=w.nodes.find(x=>x.id==='canteen'),site=w.mesh.mapSites.find(x=>x.id==='lab');
assert(lab.x>20&&Math.abs(lab.x-canteen.x)>12,'separate building districts');
assert(site.z+site.d/2<lab.z-2.5,'marker on spacious forecourt, not under awning');
assert(segmentFree(lab,{x:27.5,z:21.35},solid,.46));assert(segmentFree(lab,{x:23.3,z:24},solid,.46));
function visible(pos,yaw){r.target=[pos.x,.6,pos.z];r.yaw=yaw;r.render(new Mesh());const rect=spriteProjection(r,{...pos,height:2.48,image:{naturalWidth:384,naturalHeight:768},cols:1,rows:1});let count=0;for(let i=1;i<=9;i++)for(let j=1;j<=5;j++){const y=rect.top+(rect.bottom-rect.top)*i/10,x=rect.left+(rect.right-rect.left)*j/6,index=Math.floor(y/r.height*r.canvas.height)*r.canvas.width+Math.floor(x/r.width*r.canvas.width),d=spriteRows(rect,y).depth+r.target.reduce((v,b,k)=>v+b*r.view[k],0);if(d+.008>=r.depth[index])count++}return count}
for(let a=0;a<8;a++)assert.equal(visible(lab,a*Math.PI/4),45,'whole sprite unobstructed across all eight angles');
for(let dx=0;dx<=3.0;dx+=.5)for(let dz=-.5;dz<=.5;dz+=.5){let p={x:lab.x+dx,z:lab.z+dz};assert(!solid(p.x,p.z,.46),'clear approach');assert(visible(p,.78)>=43,'clear sprite on approach')}
console.log('PASS: separate lab and canteen, unobstructed lab plaza at eight rotations, safe walkway and full-depth sprite.');
