// Performance policy: deterministic, testable, independent of hardware APIs.
export function spatialCollision(blocks,bounds,cellSize=2){
 const cells=new Map(),key=(x,z)=>x+':'+z;
 for(const b of blocks){let x0=Math.floor((b.x-b.w/2)/cellSize),x1=Math.floor((b.x+b.w/2)/cellSize),z0=Math.floor((b.z-b.d/2)/cellSize),z1=Math.floor((b.z+b.d/2)/cellSize);for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){let k=key(x,z),a=cells.get(k);if(a)a.push(b);else cells.set(k,[b])}}
 return (x,z,r=.28)=>{if(x<.35+r||z<.35+r||x>bounds.w-.35-r||z>bounds.d-.35-r)return true;
 for(let a=Math.floor((x-r)/cellSize);a<=Math.floor((x+r)/cellSize);a++)for(let c=Math.floor((z-r)/cellSize);c<=Math.floor((z+r)/cellSize);c++){let list=cells.get(key(a,c));if(list)for(let b of list)if(Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r)return true}return false}
}
// Frame-rate policy and pacing are independent of browser rendering.
export const RATE_OPTIONS=[0,30,60,120];
export const deviceTarget=(mobile,software,mode,requested=0)=>{
 const target=RATE_OPTIONS.includes(requested)&&requested?requested:software||mode==='eco'||mobile&&mode!=='high'?30:60;
 return software?Math.min(30,target):target;
};
export function makeQuality(mobile,software,mode='auto',requested=0){
 if(!['auto','eco','high'].includes(mode))mode='auto';
 const fps=deviceTarget(mobile,software,mode,requested);
 return {mode,mobile,software,fps,requested,scale:mode==='eco'?.86:1,detail:software?(mode==='eco'?.52:mode==='high'?.82:.67):mode==='eco'?.65:mode==='high'?1:mobile?.83:1,slow:0,fast:0};
}
export function adaptQuality(q,cost,actualFps,moving=false){
 if(q.mode==='high')return q;
 // Do not resize the canvas or change mesh detail during camera motion.
 if(moving){q.slow=0;q.fast=0;return q}
 const budget=1000/q.fps;
 if(cost>budget*.82||(cost>budget*.40&&actualFps<q.fps*.94)){q.slow++;q.fast=0}
 else if(cost<budget*.44&&actualFps>=q.fps*.98){q.fast++;q.slow=0}
 else{q.slow=0;q.fast=0}
 if(q.slow>=2){q.scale=Math.max(q.mode==='eco'?.80:.90,q.scale-.025);q.detail=Math.max(q.software?.52:.60,q.detail-.03);q.slow=0}
 if(q.fast>=6){q.scale=Math.min(q.mode==='eco'?.86:1,q.scale+.025);q.detail=Math.min(q.software?(q.mode==='eco'?.58:.75):q.mode==='eco'?.72:1,q.detail+.03);q.fast=0}return q;
}
// Maintain a deadline instead of rounding every frame to a display refresh.
// Missed deadlines are skipped; the renderer never attempts a burst of frames.
export class FramePacer{
 constructor(){this.reset()}
 reset(){this.next=null;this.rate=0}
 ready(now,rate,force=false){
  const interval=1000/rate;
  if(force||this.next===null||this.rate!==rate){this.rate=rate;this.next=now+interval;return true}
  if(now+1.2<this.next)return false;
  this.next+=Math.max(1,Math.floor((now+1.2-this.next)/interval)+1)*interval;
  return true;
 }
}
// Fixed simulation steps, with bounded catch-up after a long interruption.
export class FixedStepper{
 constructor(step=1/60,maxSteps=12){this.step=step;this.maxSteps=maxSteps;this.reset()}
 reset(){this.carry=0}
 advance(seconds,callback){this.carry+=Math.max(0,Math.min(seconds,this.step*this.maxSteps));let n=0;
  while(this.carry+1e-9>=this.step&&n<this.maxSteps){this.carry-=this.step;callback(this.step);n++}
  this.carry=Math.max(0,this.carry);return n;
 }
}
// Keep a single mesh per actor, regenerated only when its quantized pose changes.
export class PoseCache{
 constructor(){this.entries=new Map()}
 clear(){this.entries.clear()}
 get(id,key,build){const old=this.entries.get(id);if(old?.key===key)return old.mesh;const mesh=build();this.entries.set(id,{key,mesh});return mesh}
}
export function chunkMesh(data,cell=7){
 const chunks=new Map();
 for(let i=0;i<data.length;i+=27){let k=Math.floor((data[i]+data[i+9]+data[i+18])/3/cell)+':'+Math.floor((data[i+2]+data[i+11]+data[i+20])/3/cell),c=chunks.get(k);if(!c){c={data:[],min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};chunks.set(k,c)}
 for(let j=0;j<27;j++)c.data.push(data[i+j]);for(let v=0;v<27;v+=9)for(let d=0;d<3;d++){let value=data[i+v+d];if(value<c.min[d])c.min[d]=value;if(value>c.max[d])c.max[d]=value}}
 return [...chunks.values()].map(c=>({...c,data:new Float32Array(c.data),center:c.min.map((n,i)=>(n+c.max[i])*.5),radius:c.min.map((n,i)=>(c.max[i]-n)*.5)}));
}
export function chunkVisible(c,r){let d=c.center.map((n,i)=>n-r.target[i]),project=(v,a)=>v[0]*a[0]+v[1]*a[1]+v[2]*a[2],extent=a=>Math.abs(a[0])*c.radius[0]+Math.abs(a[1])*c.radius[1]+Math.abs(a[2])*c.radius[2];return Math.abs(project(d,r.right))<=r.halfW+extent(r.right)&&Math.abs(project(d,r.up))<=r.half+extent(r.up)}

