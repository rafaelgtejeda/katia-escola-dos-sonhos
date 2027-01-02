// Orthographic software-renderer cache: pure utilities for deterministic tests.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export function renderDimensions(w,h,{software=false,mode='auto',scale=1,dpr=1}={}){
 const mobile=w<700;
 const caps=software?(mobile?(mode==='eco'?[450,700]:mode==='high'?[780,1200]:[620,1000]):(mode==='eco'?[800,530]:mode==='high'?[1500,1000]:[1200,800])):(mobile?(mode==='eco'?[850,1300]:mode==='high'?[1600,2400]:[1250,1900]):[3840,2160]);
 const limit=software?(mode==='eco'?1:mode==='high'?2:1.5):(mobile?(mode==='eco'?1:mode==='high'?2.5:1.8):2);
 const ratio=Math.max(.1,Math.min(limit,Math.max(1,dpr),caps[0]/Math.max(1,w),caps[1]/Math.max(1,h))*scale);
 return {width:Math.max(1,Math.round(w*ratio)),height:Math.max(1,Math.round(h*ratio)),ratio};
}
export function sameProjection(renderer,previous){
 return !!previous&&renderer.yaw===previous.yaw&&renderer.pitch===previous.pitch&&renderer.half===previous.half&&renderer.width===previous.cssW&&renderer.height===previous.cssH&&renderer.canvas.width===previous.w&&renderer.canvas.height===previous.h&&renderer.target[1]===previous.target[1];
}
export function projectionShift(renderer,previous){
 const delta=renderer.target.map((v,i)=>v-previous.target[i]),kx=renderer.canvas.width/(2*renderer.halfW),ky=renderer.canvas.height/(2*renderer.half);
 return {x:-dot(delta,renderer.right)*kx,y:dot(delta,renderer.up)*ky,kx,ky};
}
export function snapTranslation(renderer,previous){
 if(!sameProjection(renderer,previous))return;
 const {x,y,kx,ky}=projectionShift(renderer,previous),dx=Math.round(x),dy=Math.round(y);
 const eX=(x-dx)/kx,eY=(dy-y)/ky,upLength=renderer.up[0]**2+renderer.up[2]**2;
 if(upLength<.00001)return;
 renderer.target=[renderer.target[0]+eX*renderer.right[0]+eY*renderer.up[0]/upLength,renderer.target[1],renderer.target[2]+eX*renderer.right[2]+eY*renderer.up[2]/upLength];
}
export function exposedRects(w,h,dx,dy){
 if(Math.abs(dx)>=w||Math.abs(dy)>=h)return [{x0:0,y0:0,x1:w-1,y1:h-1}];
 const rects=[];
 if(dy>0)rects.push({x0:0,y0:0,x1:w-1,y1:dy-1});
 if(dy<0)rects.push({x0:0,y0:h+dy,x1:w-1,y1:h-1});
 const y0=Math.max(0,dy),y1=Math.min(h-1,h-1+dy);
 if(dx>0)rects.push({x0:0,y0,x1:dx-1,y1});
 if(dx<0)rects.push({x0:w+dx,y0,x1:w-1,y1});
 return rects;
}
// Shift color and depth identically. Typed-array copyWithin safely handles overlap.
export function scrollBuffer(buffer,w,h,dx,dy,empty){
 if(Math.abs(dx)>=w||Math.abs(dy)>=h){buffer.fill(empty);return}
 // A vertical-only pan is a contiguous move, not H separate copy calls.
 if(!dx){if(dy>0){buffer.copyWithin(dy*w,0,(h-dy)*w);buffer.fill(empty,0,dy*w)}else if(dy<0){buffer.copyWithin(0,-dy*w,h*w);buffer.fill(empty,(h+dy)*w)}return}
 const first=dy>0?h-1:0,last=dy>0?-1:h,step=dy>0?-1:1;
 const left=Math.max(0,dx),right=Math.min(w,w+dx),srcLeft=left-dx;
 for(let y=first;y!==last;y+=step){
  const sy=y-dy,row=y*w;
  if(sy<0||sy>=h){buffer.fill(empty,row,row+w);continue}
  const start=sy*w+srcLeft;
  buffer.copyWithin(row+left,start,start+right-left);
  if(left)buffer.fill(empty,row,row+left);
  if(right<w)buffer.fill(empty,row+right,row+w);
 }
}
export function chunkIntersectsRects(chunk,r,rects){
 const q=r.project(...chunk.center),sx=r.canvas.width/r.width,sy=r.canvas.height/r.height;
 const extent=axis=>Math.abs(axis[0])*chunk.radius[0]+Math.abs(axis[1])*chunk.radius[1]+Math.abs(axis[2])*chunk.radius[2];
 const x=q.x*sx,y=q.y*sy,rx=extent(r.right)*r.canvas.width/(2*r.halfW)+2,ry=extent(r.up)*r.canvas.height/(2*r.half)+2;
 return rects.some(v=>x+rx>=v.x0&&x-rx<=v.x1&&y+ry>=v.y0&&y-ry<=v.y1);
}
// Premultiplied-alpha bilinear sampling, clamped to the current animation cell.
export function sampleSprite(src,stride,x,y,minX,minY,maxX,maxY,out){
 x=Math.max(minX,Math.min(maxX,x));y=Math.max(minY,Math.min(maxY,y));
 const x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(maxX,x0+1),y1=Math.min(maxY,y0+1),u=x-x0,v=y-y0;
 // Four fixed taps avoid a branch-heavy loop in every shaded pixel.
 const i00=(y0*stride+x0)*4,i10=(y0*stride+x1)*4,i01=(y1*stride+x0)*4,i11=(y1*stride+x1)*4;
 const a00=src[i00+3],a10=src[i10+3],a01=src[i01+3],a11=src[i11+3];
 // Transparent atlas margins need no interpolation or division. Preserve
 // exactly the old four-tap operation order for every nontransparent sample.
 if((a00|a10|a01|a11)===0){out[0]=out[1]=out[2]=out[3]=0;return out}
 const w00=(1-u)*(1-v)*a00/255,w10=u*(1-v)*a10/255,w01=(1-u)*v*a01/255,w11=u*v*a11/255;
 const a=w00+w10+w01+w11;
 if(a){const inv=1/a;for(let c=0;c<3;c++)out[c]=(src[i00+c]*w00+src[i10+c]*w10+src[i01+c]*w01+src[i11+c]*w11)*inv}
 else out[0]=out[1]=out[2]=0;
 out[3]=a;return out;
}

