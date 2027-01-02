// Frozen Beta 7 raster reference: verifies clipping and daytime shading are bit exact.
import assert from 'node:assert/strict';
import {SoftwareRenderer,Mesh,localLight,nightTint} from '../web/engine.mjs';
import {makeWorld} from '../web/world.mjs';
import {DEFAULT} from '../web/model.mjs';
const referenceRaster={raster(data,night,colors,depths,shades=null,rects=null){let rx=this.right,up=this.up,v=this.view,tx=this.target[0],ty=this.target[1],tz=this.target[2],W=this.canvas.width,H=this.canvas.height,hw=W/2,hh=H/2,kx=hw/this.halfW,ky=hh/this.half;
 const X=(x,y,z)=>hw+((x-tx)*rx[0]+(y-ty)*rx[1]+(z-tz)*rx[2])*kx,Y=(x,y,z)=>hh-((x-tx)*up[0]+(y-ty)*up[1]+(z-tz)*up[2])*ky,Z=(x,y,z)=>x*v[0]+y*v[1]+z*v[2];
 for(let i=0;i<data.length;i+=27){let x=data[i],y=data[i+1],z=data[i+2],x1=data[i+9],y1=data[i+10],z1=data[i+11],x2=data[i+18],y2=data[i+19],z2=data[i+20];let nx=(data[i+3]+data[i+12]+data[i+21])/3,ny=(data[i+4]+data[i+13]+data[i+22])/3,nz=(data[i+5]+data[i+14]+data[i+23])/3;if(nx*v[0]+ny*v[1]+nz*v[2]<-.05)continue;
 let ax=X(x,y,z),ay=Y(x,y,z),bx=X(x1,y1,z1),by=Y(x1,y1,z1),cx=X(x2,y2,z2),cy=Y(x2,y2,z2),az=Z(x,y,z),bz=Z(x1,y1,z1),cz=Z(x2,y2,z2);let minX=Math.max(0,Math.floor(Math.min(ax,bx,cx))),maxX=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx))),minY=Math.max(0,Math.floor(Math.min(ay,by,cy))),maxY=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));if(maxX<minX||maxY<minY)continue;
 let divisor=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(divisor)<.025)continue;let inv=1/divisor,du=(by-cy)*inv,dv=(cy-ay)*inv,dyu=(cx-bx)*inv,dyv=(ax-cx)*inv;
 let color=shades?shades[i/27]:this.triangleColor(data,i,nx,ny,nz,night);
 for(let r=0;r<(rects?.length||1);r++){let clip=rects?.[r],l=clip?Math.max(minX,clip.x0):minX,rr=clip?Math.min(maxX,clip.x1):maxX,top=clip?Math.max(minY,clip.y0):minY,bottom=clip?Math.min(maxY,clip.y1):maxY;if(l>rr||top>bottom)continue;
 for(let py=top;py<=bottom;py++){let u=du*(l+.5-cx)+dyu*(py+.5-cy),vv=dv*(l+.5-cx)+dyv*(py+.5-cy),index=py*W+l;for(let px=l;px<=rr;px++,index++,u+=du,vv+=dv){if(u>=-.001&&vv>=-.001&&u+vv<=1.001){let d=cz+(az-cz)*u+(bz-cz)*vv;if(d>depths[index]+.00001){depths[index]=d;colors[index]=color}}}}}
 }}}.raster;
const referenceColor={triangleColor(data,i,nx,ny,nz,night){let diffuse=Math.max(0,-nx*.43+ny*.72+nz*.55),light=.64+.16*Math.max(ny,0)+.25*diffuse,local=night>0?localLight((data[i]+data[i+9]+data[i+18])/3,(data[i+1]+data[i+10]+data[i+19])/3,(data[i+2]+data[i+11]+data[i+20])/3,this.lights):{power:0,emit:0},rgb=nightTint(data[i+6]*light*1.04,data[i+7]*light*1.02,data[i+8]*light,night,local.power,local.emit),r=Math.round(rgb[0]*255),g=Math.round(rgb[1]*255),bl=Math.round(rgb[2]*255);return (255<<24)|(bl<<16)|(g<<8)|r}}.triangleColor;
const canvas=()=>({width:0,height:0,clientWidth:850,clientHeight:580,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})});
const r=new SoftwareRenderer(canvas()),ref=new SoftwareRenderer(canvas());
ref.raster=referenceRaster;ref.triangleColor=referenceColor;
const scene=makeWorld({...DEFAULT(),level:20,built:['court','garden','library']}).mesh;
for(const v of [r,ref]){v.setStatic(scene);v.target=[10,.6,11];v.half=8.3}
const empty=new Mesh(),ms={reference:[],optimized:[]};
for(let i=0;i<16;i++){
 for(const v of [r,ref]){v.target=[10+(i%2)*.10,.6,11+(i%2)*.08];v.yaw=Math.floor(i/2)*Math.PI/4;v.lights=[{x:10,y:2,z:10,r:6}]}
 const night=i>=8?.75:0;
 let start=performance.now();ref.render(empty,night);ms.reference.push(performance.now()-start);
 start=performance.now();r.render(empty,night);ms.optimized.push(performance.now()-start);
 assert.deepEqual(r.colors,ref.colors,'exact color frame '+i);assert.deepEqual(r.depth,ref.depth,'exact depth frame '+i);
}
const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
console.log('PASS: Beta 7 reference raster: 16 real campus frames, 8 angles, daylight/night, pan; bit-identical color and depth. Median ms:',median(ms.reference).toFixed(2),'→',median(ms.optimized).toFixed(2));