// Follow with a small dead zone, continuous easing, and exact settling for the CPU's static cache.
export function cameraFollow(current,aim,dt,deadZone=.0,rate=5){
 const dx=aim.x-current.x,dz=aim.z-current.z,d=Math.hypot(dx,dz);
 if(d<=deadZone+.001)return {...current};
 const amount=(d-deadZone)*(1-Math.exp(-Math.max(0,dt)*rate));
 if(d-deadZone<.008)return {x:aim.x-dx/d*deadZone,z:aim.z-dz/d*deadZone};
 return {x:current.x+dx/d*amount,z:current.z+dz/d*amount};
}
export function smoothValue(current,target,dt,rate=7){return Math.abs(target-current)<.004?target:current+(target-current)*(1-Math.exp(-Math.max(0,dt)*rate))}

// Foreground games use RAF; menus need only periodic bookkeeping; hidden pages
// are explicitly suspended. Inject the host for deterministic lifecycle tests.
export class GameLoop{
 constructor(callback,host=globalThis){this.callback=callback;this.host=host;this.mode='off';this.pending=null;this.generation=0}
 setMode(mode){if(this.mode===mode)return;this.stop();this.mode=mode;this.schedule()}
 stop(){this.generation++;if(this.pending!==null){if(this.mode==='menu')this.host.clearTimeout(this.pending);else this.host.cancelAnimationFrame(this.pending)}this.pending=null;this.mode='off'}
 schedule(){if(this.pending!==null||this.mode==='off')return;const generation=this.generation,run=now=>{if(generation!==this.generation)return;this.pending=null;this.callback(now);this.schedule()};this.pending=this.mode==='menu'?this.host.setTimeout(()=>run(this.host.performance.now()),250):this.host.requestAnimationFrame(run)}
}
// Only rendered frame intervals are sampled. Pauses and mode changes break
// continuity; idle and moving samples remain distinct.
export class FrameStats{
 constructor(){this.reset()}
 reset(){this.previous=null;this.samples=[]}
 interrupt(){this.previous=null}
 record(now,cost,moving){
  const prev=this.previous;this.previous={now,moving};
  if(!prev||prev.moving!==moving||now<=prev.now)return;
  this.samples.push({at:now,dt:now-prev.now,cost,moving});
  if(this.samples.length>7200)this.samples.splice(0,120);
  if(this.samples[0]?.at<now-61000){const cut=this.samples.findIndex(s=>s.at>=now-60000);if(cut>0)this.samples.splice(0,cut)}
 }
 report(moving){
  const end=this.samples.at(-1)?.at??0,values=this.samples.filter(s=>s.moving===moving&&s.at>=end-60000);if(!values.length)return null;
  const time=values.reduce((n,s)=>n+s.dt,0),sorted=values.map(s=>s.dt).sort((a,b)=>a-b);
  return {frames:values.length,seconds:time/1000,fps:values.length*1000/time,p95:sorted[Math.ceil(sorted.length*.95)-1],meanCost:values.reduce((n,s)=>n+s.cost,0)/values.length,stutters:values.filter(s=>s.dt>50).length};
 }
}

