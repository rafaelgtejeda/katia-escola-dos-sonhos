import {renderDimensions,sameProjection,projectionShift,snapTranslation,exposedRects,scrollBuffer,chunkIntersectsRects,sampleSprite,spriteSampleAxis,samplePreparedSprite,atlasUVBounds} from './render-stability.mjs';
import {chunkMesh,chunkVisible} from './performance.mjs';
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export function rgb(hex){if(Array.isArray(hex))return hex;const old=colorCache.get(hex);if(old)return old;let s=hex.replace('#','');if(s.length===3)s=s.split('').map(v=>v+v).join('');const value=[parseInt(s.slice(0,2),16)/255,parseInt(s.slice(2,4),16)/255,parseInt(s.slice(4,6),16)/255];if(colorCache.size<512)colorCache.set(hex,value);return value}
const sub=(a,b)=>a.map((x,i)=>x-b[i]), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const norm=a=>{let n=Math.hypot(...a)||1;return a.map(v=>v/n)}
function triangle(out,a,b,c,col,n=null){n=n||norm(cross(sub(b,a),sub(c,a)));for(let v of [a,b,c])out.push(...v,...n,...col)}
function quad(out,a,b,c,d,col){triangle(out,a,b,c,col);triangle(out,a,c,d,col)}
const sphereCache=new Map(),colorCache=new Map();
function unitSphere(segments,rings){let key=segments+':'+rings,old=sphereCache.get(key);if(old)return old;let out=[];for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){let a=i/segments*TAU,b=(i+1)/segments*TAU,t=j/rings*Math.PI,u=(j+1)/rings*Math.PI;let pt=(theta,phi)=>[Math.sin(theta)*Math.cos(phi),Math.cos(theta),Math.sin(theta)*Math.sin(phi)],v=[pt(t,a),pt(t,b),pt(u,b),pt(u,a)];for(let k of [0,1,2,0,2,3])out.push(...v[k])}let result=new Float32Array(out);sphereCache.set(key,result);return result}
export class Mesh{
 constructor(quality=1){this.data=[];this.quality=quality}
 box(x,y,z,w,h,d,color,angle=0){let c=rgb(color),p=[[-w/2,-h/2,-d/2],[w/2,-h/2,-d/2],[w/2,h/2,-d/2],[-w/2,h/2,-d/2],[-w/2,-h/2,d/2],[w/2,-h/2,d/2],[w/2,h/2,d/2],[-w/2,h/2,d/2]].map(([a,b,e])=>[x+a*Math.cos(angle)+e*Math.sin(angle),y+b,z-a*Math.sin(angle)+e*Math.cos(angle)]);
 for(let f of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])quad(this.data,...f.map(i=>p[i]),c);return this}
 sphere(x,y,z,rx,ry,rz,color,segments=12,rings=8){segments=Math.max(6,Math.round(segments*this.quality));rings=Math.max(4,Math.round(rings*this.quality));let c=rgb(color),g=unitSphere(segments,rings),a=this.data;for(let i=0;i<g.length;i+=3){let vx=g[i],vy=g[i+1],vz=g[i+2],nx=vx/rx,ny=vy/ry,nz=vz/rz,norm=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);a.push(x+rx*vx,y+ry*vy,z+rz*vz,nx*norm,ny*norm,nz*norm,c[0],c[1],c[2])}return this}
 cylinder(x,y,z,r1,r2,h,color,segments=12){segments=Math.max(6,Math.round(segments*this.quality));let c=rgb(color),top=y+h/2,bottom=y-h/2;for(let i=0;i<segments;i++){let a=i/segments*TAU,b=(i+1)/segments*TAU,p=[x+r1*Math.cos(a),top,z+r1*Math.sin(a)],q=[x+r1*Math.cos(b),top,z+r1*Math.sin(b)],r=[x+r2*Math.cos(b),bottom,z+r2*Math.sin(b)],s=[x+r2*Math.cos(a),bottom,z+r2*Math.sin(a)];quad(this.data,p,q,r,s,c);triangle(this.data,[x,top,z],q,p,c,[0,1,0]);triangle(this.data,[x,bottom,z],s,r,c,[0,-1,0])}return this}
 // Cylindrical segment with a full 3D orientation.
 limb(a,b,r,color,segments=8){segments=Math.max(4,Math.round(segments*this.quality));let dir=norm(sub(b,a)),u=norm(cross(dir,Math.abs(dir[1])>.9?[1,0,0]:[0,1,0])),v=cross(dir,u),c=rgb(color),p=(e,t)=>e.map((n,i)=>n+r*(Math.cos(t)*u[i]+Math.sin(t)*v[i]));for(let i=0;i<segments;i++){let t=i/segments*TAU,k=(i+1)/segments*TAU;quad(this.data,p(a,t),p(a,k),p(b,k),p(b,t),c)}return this}
 roof(x,y,z,w,d,h,color){let c=rgb(color),a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],e=[x+w/2,y,z+d/2],f=[x-w/2,y,z+d/2],r=[x-w/2,y+h,z],s=[x+w/2,y+h,z];quad(this.data,a,r,s,b,c);quad(this.data,r,f,e,s,c);triangle(this.data,a,f,r,c);triangle(this.data,b,s,e,c);return this}
 surface(a,b,c,d,color){quad(this.data,a,b,c,d,rgb(color));return this}
 // Separate opposite-facing surfaces in depth instead of rasterizing the same plane twice.
 doubleSidedSurface(a,b,c,d,front,back=front,thickness=.014){
  const n=norm(cross(sub(b,a),sub(c,a))),off=(v,k)=>v.map((x,i)=>x+n[i]*k);
  this.surface(...[a,b,c,d].map(v=>off(v,thickness/2)),front);
  this.surface(...[d,c,b,a].map(v=>off(v,-thickness/2)),back);return this
 }
 plane(x,y,z,w,d,color){let c=rgb(color);quad(this.data,[x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],c);return this}
 ellipse(x,y,z,rx,rz,c,segments=24){c=rgb(c);for(let i=0;i<segments;i++){let a=i/segments*TAU,b=(i+1)/segments*TAU;triangle(this.data,[x,y,z],[x+rx*Math.cos(b),y,z+rz*Math.sin(b)],[x+rx*Math.cos(a),y,z+rz*Math.sin(a)],c,[0,1,0])}return this}
 append(other){const a=this.data,b=other.data;for(let i=0;i<b.length;i++)a.push(b[i]);return this}
 appendTranslated(other,x,z,y=0){const a=this.data,b=other.data;for(let i=0;i<b.length;i+=9)a.push(b[i]+x,b[i+1]+y,b[i+2]+z,b[i+3],b[i+4],b[i+5],b[i+6],b[i+7],b[i+8]);return this}
 clear(quality=this.quality){this.data.length=0;this.quality=quality;return this}
}
export function spriteProjection(renderer,sprite){
 if(sprite.rect)return sprite.rect;
 const foot=renderer.project(sprite.x,sprite.baseY??.07,sprite.z),head=renderer.project(sprite.x,(sprite.baseY??.07)+(sprite.height||2.48),sprite.z),size=Math.max(.1,foot.y-head.y),aspect=(sprite.image?.naturalWidth||4)/(sprite.cols||4)/((sprite.image?.naturalHeight||4)/(sprite.rows||4)),width=size*aspect;
 if(sprite.seat){
  const a=sprite.seat,hip=renderer.project(sprite.x,a.height,sprite.z+.06),crown=renderer.project(sprite.x,sprite.height,sprite.z+.04),shoe=renderer.project(sprite.x,.07,sprite.z+a.forward);
  const top=Math.min(crown.y,hip.y-1),bottom=Math.max(shoe.y,hip.y+1),left=hip.x-width*a.anchorX;
  // Only front-facing seats need a small depth allowance for knees and thighs in front of the seat.
  const facing=Math.max(0,Math.cos(renderer.yaw||0)),depthHip=hip.depth+a.depthBias*facing,depthTop=crown.depth+.06*facing,depthBottom=shoe.depth+.04*facing;
  return {left,right:left+width,top,bottom,depthTop,depthBottom,split:{y:hip.y,v:a.anchorY,depth:depthHip}};
 }
 return {left:foot.x-width/2,right:foot.x+width/2,top:head.y,bottom:foot.y,depthTop:head.depth,depthBottom:foot.depth}
}
// Identical two-segment texture/depth interpolation for both backends.
export function spriteRows(rect,y){
 const {top,bottom,depthTop,depthBottom,split}=rect;
 if(!split){const v=(y-top)/(bottom-top);return {v,depth:lerp(depthTop,depthBottom,v)}}
 if(y<split.y){const t=(y-top)/(split.y-top);return {v:t*split.v,depth:lerp(depthTop,split.depth,t)}}
 const t=(y-split.y)/(bottom-split.y);return {v:lerp(split.v,1,t),depth:lerp(split.depth,depthBottom,t)};
}
export const MAX_LIGHTS=12;
export function localLight(x,y,z,lights=[]){let sum=0,emit=0;for(let l of lights){let dd=(x-l.x)**2+(y-l.y)**2+(z-l.z)**2;if(dd>=l.r*l.r)continue;let d=Math.sqrt(dd),u=1-d/l.r;sum+=u*u*2.4;emit=Math.max(emit,Math.max(0,1-d/.35))}return {power:Math.min(1.3,sum),emit}}
export function nightTint(r,g,b,night,light=0,emit=0){return [clamp(r*(1-night*.60)+night*(r*light*.84+emit*.45),0,1),clamp(g*(1-night*.43)+night*(g*light*.72+emit*.34),0,1),clamp(b*(1-night*.22)+night*(b*light*.45+emit*.14),0,1)]}
export function uniformTint(r,g,b,outfit){if(!outfit)return [r,g,b];let mask=clamp((Math.min(g,b)-r-.025)*7,0,1)*clamp((g-.18)*7,0,1);if(!mask)return [r,g,b];let v=Math.max(g,b)*1.16,c=outfit;return [lerp(r,v*c[0],mask),lerp(g,v*c[1],mask),lerp(b,v*c[2],mask)]}
const SPRITE_VS=`precision mediump float;attribute highp vec3 aClip;attribute vec2 aUV;varying vec2 vUV;void main(){gl_Position=vec4(aClip,1.0);vUV=aUV;}`;
const SPRITE_FS=`precision mediump float;uniform sampler2D uAtlas;uniform float uNight;uniform float uLocalLight;uniform vec3 uOutfit;uniform float uUseOutfit;uniform vec4 uCell;uniform float uBreath;varying vec2 vUV;void main(){vec2 uv=vUV;if(abs(uBreath)>.000001){vec2 p=(uv-uCell.xy)/uCell.zw;float bx=max(0.,1.-abs((p.x-.48)/.32)),by=max(0.,1.-abs((p.y-.58)/.23));uv.y-=uBreath*bx*bx*by*by*uCell.w;}vec4 c=texture2D(uAtlas,uv);if(c.a<0.035)discard;float mask=clamp((min(c.g,c.b)-c.r-.025)*7.,0.,1.)*clamp((c.g-.18)*7.,0.,1.)*uUseOutfit;c.rgb=mix(c.rgb,max(c.g,c.b)*1.16*uOutfit,mask);c.rgb=c.rgb*(vec3(1.)-uNight*vec3(.60,.43,.22))+uNight*c.rgb*uLocalLight*vec3(.84,.72,.45);gl_FragColor=c;}`;
const VS=`precision mediump float;attribute highp vec3 aPosition;attribute vec3 aNormal;attribute vec3 aColor;
uniform highp vec3 uTarget,uRight,uUp,uView;uniform highp vec2 uHalf;
varying vec3 vColor;varying vec3 vNormal;varying vec3 vWorld;
void main(){highp vec3 p=aPosition-uTarget;gl_Position=vec4(dot(p,uRight)/uHalf.x,dot(p,uUp)/uHalf.y,-dot(p,uView)/65.0,1.0);vColor=aColor;vNormal=aNormal;vWorld=aPosition;}`;
const FS=`precision mediump float;varying vec3 vColor;varying vec3 vNormal;varying vec3 vWorld;uniform float uNight;uniform vec3 uLightView;uniform vec4 uLights[12];
void main(){vec3 n=normalize(vNormal);vec3 light=normalize(vec3(-0.6,1.,0.75));float d=max(dot(n,light),0.0);float hemi=.58+.18*max(n.y,0.0);vec3 col=vColor*(hemi+.28*d)*vec3(1.08,1.04,.92);float shine=pow(max(dot(reflect(-light,n),uLightView),0.0),20.0)*.11;col+=shine;float power=0.;float emit=0.;if(uNight>.001){for(int i=0;i<12;i++){vec4 l=uLights[i];float dist=length(vWorld-l.xyz);float u=max(0.,1.-dist/max(l.w,.001));power+=u*u*2.4;emit=max(emit,max(0.,1.-dist/.35)*step(.01,l.w));}}power=min(power,1.3);col=col*(vec3(1.)-uNight*vec3(.60,.43,.22))+uNight*(col*power*vec3(.84,.72,.45)+emit*vec3(.45,.34,.14));gl_FragColor=vec4(clamp(col,0.,1.),1.0);}`;
function compile(gl,type,src){let s=gl.createShader(type);const high=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision>0;gl.shaderSource(s,high?src.replace('precision mediump float;','precision highp float;'):src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
// Transparent billboards are composited from farthest to nearest.
export function spriteDrawOrder(renderer,sprites){return (Array.isArray(sprites)?sprites:[sprites]).filter(Boolean).sort((a,b)=>renderer.project(a.x,0,a.z).depth-renderer.project(b.x,0,b.z).depth)}
export class Renderer{
 constructor(canvas){this.canvas=canvas;let gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:false,powerPreference:'high-performance'})||canvas.getContext('experimental-webgl');if(!gl)throw new Error('WebGL indisponível');this.gl=gl;let p=gl.createProgram();gl.attachShader(p,compile(gl,gl.VERTEX_SHADER,VS));gl.attachShader(p,compile(gl,gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));gl.useProgram(p);this.program=p;this.attrs=['aPosition','aNormal','aColor'].map(k=>gl.getAttribLocation(p,k));this.u={};for(let k of ['uTarget','uRight','uUp','uView','uLightView','uHalf','uNight'])this.u[k]=gl.getUniformLocation(p,k);this.staticBuffer=gl.createBuffer();this.dynamicBuffer=gl.createBuffer();this.staticCount=0;this.lights=[];this.lightBuffer=new Float32Array(MAX_LIGHTS*4);this.uLights=gl.getUniformLocation(p,'uLights[0]');gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.clearColor(0,0,0,0);this.yaw=.78;this.pitch=.75;this.target=[10,0,10];this.half=13;this.width=1;this.height=1;this.resize()}
 resize(){let w=this.canvas.clientWidth,h=this.canvas.clientHeight,dim=renderDimensions(w,h,{mode:this.qualityMode||'auto',scale:this.resolutionScale||1,dpr:globalThis.devicePixelRatio||1});if(this.canvas.width!==dim.width||this.canvas.height!==dim.height){this.canvas.width=dim.width;this.canvas.height=dim.height;this.gl.viewport(0,0,dim.width,dim.height)}this.width=w;this.height=h}

 basis(){let a=this.yaw,b=this.pitch;this.right=[Math.cos(a),0,-Math.sin(a)];this.view=[Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)];this.up=cross(this.view,this.right);this.halfW=this.half*this.width/this.height}
 project(x,y,z){const dx=x-this.target[0],dy=y-this.target[1],dz=z-this.target[2],r=this.right,u=this.up,v=this.view;
 return {x:this.width*(.5+(dx*r[0]+dy*r[1]+dz*r[2])/this.halfW/2),y:this.height*(.5-(dx*u[0]+dy*u[1]+dz*u[2])/this.half/2),depth:dx*v[0]+dy*v[1]+dz*v[2]}}
 groundAt(sx,sy){let u=(sx/this.width*2-1)*this.halfW,v=(1-sy/this.height*2)*this.half;let p=this.target.map((e,i)=>e+u*this.right[i]+v*this.up[i]);let t=-p[1]/this.view[1];return{x:p[0]+t*this.view[0],z:p[2]+t*this.view[2]}}
 setStatic(mesh){let gl=this.gl,chunks=chunkMesh(mesh.data),all=new Float32Array(mesh.data.length),offset=0;for(let c of chunks){all.set(c.data,offset);c.start=offset/9;c.count=c.data.length/9;offset+=c.data.length;delete c.data}this.chunks=chunks;gl.bindBuffer(gl.ARRAY_BUFFER,this.staticBuffer);gl.bufferData(gl.ARRAY_BUFFER,all,gl.STATIC_DRAW);this.staticCount=mesh.data.length/9}
 drawStatic(){let gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,this.staticBuffer);for(let i=0;i<3;i++){gl.enableVertexAttribArray(this.attrs[i]);gl.vertexAttribPointer(this.attrs[i],3,gl.FLOAT,false,36,i*12)}for(let c of this.chunks||[])if(chunkVisible(c,this))gl.drawArrays(gl.TRIANGLES,c.start,c.count)}
 drawBuffer(buffer,count){if(!count)return;let gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(let i=0;i<3;i++){gl.enableVertexAttribArray(this.attrs[i]);gl.vertexAttribPointer(this.attrs[i],3,gl.FLOAT,false,36,i*12)}gl.drawArrays(gl.TRIANGLES,0,count)}
 prepareSpriteImage(image){
 if(!image?.complete||!image.naturalWidth||!this.spriteTextures)return false;
 const gl=this.gl;if(this.spriteTextures.has(image))return true;let tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);this.spriteTextures.set(image,tex);
 return true;
 }
 releaseSpriteImage(image){const tex=this.spriteTextures?.get(image);if(tex){this.gl.deleteTexture(tex);this.spriteTextures.delete(image)}}
 drawSprite(sprite,night=0){
 if(!sprite?.image?.complete||!sprite.image.naturalWidth)return;
 const r=spriteProjection(this,sprite);if(r.right<=0||r.left>=this.width||r.bottom<=0||r.top>=this.height)return;
 let gl=this.gl;if(!this.spriteProgram){let p=gl.createProgram();gl.attachShader(p,compile(gl,gl.VERTEX_SHADER,SPRITE_VS));gl.attachShader(p,compile(gl,gl.FRAGMENT_SHADER,SPRITE_FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));this.spriteProgram=p;this.spriteClip=gl.getAttribLocation(p,'aClip');this.spriteUV=gl.getAttribLocation(p,'aUV');this.spriteNight=gl.getUniformLocation(p,'uNight');this.spriteLocal=gl.getUniformLocation(p,'uLocalLight');this.spriteOutfit=gl.getUniformLocation(p,'uOutfit');this.spriteUse=gl.getUniformLocation(p,'uUseOutfit');this.spriteSampler=gl.getUniformLocation(p,'uAtlas');this.spriteCell=gl.getUniformLocation(p,'uCell');this.spriteBreath=gl.getUniformLocation(p,'uBreath');this.spriteBuffer=gl.createBuffer();this.spriteTextures=new WeakMap()}
 if(!this.spriteTextures.has(sprite.image))this.prepareSpriteImage(sprite.image);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.spriteTextures.get(sprite.image));
 const X=x=>x/this.width*2-1,Y=y=>1-y/this.height*2;
 const l=X(r.left),rr=X(r.right),t=Y(r.top),b=Y(r.bottom),zt=-r.depthTop/65,zb=-r.depthBottom/65,c=sprite.cols||4,n=sprite.rows||4;
 const {u0,u1,v0,v1}=atlasUVBounds(sprite.image.naturalWidth,sprite.image.naturalHeight,c,n,sprite.col,sprite.row),ul=sprite.flipX?u1:u0,ur=sprite.flipX?u0:u1;
 gl.useProgram(this.spriteProgram);gl.uniform1i(this.spriteSampler,0);gl.uniform4f(this.spriteCell,u0,v0,u1-u0,v1-v0);gl.uniform1f(this.spriteBreath,sprite.breath||0);gl.uniform1f(this.spriteNight,night);gl.uniform1f(this.spriteLocal,night>0?localLight(sprite.x,.9,sprite.z,this.lights).power:0);gl.uniform3fv(this.spriteOutfit,sprite.outfit||[0,0,0]);gl.uniform1f(this.spriteUse,sprite.outfit?1:0);gl.bindBuffer(gl.ARRAY_BUFFER,this.spriteBuffer);const quad=(yt,yb,dt,db,vt,vb)=>[l,yt,dt,ul,vt,l,yb,db,ul,vb,rr,yb,db,ur,vb,l,yt,dt,ul,vt,rr,yb,db,ur,vb,rr,yt,dt,ur,vt];const sm=r.split,vertices=sm?[...quad(t,Y(sm.y),zt,-sm.depth/65,v0,lerp(v0,v1,sm.v)),...quad(Y(sm.y),b,-sm.depth/65,zb,lerp(v0,v1,sm.v),v1)]:quad(t,b,zt,zb,v0,v1);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.DYNAMIC_DRAW);
 for(const attr of this.attrs)if(attr!==this.spriteClip&&attr!==this.spriteUV)gl.disableVertexAttribArray(attr);gl.enableVertexAttribArray(this.spriteClip);gl.vertexAttribPointer(this.spriteClip,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(this.spriteUV);gl.vertexAttribPointer(this.spriteUV,2,gl.FLOAT,false,20,12);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,vertices.length/5);gl.depthMask(true);gl.disable(gl.BLEND);
 }
 render(dynamic,night=0,sprite=null,prepared=false){if(!prepared){this.resize();this.basis();}let gl=this.gl;gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);gl.uniform3fv(this.u.uTarget,this.target);gl.uniform3fv(this.u.uRight,this.right);gl.uniform3fv(this.u.uUp,this.up);gl.uniform3fv(this.u.uView,this.view);gl.uniform3fv(this.u.uLightView,this.view);gl.uniform2f(this.u.uHalf,this.halfW,this.half);gl.uniform1f(this.u.uNight,clamp(night,0,1));this.lightBuffer.fill(0);if(night>0)for(let [i,l] of this.lights.slice(0,MAX_LIGHTS).entries())this.lightBuffer.set([l.x,l.y,l.z,l.r],i*4);gl.uniform4fv(this.uLights,this.lightBuffer);this.drawStatic();gl.bindBuffer(gl.ARRAY_BUFFER,this.dynamicBuffer);let need=dynamic.data.length;if(!this.dynamicArray||this.dynamicArray.length<need){this.dynamicArray=new Float32Array(Math.max(1024,2**Math.ceil(Math.log2(need||1))));gl.bufferData(gl.ARRAY_BUFFER,this.dynamicArray.byteLength,gl.DYNAMIC_DRAW)}this.dynamicArray.set(dynamic.data);if(need)gl.bufferSubData(gl.ARRAY_BUFFER,0,this.dynamicArray.subarray(0,need));this.drawBuffer(this.dynamicBuffer,dynamic.data.length/9);for(const actor of spriteDrawOrder(this,sprite))this.drawSprite(actor,night)}
}
// Ordered once; the original tie-breaking order is part of navigation behavior.
const ROUTE_MOVES=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]].map(([dx,dz])=>[dx,dz,Math.hypot(dx,dz)]);
export function route(start,end,solid,bounds,step=.38){
 const W=Math.ceil(bounds.w/step)+1,H=Math.ceil(bounds.d/step)+1;
 const clampCell=(x,z)=>[clamp(Math.round(x/step),1,W-2),clamp(Math.round(z/step),1,H-2)],cell=(x,z)=>z*W+x,st=clampCell(start.x,start.z);
 let e=clampCell(end.x,end.z);
 // The collision predicate is stationary during a synchronous A* search.
 // Cache only this search's lattice samples, never across scene mutations.
 const occupancy=new Uint8Array(W*H);
 const blocked=(x,z)=>{const id=cell(x,z),known=occupancy[id];if(known)return known===2;const hit=solid(x*step,z*step);occupancy[id]=hit?2:1;return !!hit};
 let best=Infinity;
 if(blocked(...e))for(let z=1;z<H-1;z++)for(let x=1;x<W-1;x++){
  if(blocked(x,z))continue;
  const d=Math.hypot(x*step-end.x,z*step-end.z)+.01*Math.hypot(x*step-start.x,z*step-start.z);
  if(d<best){best=d;e=[x,z]}
 }
 const id=cell(...st),goal=cell(...e),g=new Float32Array(W*H).fill(Infinity),parent=new Int32Array(W*H).fill(-1),done=new Uint8Array(W*H),open=[];
 g[id]=0;const h=k=>Math.hypot(k%W-e[0],Math.floor(k/W)-e[1]);let order=0;
 const less=(a,b)=>a.f<b.f||(a.f===b.f&&a.order<b.order);
 const push=k=>{const node={k,f:g[k]+h(k),order:order++};let i=open.length;open.push(node);while(i>0){const p=(i-1)>>1;if(!less(node,open[p]))break;open[i]=open[p];i=p}open[i]=node};
 const pop=()=>{const root=open[0],tail=open.pop();if(open.length){let i=0;while(i*2+1<open.length){const a=i*2+1,b=a+1,j=b<open.length&&less(open[b],open[a])?b:a;if(!less(open[j],tail))break;open[i]=open[j];i=j}open[i]=tail}return root.k};
 push(id);let max=W*H*3;
 while(open.length&&max--){
  let k=pop();if(done[k])continue;done[k]=1;
  if(k===goal){const out=[];while(k!==id&&k>=0){out.push({x:k%W*step,z:Math.floor(k/W)*step});k=parent[k]}out.reverse();if(!solid(end.x,end.z)&&Math.hypot(e[0]*step-end.x,e[1]*step-end.z)<.65)out.push(end);return out}
  const x=k%W,z=Math.floor(k/W);
  for(const [dx,dz,moveCost] of ROUTE_MOVES){
   const nx=x+dx,nz=z+dz,n=cell(nx,nz);
   if(nx<1||nz<1||nx>=W-1||nz>=H-1||done[n]||blocked(nx,nz))continue;
   if(dx&&dz&&(blocked(nx,z)||blocked(x,nz)))continue;
   const cost=g[k]+moveCost;if(cost<g[n]){g[n]=cost;parent[n]=k;push(n)}
  }
 }
 return [];
}
// CPU fallback: actual projected 3D triangles with per-pixel Z buffering.
// Cached static color/depth layers let animated meshes remain correctly occluded.
export class SoftwareRenderer{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:true});if(!this.ctx)throw Error('Canvas indisponível');this.yaw=.78;this.pitch=.75;this.target=[10,0,10];this.half=13;this.width=1;this.height=1;this.static=[];this.cacheKey='';this.lights=[];this.software=true;this.resize()}
 resize(){let w=this.canvas.clientWidth,h=this.canvas.clientHeight,dim=renderDimensions(w,h,{software:true,mode:this.qualityMode||'auto',scale:this.resolutionScale||1,dpr:globalThis.devicePixelRatio||1});if(this.canvas.width!==dim.width||this.canvas.height!==dim.height||!this.colors){this.canvas.width=dim.width;this.canvas.height=dim.height;this.image=this.ctx.createImageData(dim.width,dim.height);this.colors=new Uint32Array(this.image.data.buffer);this.depth=new Float32Array(this.colors.length);this.staticColors=new Uint32Array(this.colors.length);this.staticDepth=new Float32Array(this.colors.length);this.cacheKey='';this.staticView=null;this.compositeRect=undefined}this.width=w;this.height=h;this.ratio=dim.ratio}
 basis(){Renderer.prototype.basis.call(this);snapTranslation(this,this.staticView)}

 project(x,y,z){return Renderer.prototype.project.call(this,x,y,z)}
 groundAt(x,y){return Renderer.prototype.groundAt.call(this,x,y)}
 setStatic(m){this.static=chunkMesh(m.data);this.cacheKey='';this.staticView=null}
 staticShade(chunk,night,key){if(chunk.shadeKey===key&&chunk.shades)return chunk.shades;let data=chunk.data,colors=new Uint32Array(data.length/27);for(let i=0;i<data.length;i+=27){let nx=(data[i+3]+data[i+12]+data[i+21])/3,ny=(data[i+4]+data[i+13]+data[i+22])/3,nz=(data[i+5]+data[i+14]+data[i+23])/3;colors[i/27]=this.triangleColor(data,i,nx,ny,nz,night)}chunk.shadeKey=key;chunk.shades=colors;return colors}
 triangleColor(data,i,nx,ny,nz,night){
  const diffuse=Math.max(0,-nx*.43+ny*.72+nz*.55),light=.64+.16*Math.max(ny,0)+.25*diffuse;
  const red=data[i+6]*light*1.04,green=data[i+7]*light*1.02,blue=data[i+8]*light;
  // Daytime needs neither local-light allocations nor an RGB array.
  if(!night)return (255<<24)|(Math.round(clamp(blue,0,1)*255)<<16)|(Math.round(clamp(green,0,1)*255)<<8)|Math.round(clamp(red,0,1)*255);
  const local=localLight((data[i]+data[i+9]+data[i+18])/3,(data[i+1]+data[i+10]+data[i+19])/3,(data[i+2]+data[i+11]+data[i+20])/3,this.lights);
  const rgb=nightTint(red,green,blue,night,local.power,local.emit),r=Math.round(rgb[0]*255),g=Math.round(rgb[1]*255),bl=Math.round(rgb[2]*255);return (255<<24)|(bl<<16)|(g<<8)|r
 }

 raster(data,night,colors,depths,shades=null,rects=null){let rx=this.right,up=this.up,v=this.view,tx=this.target[0],ty=this.target[1],tz=this.target[2],W=this.canvas.width,H=this.canvas.height,hw=W/2,hh=H/2,kx=hw/this.halfW,ky=hh/this.half;
 const X=(x,y,z)=>hw+((x-tx)*rx[0]+(y-ty)*rx[1]+(z-tz)*rx[2])*kx,Y=(x,y,z)=>hh-((x-tx)*up[0]+(y-ty)*up[1]+(z-tz)*up[2])*ky,Z=(x,y,z)=>x*v[0]+y*v[1]+z*v[2];
 for(let i=0;i<data.length;i+=27){let x=data[i],y=data[i+1],z=data[i+2],x1=data[i+9],y1=data[i+10],z1=data[i+11],x2=data[i+18],y2=data[i+19],z2=data[i+20];let nx=(data[i+3]+data[i+12]+data[i+21])/3,ny=(data[i+4]+data[i+13]+data[i+22])/3,nz=(data[i+5]+data[i+14]+data[i+23])/3;if(nx*v[0]+ny*v[1]+nz*v[2]<-.05)continue;
 let ax=X(x,y,z),ay=Y(x,y,z),bx=X(x1,y1,z1),by=Y(x1,y1,z1),cx=X(x2,y2,z2),cy=Y(x2,y2,z2),az=Z(x,y,z),bz=Z(x1,y1,z1),cz=Z(x2,y2,z2);let minX=Math.max(0,Math.floor(Math.min(ax,bx,cx))),maxX=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx))),minY=Math.max(0,Math.floor(Math.min(ay,by,cy))),maxY=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));if(maxX<minX||maxY<minY)continue;
 if(rects?.length){
  let intersects=false;for(const r of rects)if(maxX>=r.x0&&minX<=r.x1&&maxY>=r.y0&&minY<=r.y1){intersects=true;break}
  if(!intersects)continue;
 }
 let divisor=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(divisor)<.025)continue;let inv=1/divisor,du=(by-cy)*inv,dv=(cy-ay)*inv,dyu=(cx-bx)*inv,dyv=(ax-cx)*inv;
 let color=shades?shades[i/27]:this.triangleColor(data,i,nx,ny,nz,night);
 for(let r=0;r<(rects?.length||1);r++){let clip=rects?.[r],l=clip?Math.max(minX,clip.x0):minX,rr=clip?Math.min(maxX,clip.x1):maxX,top=clip?Math.max(minY,clip.y0):minY,bottom=clip?Math.min(maxY,clip.y1):maxY;if(l>rr||top>bottom)continue;
 for(let py=top;py<=bottom;py++){let u=du*(l+.5-cx)+dyu*(py+.5-cy),vv=dv*(l+.5-cx)+dyv*(py+.5-cy),index=py*W+l;for(let px=l;px<=rr;px++,index++,u+=du,vv+=dv){if(u>=-.001&&vv>=-.001&&u+vv<=1.001){let d=cz+(az-cz)*u+(bz-cz)*vv;if(d>depths[index]+.00001){depths[index]=d;colors[index]=color}}}}}
 }}
 prepareSpriteImage(image){
 if(!image?.complete||!image.naturalWidth)return false;
 this.spriteCache??=new WeakMap();if(!this.spriteCache.has(image)){let c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;let cx=c.getContext('2d',{willReadFrequently:true});cx.drawImage(image,0,0);this.spriteCache.set(image,cx.getImageData(0,0,c.width,c.height))}
 return true;
 }
 releaseSpriteImage(image){this.spriteCache?.delete(image)}
 drawSprite(sprite,night=0){
 if(!sprite?.image?.complete||!sprite.image.naturalWidth)return;
 let r=spriteProjection(this,sprite),W=this.canvas.width,H=this.canvas.height,sxScale=W/this.width,syScale=H/this.height,L=r.left*sxScale,R=r.right*sxScale,T=r.top*syScale,B=r.bottom*syScale;
 const left=Math.max(0,Math.floor(L)),right=Math.min(W,Math.ceil(R)),top=Math.max(0,Math.floor(T)),bottom=Math.min(H,Math.ceil(B));
 if(left>=right||top>=bottom||R<=L||B<=T)return;
 if(!this.spriteCache?.has(sprite.image))SoftwareRenderer.prototype.prepareSpriteImage.call(this,sprite.image);let atlas=this.spriteCache.get(sprite.image);
 let base=dot(this.target,this.view),cols=sprite.cols||4,rows=sprite.rows||4,aw=atlas.width/cols,ah=atlas.height/rows,src=atlas.data,dst=this.image.data;
 let sx0=sprite.col*aw,sy0=sprite.row*ah,sample=[0,0,0,0],minSX=Math.ceil(sx0),minSY=Math.ceil(sy0),maxSX=Math.max(minSX,Math.ceil(sx0+aw)-1),maxSY=Math.max(minSY,Math.ceil(sy0+ah)-1),local=night>0?localLight(sprite.x,.9,sprite.z,this.lights).power:0;
 // Both static and breathing sprites share the exact horizontal taps.
 // Only the local blanket band needs a per-pixel Y sample.
 const columns=Array.from({length:right-left},(_,i)=>{
  const u=(left+i+.5-L)/(R-L);if(u<0||u>=1)return null;
  const axis=spriteSampleAxis(sx0+(sprite.flipX?1-u:u)*aw-.5,minSX,maxSX);
  if(sprite.breath)axis.bx=Math.max(0,1-Math.abs((u-.48)/.32));
  return axis;
 });
 const tintR=1-night*.60+night*local*.84,tintG=1-night*.43+night*local*.72,tintB=1-night*.22+night*local*.45,outfit=sprite.outfit;
 for(let y=top;y<bottom;y++){let row=spriteRows(r,(y+.5)/syScale),v=row.v;if(v<0||v>=1)continue;let sy=sy0+v*ah-.5,depth=base+row.depth,breathY=0;
 if(sprite.breath){const by=Math.max(0,1-Math.abs((v-.58)/.23));breathY=sprite.breath*by*by*(ah-1)}
 const rowSample=spriteSampleAxis(sy,minSY,maxSY);
 for(let x=left;x<right;x++){let ind=y*W+x;if(depth+0.008<this.depth[ind])continue;
 const column=columns[x-left];if(!column)continue;
 const rowAxis=breathY&&column.bx?spriteSampleAxis(sy-breathY*column.bx*column.bx,minSY,maxSY):rowSample;
 samplePreparedSprite(src,atlas.width,column,rowAxis,sample);
 let a=sample[3];if(a<.035)continue;
 let di=ind*4,red=sample[0],green=sample[1],blue=sample[2];if(outfit){const r=red/255,g=green/255,b=blue/255,mask=clamp((Math.min(g,b)-r-.025)*7,0,1)*clamp((g-.18)*7,0,1);
  if(mask){const value=Math.max(g,b)*1.16*255;red=lerp(red,value*outfit[0],mask);green=lerp(green,value*outfit[1],mask);blue=lerp(blue,value*outfit[2],mask)}}
 if(night>0||outfit){red=clamp(red*tintR,0,255);green=clamp(green*tintG,0,255);blue=clamp(blue*tintB,0,255);}
 
 dst[di]=Math.round(red*a+dst[di]*(1-a));dst[di+1]=Math.round(green*a+dst[di+1]*(1-a));dst[di+2]=Math.round(blue*a+dst[di+2]*(1-a));dst[di+3]=Math.round((a+dst[di+3]/255*(1-a))*255);
 }}
 }
 // Conservative screen bounds: restore the previous AND current actors, including
 // transparent sprite margins. Invalid coordinates fall back to the whole frame.
 dynamicBounds(data,actors){
  const W=this.canvas.width,H=this.canvas.height,sx=W/this.width,sy=H/this.height;
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  const include=(l,t,r,b)=>{left=Math.min(left,l);top=Math.min(top,t);right=Math.max(right,r);bottom=Math.max(bottom,b)};
  if(data.length>81000)return {x0:0,y0:0,x1:W-1,y1:H-1};
  if(data.length){
   let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
   for(let i=0;i<data.length;i+=9){let x=data[i],y=data[i+1],z=data[i+2];x0=Math.min(x0,x);y0=Math.min(y0,y);z0=Math.min(z0,z);x1=Math.max(x1,x);y1=Math.max(y1,y);z1=Math.max(z1,z)}
   for(const x of [x0,x1])for(const y of [y0,y1])for(const z of [z0,z1]){const p=this.project(x,y,z);include(p.x,p.y,p.x,p.y)}
  }
  for(const actor of actors)if(actor.image?.complete&&actor.image.naturalWidth){const r=spriteProjection(this,actor);include(r.left,r.top,r.right,r.bottom)}
  if([left,right,top,bottom].some(Number.isNaN))return {x0:0,y0:0,x1:W-1,y1:H-1};
  if(left===Infinity)return null;
  const rect={x0:Math.max(0,Math.floor(left*sx)-2),y0:Math.max(0,Math.floor(top*sy)-2),x1:Math.min(W-1,Math.ceil(right*sx)+2),y1:Math.min(H-1,Math.ceil(bottom*sy)+2)};
  return rect.x0<=rect.x1&&rect.y0<=rect.y1?rect:null;
 }
 restoreComposite(rect,W){
  for(let y=rect.y0;y<=rect.y1;y++){
   const start=y*W+rect.x0,end=y*W+rect.x1+1;
   this.colors.set(this.staticColors.subarray(start,end),start);
   this.depth.set(this.staticDepth.subarray(start,end),start);
  }
 }
 render(dynamic,night=0,sprite=null,prepared=false){
  if(!prepared){this.resize();this.basis()}
  const start=performance.now();
  const W=this.canvas.width,H=this.canvas.height,view=this.staticView,lights=night?this.lights.map(l=>l.x+','+l.y+','+l.z+','+l.r).sort().join(';'):'',shadeKey=night+'|'+lights;
  let rects=null,reused=false;
  if(sameProjection(this,view)&&view.shadeKey===shadeKey){
   const shift=projectionShift(this,view),dx=Math.round(shift.x),dy=Math.round(shift.y);
   if(Math.abs(shift.x-dx)<1e-4&&Math.abs(shift.y-dy)<1e-4&&Math.abs(dx)<W&&Math.abs(dy)<H){
    reused=true;rects=exposedRects(W,H,dx,dy);
    if(dx||dy){scrollBuffer(this.staticColors,W,H,dx,dy,0);scrollBuffer(this.staticDepth,W,H,dx,dy,-1e9)}
   }
  }
  if(!reused){this.staticColors.fill(0);this.staticDepth.fill(-1e9);this.fullStaticRenders=(this.fullStaticRenders||0)+1}
  else if(rects.length)this.scrollStaticRenders=(this.scrollStaticRenders||0)+1;
  if(!reused||rects.length)for(const chunk of this.static)if(chunkVisible(chunk,this)&&(!rects||chunkIntersectsRects(chunk,this,rects)))this.raster(chunk.data,night,this.staticColors,this.staticDepth,this.staticShade(chunk,night,shadeKey),rects);
  this.staticView={target:this.target.slice(),yaw:this.yaw,pitch:this.pitch,half:this.half,cssW:this.width,cssH:this.height,w:W,h:H,shadeKey};
  const staticMs=performance.now()-start,cacheMode=!reused?'integral':rects.length?'deslocamento':'reuso',composeStart=performance.now();
  const actors=spriteDrawOrder(this,sprite),current=this.dynamicBounds(dynamic.data,actors),previous=this.compositeRect;
  this.compositeRect=current;
  // Only stationary, identically lit frames can reuse the displayed composite.
  // A pan, resize, world swap or lighting change always uploads the full image.
  let dirty=current&&previous?{x0:Math.min(current.x0,previous.x0),y0:Math.min(current.y0,previous.y0),x1:Math.max(current.x1,previous.x1),y1:Math.max(current.y1,previous.y1)}:current||previous;
  let partial=reused&&rects.length===0&&previous!==undefined;
  if(partial&&!dirty){this.compositePixels=0;this.lastRenderMetrics={cacheMode,staticMs,composeMs:performance.now()-composeStart,geometryMs:0,spriteMs:0,uploadMs:0,pixels:0};return}
  if(partial&&(dirty.x1-dirty.x0+1)*(dirty.y1-dirty.y0+1)>W*H*.65)partial=false;
  if(partial)this.restoreComposite(dirty,W);else{this.colors.set(this.staticColors);this.depth.set(this.staticDepth)}
  const composeMs=performance.now()-composeStart,geometryStart=performance.now();
  this.raster(dynamic.data,night,this.colors,this.depth);
  const geometryMs=performance.now()-geometryStart,spriteStart=performance.now();
  for(const actor of actors)this.drawSprite(actor,night);
  const spriteMs=performance.now()-spriteStart,uploadStart=performance.now();
  if(partial){const w=dirty.x1-dirty.x0+1,h=dirty.y1-dirty.y0+1;this.compositePixels=w*h;this.ctx.putImageData(this.image,0,0,dirty.x0,dirty.y0,w,h)}
  else{this.compositePixels=W*H;this.ctx.putImageData(this.image,0,0)}
  this.lastRenderMetrics={cacheMode,staticMs,composeMs,geometryMs,spriteMs,uploadMs:performance.now()-uploadStart,pixels:this.compositePixels};
 }
}