// UVs point to texel centers inside the chosen cell, avoiding linear-filter
// bleed from neighboring sprite poses (also supports non-divisible atlases).
export function atlasUVBounds(width,height,cols,rows,col,row){
 const axis=(size,count,index)=>{
  const start=Math.ceil(index*size/count),end=Math.max(start,Math.ceil((index+1)*size/count)-1);
  return [(start+.5)/size,(end+.5)/size];
 };
 const [u0,u1]=axis(width,cols,col),[v0,v1]=axis(height,rows,row);
 return {u0,u1,v0,v1};
}


// Non-deforming sprites have invariant horizontal samples across the entire
// projected rectangle. Split coordinate preparation from the same four taps.
// The scalar sampler remains authoritative for breathing/deformed sprites.
export function spriteSampleAxis(value,min,max){
 const x=Math.max(min,Math.min(max,value)),i=Math.floor(x);
 return {i,j:Math.min(max,i+1),f:x-i};
}
export function samplePreparedSprite(src,stride,x,y,out){
 const i00=(y.i*stride+x.i)*4,i10=(y.i*stride+x.j)*4,i01=(y.j*stride+x.i)*4,i11=(y.j*stride+x.j)*4,u=x.f,v=y.f;
 const a00=src[i00+3],a10=src[i10+3],a01=src[i01+3],a11=src[i11+3];
 if((a00|a10|a01|a11)===0){out[0]=out[1]=out[2]=out[3]=0;return out}
 const w00=(1-u)*(1-v)*a00/255,w10=u*(1-v)*a10/255,w01=(1-u)*v*a01/255,w11=u*v*a11/255,a=w00+w10+w01+w11;
 if(a){const inv=1/a;for(let c=0;c<3;c++)out[c]=(src[i00+c]*w00+src[i10+c]*w10+src[i01+c]*w01+src[i11+c]*w11)*inv}
 else out[0]=out[1]=out[2]=0;
 out[3]=a;return out;
}