// The renderer samples between two authoritative simulation positions. A scene
// transition or input cancellation snaps the track, never the game position.
export class MotionTrack{
 constructor(point){this.snap(point)}
 snap(point){this.previous={x:point.x,z:point.z}}
 begin(point){this.snap(point)}
 sample(point,alpha,blocked=()=>false){
  const t=Math.max(0,Math.min(1,Number.isFinite(alpha)?alpha:1));
  const x=this.previous.x+(point.x-this.previous.x)*t,z=this.previous.z+(point.z-this.previous.z)*t;
  return blocked(x,z)?{x:point.x,z:point.z}:{x,z};
 }
}
export const npcVisualPosition=(n,carry,step=.05)=>{
 const t=Math.max(0,Math.min(1,carry/step));
 return {x:(n.prevX??n.x)+(n.x-(n.prevX??n.x))*t,z:(n.prevZ??n.z)+(n.z-(n.prevZ??n.z))*t};
};
// Position, distance-driven gait and shortest-arc heading share the same AI clock.
export function npcMotionSample(n,carry,step=.05){
 const t=Math.max(0,Math.min(1,Number.isFinite(carry)?carry/step:1));
 const angle=n.angle??0,previous=n.prevAngle??angle,gait=n.gait||0,oldGait=n.prevGait??gait;
 return {...npcVisualPosition(n,t*step,step),angle:previous+Math.atan2(Math.sin(angle-previous),Math.cos(angle-previous))*t,gait:oldGait+(gait-oldGait)*t};
}
// CPU lighting uses the complete immutable scene list. The GPU shader still
// has a fixed uniform budget, so only WebGL selects the nearest lights.
export function sceneLights(lights,camera,software,limit=12){
 if(software)return lights;
 return lights.slice().sort((a,b)=>Math.hypot(a.x-camera.x,a.z-camera.z)-Math.hypot(b.x-camera.x,b.z-camera.z)).slice(0,limit);
}

// Diagnose callback cadence separately from JavaScript work. No timers are
// introduced and no hidden/background frame scheduling is bypassed.
export class CallbackDiagnostics {
 constructor(){this.reset()}
 reset(){this.previous=null;this.samples=[]}
 interrupt(){this.previous=null}
 record(now,work,rendered,phases={}){
  if(!Number.isFinite(now)||!Number.isFinite(work))return;
  const previous=this.previous;this.previous={now,work:Math.max(0,work),rendered:!!rendered,simulation:phases.simulation||0,render:phases.render||0,labels:phases.labels||0,bookkeeping:phases.bookkeeping||0,hud:phases.hud||0,save:phases.save||0,renderBreakdown:rendered&&phases.renderBreakdown?{...phases.renderBreakdown}:null};
  if(!previous||now<=previous.now)return;
  // Each gap follows the work and phases of the same previous callback.
  this.samples.push({...previous,at:now,dt:now-previous.now});
  if(this.samples.length>7200)this.samples.splice(0,120);
  if(this.samples[0]?.at<now-61000){const cut=this.samples.findIndex(s=>s.at>=now-60000);if(cut>0)this.samples.splice(0,cut)}
 }
 report(target=30){
  const end=this.samples.at(-1)?.at??0,a=this.samples.filter(s=>s.at>=end-60000);
  const ms=a.reduce((t,v)=>t+v.dt,0);if(a.length<4||ms<2000)return null;
  const mean=k=>a.reduce((t,v)=>t+v[k],0)/a.length,p95=k=>a.map(v=>v[k]).sort((x,y)=>x-y)[Math.ceil(a.length*.95)-1];
  const callbackFps=a.length*1000/ms,workP95=p95('work'),gapP95=p95('dt'),budget=1000/target,renderFps=a.filter(v=>v.rendered).length*1000/ms;
  const cause=callbackFps<target*.85&&workP95<budget*.7?'cadence':workP95>=budget?'work':renderFps>=target*.9?'normal':'mixed';
  const names={simulation:'simulação',render:'renderização',labels:'rótulos',bookkeeping:'processos periódicos',hud:'interface',save:'salvamento'};
  const phaseP95=Object.fromEntries(Object.keys(names).map(k=>[k,p95(k)]));
  const heaviest=Object.keys(names).reduce((a,b)=>phaseP95[b]>phaseP95[a]?b:a);
  // Compare CPU phases only on rendered callbacks, not idle scheduler gaps.
  const details=a.map(s=>s.renderBreakdown).filter(Boolean),metrics=['staticMs','composeMs','geometryMs','spriteMs','uploadMs'];
  const renderBreakdown=details.length?{count:details.length,full:details.filter(d=>d.cacheMode==='integral').length,...Object.fromEntries(metrics.map(k=>[k,details.map(d=>d[k]||0).sort((x,y)=>x-y)[Math.ceil(details.length*.95)-1]]))}:null;
  return {callbackFps,renderFps,workP95,gapP95,cause,seconds:ms/1000,simulationMs:mean('simulation'),renderMs:mean('render'),labelsMs:mean('labels'),phaseP95,heaviestPhase:{label:names[heaviest],ms:phaseP95[heaviest]},saveMaxMs:Math.max(...a.map(s=>s.save)),renderBreakdown};
 }
}
