// Microbenchmark of the sampler, not browser FPS. Same seeded workload in both variants.
import {sampleSprite} from '../web/render-stability.mjs';
function reference(src,stride,x,y,minX,minY,maxX,maxY,out){
 x=Math.max(minX,Math.min(maxX,x));y=Math.max(minY,Math.min(maxY,y));
 const x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(maxX,x0+1),y1=Math.min(maxY,y0+1),u=x-x0,v=y-y0;
 const i00=(y0*stride+x0)*4,i10=(y0*stride+x1)*4,i01=(y1*stride+x0)*4,i11=(y1*stride+x1)*4;
 const w00=(1-u)*(1-v)*src[i00+3]/255,w10=u*(1-v)*src[i10+3]/255,w01=(1-u)*v*src[i01+3]/255,w11=u*v*src[i11+3]/255;
 const a=w00+w10+w01+w11;
 if(a){const inv=1/a;for(let c=0;c<3;c++)out[c]=(src[i00+c]*w00+src[i10+c]*w10+src[i01+c]*w01+src[i11+c]*w11)*inv}else out[0]=out[1]=out[2]=0;
 out[3]=a;return out;
}

const size=256,src=new Uint8ClampedArray(size*size*4);
for(let y=0;y<size;y++)for(let x=0;x<size;x++){let i=(y*size+x)*4;src[i]=200;src[i+1]=100;src[i+2]=40;src[i+3]=(x>88&&x<168&&y>30&&y<226)?255:0;}
const points=Array.from({length:65536},(_,i)=>[(i*17%256)+.28,(i*53%256)+.63]);
function run(fn){let out=[0,0,0,0],sum=0;const start=performance.now();for(let k=0;k<12;k++)for(const [x,y] of points){fn(src,size,x,y,0,0,size-1,size-1,out);sum+=out[3]}return {ms:performance.now()-start,checksum:sum}}
run(reference);run(sampleSprite);
const a=[],b=[];for(let i=0;i<7;i++){const first=i%2===0;let x=run(first?reference:sampleSprite),y=run(first?sampleSprite:reference);if(x.checksum!==y.checksum)throw Error('alpha mismatch');a.push((first?x:y).ms);b.push((first?y:x).ms)}
a.sort((x,y)=>x-y);b.sort((x,y)=>x-y);console.log(JSON.stringify({samplesPerRun:points.length*12,referenceMedianMs:+a[3].toFixed(2),optimizedMedianMs:+b[3].toFixed(2),changePercent:+((1-b[3]/a[3])*100).toFixed(1)}));
