import assert from 'node:assert/strict';
import {Mesh,SoftwareRenderer,spriteProjection} from '../web/engine.mjs';
import {makeWorld,wavingFlag} from '../web/world.mjs';
import {DEFAULT} from '../web/model.mjs';
import {groundOffset} from '../web/navigation.mjs';
import {stableLabelPosition} from '../web/hud-layout.mjs';
const panel=new Mesh().doubleSidedSurface([0,0,0],[1,0,0],[1,1,0],[0,1,0],'#fff','#000');
assert.equal(panel.data.length,108);assert(Math.abs(panel.data[2]-panel.data[56])>.013);
for(let t=0;t<3;t+=.25){const flag=new Mesh();wavingFlag(flag,0,0,t);for(let i=0;i<flag.data.length;i+=108){const a=flag.data.slice(i,i+3),n=flag.data.slice(i+3,i+6),b=flag.data.slice(i+54,i+57);assert(Math.abs(n.reduce((s,v,j)=>s+v*(a[j]-b[j]),0))>.013)}}
for(const campus of ['dobrada','jardim']){
 const world=makeWorld({...DEFAULT(),campus}),regions=world.mesh.pavingRegions;assert(regions.length>2);
 for(let j=0;j<regions.length;j++){const b=regions[j];for(const a of regions.slice(0,j))if(Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.z-b.z)<(a.d+b.d)/2)assert(b.y-a.y>=.0079999);assert(groundOffset(world,b)>=b.y-.05)}
}
let view={width:400,height:600},point={x:200,y:300},block={x:130,y:260,w:140,h:130};let l=stableLabelPosition(point,100,28,view,[],0);assert(l.pos);
l=stableLabelPosition(point,100,28,view,[block],10,l.state,0);assert(!l.pos);
for(let t=20;t<120;t+=10){l=stableLabelPosition(point,100,28,view,t%20===0?[block]:[],t,l.state,0);assert(!l.pos)}
l=stableLabelPosition(point,100,28,view,[],200,l.state,0);assert(!l.pos);l=stableLabelPosition(point,100,28,view,[],340,l.state,0);assert(l.pos);
const sprite=spriteProjection({project:(x,y,z)=>({x,y:-y,depth:z+y})},{x:1,z:2,baseY:.18,height:2.48});
assert.equal(sprite.bottom,-.18);
const r=Object.assign(Object.create(SoftwareRenderer.prototype),{canvas:{width:20,height:20},right:[1,0,0],up:[0,0,1],view:[0,1,0],target:[0,0,0],halfW:2,half:2,lights:[]});
const first=new Mesh().plane(0,.1,0,2,2,'#ff0000'),second=new Mesh().plane(0,.1,0,2,2,'#00ff00');
const colors=new Uint32Array(400),depth=new Float32Array(400).fill(-1e9);
r.raster(first.data,0,colors,depth);assert(colors.some(Boolean));const before=colors.slice();r.raster(second.data,0,colors,depth);assert.deepEqual(colors,before);
console.log('PASS: coplanar depth ties, flags, crossing pavement, elevated walking surface, label stability and sprite base.');
