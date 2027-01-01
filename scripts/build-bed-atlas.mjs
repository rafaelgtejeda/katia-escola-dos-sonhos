// Offline sprite packaging. Requires optional development tool sharp.
// Usage: node scripts/build-bed-atlas.mjs path/to/approved-4x4-sheet.png
// Source art is created/approved separately. This only packs/retimes the poses.
import {createRequire} from 'node:module';
import {join} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=process.argv[2];
if(!source)throw Error('Supply the approved transparent 4x4, 14-pose image.');
const {width,height}=await sharp(source).metadata();
if(width!==height||width<1000)throw Error('Invalid approved sprite sheet');
const out='web/assets',N=312,STEP=12,RADIUS=8,GRID=Math.ceil(N/STEP)+1;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const zeros=n=>new Uint8Array(n);
async function pose(i,size){
 const left=Math.round(i%4*width/4),top=Math.round(Math.floor(i/4)*height/4);
 const raw=await sharp(source).ensureAlpha().extract({left,top,width:Math.round((i%4+1)*width/4)-left,height:Math.round((Math.floor(i/4)+1)*height/4)-top}).resize(size,size,{fit:'fill'}).raw().toBuffer();
 // Clear only almost-transparent export residue and guarantee isolated cells.
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const k=4*(y*size+x);
  if(raw[k+3]<12||x<2||y<2||x>=size-2||y>=size-2)raw.fill(0,k,k+4);
 }
 return raw;
}
function signal(raw){
 const luma=new Float32Array(N*N),alpha=new Float32Array(N*N);
 for(let p=0;p<luma.length;p++){const k=4*p,a=raw[k+3]/255;alpha[p]=raw[k+3];luma[p]=(raw[k]*.299+raw[k+1]*.587+raw[k+2]*.114)*a}
 return {luma,alpha};
}
function field(a,b){
 const out=new Float32Array(GRID*GRID*2);
 for(let gy=0;gy<GRID;gy++)for(let gx=0;gx<GRID;gx++){
  const cx=clamp(gx*STEP,0,N-1),cy=clamp(gy*STEP,0,N-1);
  let dx=0,dy=0,best=Infinity;
  const cost=(u,v)=>{
   let error=(u*u+v*v)*.38;
   for(let y=-RADIUS;y<=RADIUS;y+=4)for(let x=-RADIUS;x<=RADIUS;x+=4){
    const xx=clamp(cx+x,0,N-1),yy=clamp(cy+y,0,N-1),p=yy*N+xx,q=clamp(yy+v,0,N-1)*N+clamp(xx+u,0,N-1);
    error+=Math.abs(a.luma[p]-b.luma[q])+.55*Math.abs(a.alpha[p]-b.alpha[q]);
   }
   return error;
  };
  // Static furniture remains anchored. Search only changed patches.
  best=cost(0,0);
  if(best>25){for(let v=-12;v<=12;v+=3)for(let u=-12;u<=12;u+=3){
   const e=cost(u,v);if(e<best){best=e;dx=u;dy=v}
  }
  const ux=dx,vy=dy;for(let v=vy-2;v<=vy+2;v++)for(let u=ux-2;u<=ux+2;u++){const e=cost(u,v);if(e<best){best=e;dx=u;dy=v}}
  }
  const k=2*(gy*GRID+gx);out[k]=dx;out[k+1]=dy;
 }
 return out;
}
function flow(f,x,y,k){
 const u=clamp(x/STEP,0,GRID-1.001),v=clamp(y/STEP,0,GRID-1.001),i=Math.floor(u),j=Math.floor(v),fx=u-i,fy=v-j,p=2*(j*GRID+i)+k;
 return (f[p]*(1-fx)+f[p+2]*fx)*(1-fy)+(f[p+2*GRID]*(1-fx)+f[p+2*GRID+2]*fx)*fy;
}
// Sample premultiplied colors to prevent dark/colored halos on transparent pixels.
function sample(raw,x,y,s){
 x=clamp(x,0,N-1.001);y=clamp(y,0,N-1.001);
 const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j;
 s.fill(0);
 for(let b=0;b<2;b++)for(let a=0;a<2;a++){
  const k=4*((j+b)*N+i+a),w=(a?fx:1-fx)*(b?fy:1-fy),alpha=raw[k+3]/255;
  for(let c=0;c<3;c++)s[c]+=raw[k+c]*alpha*w;
  s[3]+=alpha*w;
 }
}
function blend(a,b,f,g,t){
 const out=Buffer.alloc(N*N*4),p=new Float32Array(4),q=new Float32Array(4);
 for(let y=2;y<N-2;y++)for(let x=2;x<N-2;x++){
  let u=flow(f,x,y,0),v=flow(f,x,y,1),ax=x-u*t,ay=y-v*t;
  // Inverse estimate is refined once for each direction.
  ax=x-flow(f,ax,ay,0)*t;ay=y-flow(f,ax,ay,1)*t;
  u=flow(g,x,y,0);v=flow(g,x,y,1);let bx=x-u*(1-t),by=y-v*(1-t);
  bx=x-flow(g,bx,by,0)*(1-t);by=y-flow(g,bx,by,1)*(1-t);
  sample(a,ax,ay,p);sample(b,bx,by,q);
  const alpha=p[3]*(1-t)+q[3]*t,k=4*(y*N+x);
  if(alpha<12/255)continue;
  for(let c=0;c<3;c++)out[k+c]=clamp(Math.round((p[c]*(1-t)+q[c]*t)/alpha),0,255);
  out[k+3]=Math.round(alpha*255);
 }
 return out;
}
async function pack(frames,cols,rows,size,file,quality){
 const atlas=Buffer.from(zeros(cols*rows*size*size*4)),stride=cols*size*4;
 frames.forEach((frame,i)=>{
  for(let y=0;y<size;y++)frame.copy(atlas,(Math.floor(i/cols)*size+y)*stride+(i%cols)*size*4,y*size*4,(y+1)*size*4);
 });
 const result=await sharp(atlas,{raw:{width:cols*size,height:rows*size,channels:4}}).webp({quality,alphaQuality:100,effort:6}).toFile(join(out,file));
 console.log(file,result.width,result.height,result.size);
}
const originals=await Promise.all(Array.from({length:14},(_,i)=>pose(i,312)));
await pack(originals,4,4,312,'couple-bed-v16.webp',94);
const keys=await Promise.all(Array.from({length:14},(_,i)=>pose(i,N))),motion=[];
for(let i=0;i<keys.length-1;i++){
 const a=keys[i],b=keys[i+1],sa=signal(a),sb=signal(b),f=field(sa,sb),g=field(sb,sa);
 motion.push(a);for(let j=1;j<5;j++)motion.push(blend(a,b,f,g,j/5));
}
motion.push(keys.at(-1));
if(motion.length!==66)throw Error('Unexpected frame count');
await pack(motion.slice(0,25),5,5,N,'couple-motion-a-v16.webp',92);
await pack(motion.slice(25,50),5,5,N,'couple-motion-b-v16.webp',92);
await pack(motion.slice(50),5,5,N,'couple-motion-c-v16.webp',92);
