// Performance policy: deterministic, testable, independent of hardware APIs.
export function spatialCollision(blocks,bounds,cellSize=2){
 const cells=new Map(),key=(x,z)=>x+':'+z;
 for(const b of blocks){let x0=Math.floor((b.x-b.w/2)/cellSize),x1=Math.floor((b.x+b.w/2)/cellSize),z0=Math.floor((b.z-b.d/2)/cellSize),z1=Math.floor((b.z+b.d/2)/cellSize);for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){let k=key(x,z),a=cells.get(k);if(a)a.push(b);else cells.set(k,[b])}}
 return (x,z,r=.28)=>{if(x<.35+r||z<.35+r||x>bounds.w-.35-r||z>bounds.d-.35-r)return true;
 for(let a=Math.floor((x-r)/cellSize);a<=Math.floor((x+r)/cellSize);a++)for(let c=Math.floor((z-r)/cellSize);c<=Math.floor((z+r)/cellSize);c++){let list=cells.get(key(a,c));if(list)for(let b of list)if(Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r)return true}return false}
}
export const deviceTarget=(mobile,software,mode)=>software?(mobile?12:18):mode==='eco'?30:mode==='high'?60:mobile?30:60;
export function makeQuality(mobile,software,mode='auto'){let fps=deviceTarget(mobile,software,mode);return {mode,mobile,software,fps,scale:software?1:mode==='eco'?.72:mode==='high'?1:mobile?.9:1,detail:software?.55:mode==='eco'?.58:mode==='high'?1:mobile?.72:1,slow:0,fast:0}}
export function adaptQuality(q,cost,actualFps){if(q.mode==='high')return q;let budget=1000/q.fps;
 if(cost>budget*.74||actualFps<q.fps*.74){q.slow++;q.fast=0}else if(cost<budget*.4&&actualFps>=q.fps*.90){q.fast++;q.slow=0}else{q.slow=0;q.fast=0}
 if(q.slow>=2){q.scale=Math.max(q.software?.65:.55,q.scale-.10);q.detail=Math.max(.46,q.detail-.08);q.slow=0}
 if(q.fast>=5){q.scale=Math.min(q.mode==='eco'?.78:1,q.scale+.05);q.detail=Math.min(q.software?.65:q.mode==='eco'?.65:q.mobile?.8:1,q.detail+.04);q.fast=0}return q
}
export function chunkMesh(data,cell=7){
 const chunks=new Map();
 for(let i=0;i<data.length;i+=27){let k=Math.floor((data[i]+data[i+9]+data[i+18])/3/cell)+':'+Math.floor((data[i+2]+data[i+11]+data[i+20])/3/cell),c=chunks.get(k);if(!c){c={data:[],min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};chunks.set(k,c)}
 for(let j=0;j<27;j++)c.data.push(data[i+j]);for(let v=0;v<27;v+=9)for(let d=0;d<3;d++){let value=data[i+v+d];if(value<c.min[d])c.min[d]=value;if(value>c.max[d])c.max[d]=value}}
 return [...chunks.values()].map(c=>({...c,data:new Float32Array(c.data),center:c.min.map((n,i)=>(n+c.max[i])*.5),radius:c.min.map((n,i)=>(c.max[i]-n)*.5)}));
}
export function chunkVisible(c,r){let d=c.center.map((n,i)=>n-r.target[i]),project=(v,a)=>v[0]*a[0]+v[1]*a[1]+v[2]*a[2],extent=a=>Math.abs(a[0])*c.radius[0]+Math.abs(a[1])*c.radius[1]+Math.abs(a[2])*c.radius[2];return Math.abs(project(d,r.right))<=r.halfW+extent(r.right)&&Math.abs(project(d,r.up))<=r.half+extent(r.up)}
