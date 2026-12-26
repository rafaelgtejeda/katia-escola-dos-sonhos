import assert from 'node:assert/strict';
import {DEFAULT,UPGRADES} from '../web/model.mjs';
import {makeWorld} from '../web/world.mjs';
import {SoftwareRenderer,Mesh,spriteProjection,spriteRows,OCCLUDED_ALPHA} from '../web/engine.mjs';
import {spatialCollision} from '../web/performance.mjs';
const context={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};
const canvas=()=>({clientWidth:430,clientHeight:800,width:0,height:0,getContext:()=>context});
let points=0;
for(const campus of ['municipal','jardim']){
 const w=makeWorld({...DEFAULT(),campus,built:UPGRADES.map(u=>u.id)}),r=new SoftwareRenderer(canvas()),solid=spatialCollision(w.blocks,w.bounds);r.setStatic(w.mesh);r.half=8.3;r.yaw=.78;
 for(const n of w.nodes.filter(n=>n.kind==='enter')){
  assert(!solid(n.x,n.z,.46));r.target=[n.x,.6,n.z];r.render(new Mesh());
  const rect=spriteProjection(r,{...n,height:2.48,image:{naturalWidth:384,naturalHeight:384},cols:1,rows:1});let visible=0;
  for(let i=1;i<=9;i++){const y=rect.top+(rect.bottom-rect.top)*i/10,x=(rect.left+rect.right)/2,index=Math.floor(y/r.height*r.canvas.height)*r.canvas.width+Math.floor(x/r.width*r.canvas.width),depth=spriteRows(rect,y).depth+r.target.reduce((a,b,j)=>a+b*r.view[j],0);if(depth+.008>=r.depth[index])visible++}
  assert(visible>=8,campus+'/'+n.id+' default camera only '+visible+'/9 visible');points++;
 }
}
// Synthetic sprite behind a roof: hidden pixels are blended only for the flagged
// walking avatar. Unobstructed pixels and seated/other sprites stay unchanged.
const r=new SoftwareRenderer(canvas());r.target=[0,.6,0];r.half=4;r.resize();r.basis();
const image={complete:true,naturalWidth:2,naturalHeight:2},data=new Uint8ClampedArray(16);for(let i=0;i<16;i+=4){data[i]=255;data[i+3]=255}
r.spriteCache=new WeakMap([[image,{width:2,height:2,data}]]);
const sprite={x:0,z:0,height:2.48,image,cols:1,rows:1,col:0,row:0};
const rect=spriteProjection(r,sprite),x=Math.floor((rect.left+rect.right)/2*r.canvas.width/r.width),y=Math.floor((rect.top+rect.bottom)/2*r.canvas.height/r.height),index=y*r.canvas.width+x;
r.colors.fill(0xff000000);r.depth.fill(1e6);r.drawSprite(sprite);assert.equal(r.image.data[index*4],0);
r.drawSprite({...sprite,revealOccluded:true});assert.equal(r.image.data[index*4],Math.round(255*OCCLUDED_ALPHA));
r.colors.fill(0xff000000);r.depth.fill(-1e6);r.drawSprite({...sprite,revealOccluded:true});assert.equal(r.image.data[index*4],255);
console.log('PASS: '+points+' built entrances at default camera, open canteen entrance, CPU occluded-only visibility and unchanged normal sprites.');
