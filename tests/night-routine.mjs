import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DEFAULT} from '../web/model.mjs';
import {validateSnapshot} from '../web/save-tools.mjs';
import {visitCity,enterCityRoom,cityState,workCredit} from '../web/city.mjs';
import {makeWorld} from '../web/world.mjs';
import {spatialCollision} from '../web/performance.mjs';
import {planWalk,segmentFree,canInteract} from '../web/navigation.mjs';
import {journeyGoal,journeyStep} from '../web/journey.mjs';
import {Mesh,SoftwareRenderer,spriteProjection,spriteRows} from '../web/engine.mjs';
import {bedFacing,snapBedYaw,sleepingSprite,coupleBedSprite,restCamera,COUPLE_ATLAS,SLEEP_ATLAS,COUPLE_MOTION,coupleMotionFrame,restBreath} from '../web/bed-sprites.mjs';
import {NIGHT,BED,rafaelRoutine,onBench,atHome,sampleRafaelRoute,rafaelWalkFrame,canSleep,wakeTarget,minutesUntilDawn,settleRest,sanitizeNight,rested,restFrame,REST_DURATION} from '../web/night-routine.mjs';
import {advanceClockMinute} from '../web/game-clock.mjs';
import {life} from '../web/life.mjs';
import {startReport} from '../web/management.mjs';
for(const [m,id] of [[0,'sleeping'],[359,'sleeping'],[360,'cityWalk'],[384,'cityWalk'],[385,'transit'],[395,'schoolWalk'],[419,'schoolWalk'],[420,'bench'],[1139,'bench'],[1140,'schoolWalk'],[1160,'transit'],[1170,'cityWalk'],[1194,'cityWalk'],[1195,'sleeping'],[1439,'sleeping']])assert.equal(rafaelRoutine(m).id,id);
for(let minute=0;minute<1440;minute++){const r=rafaelRoutine(minute);assert(r.progress>=0&&r.progress<=1)}
let state=DEFAULT();
for(const minute of [419,420,1139,1140,1195]){
 state.minutes=minute;const world=makeWorld(state,'campus',{coupleArt:true});
 assert.equal(world.rafaelBenchOccupied,onBench(minute));assert.equal(world.nodes.some(n=>n.id==='rafael'),onBench(minute));assert(world.romanceBench);
}
for(const [area,startId,endId] of [['campus',null,'city-gate'],['city','home','city-return']]){
 const world=makeWorld(state,area),solid=spatialCollision(world.blocks,world.bounds);
 const start=startId?world.nodes.find(n=>n.id===startId):{x:world.romanceBench.x,z:world.romanceBench.z+1.05},end=world.nodes.find(n=>n.id===endId);
 const path=planWalk(start,end,(x,z,r)=>solid(x,z,Math.max(r||.28,.36)),world.bounds),points=[start,...path];assert(path.length);
 for(let i=0;i<1000;i++){const q=sampleRafaelRoute(points,i/1000),r=sampleRafaelRoute(points,1-i/1000,true);assert(!solid(q.x,q.z));assert(Math.hypot(q.x-r.x,q.z-r.z)<.001)}
 for(let i=1;i<points.length;i++)assert(segmentFree(points[i-1],points[i],solid));
}
let home=makeWorld(state,'city-home'),bed=home.nodes.find(n=>n.id==='home-bed'),solid=spatialCollision(home.blocks,home.bounds);
assert(bed&&home.rafaelBed);assert.deepEqual({x:bed.x,z:bed.z},BED.approach);assert(!solid(bed.x,bed.z,.46));assert(planWalk({x:6,z:8.25},bed,solid,home.bounds).length);
assert(canInteract(bed,bed));assert.equal(journeyStep(journeyGoal('home','home-bed'),'city-home',home.nodes).node.id,'home-bed');
assert(home.bedMesh.data.length>0&&home.bedMesh.data.every(Number.isFinite));
for(let i=0;i<=20;i++)assert([0,1,2].includes(rafaelWalkFrame(i*.1)));
state=DEFAULT();state.cash=700;state.staff=['recycling'];state.minutes=660;life(state);startReport(state);for(let i=0;i<3;i++)workCredit(state);state.minutes=1220;
assert(!canSleep(state));assert(visitCity(state));assert(enterCityRoom(state,'city-home'));assert(canSleep(state));cityState(state).owned=['rose'];cityState(state).outfit='rose';
const target=wakeTarget(state),count=minutesUntilDawn(state);assert.deepEqual(target,{day:2,minutes:360});assert.equal(count,580);
let rollovers=0,earned=0;for(let i=0;i<count;i++){const e=advanceClockMinute(state);if(e.rollover)rollovers++;earned+=e.earned}
assert.equal(rollovers,1);assert.equal(earned,65);assert.equal(state.day,2);assert.equal(state.minutes,360);assert.equal(life(state).payDay,2);assert.equal(cityState(state).outfit,'rose');assert.equal(cityState(state).room,'city-home');assert(settleRest(state,target));assert(!settleRest(state,target));assert.equal(state.night.nights,1);assert(rested(state));
const restored=validateSnapshot(state);assert.equal(restored.night.nights,1);assert.equal(restored.night.lastRestDay,2);assert(rested(restored));restored.minutes=480;assert(!rested(restored));restored.minutes=30;assert(!canSleep(restored));
state=DEFAULT();assert(visitCity(state));assert(enterCityRoom(state,'city-home'));state.minutes=5;assert.deepEqual(wakeTarget(state),{day:1,minutes:360});assert.equal(minutesUntilDawn(state),355);assert(canSleep(state));assert(!settleRest(state,{day:1,minutes:5}));
state.night={lastRestDay:999,nights:-1};assert.deepEqual(sanitizeNight(state),{lastRestDay:1,nights:0});
let seen=new Set();for(let t=0;t<REST_DURATION;t+=.033)seen.add(restFrame(t).frame);assert.deepEqual([...seen],Array.from({length:14},(_,i)=>i));assert(restFrame(REST_DURATION+.001).done);
const motionFrames=new Set();for(let t=0;t<REST_DURATION;t+=1/120)motionFrames.add(coupleMotionFrame(t).index);
assert.equal(motionFrames.size,66);assert.equal(coupleMotionFrame(REST_DURATION).index,65);
for(let i=0;i<14;i++){const frame=coupleMotionFrame(i*.42);assert.equal(frame.index,i*5);assert.equal(frame.page,Math.floor(i*5/(COUPLE_MOTION.cols*COUPLE_MOTION.rows)));assert.equal(frame.cell,i*5%(COUPLE_MOTION.cols*COUPLE_MOTION.rows))}
assert.equal(restBreath(5,true),0);assert.equal(restBreath(5.46),0);assert.equal(restBreath(8.78),0);
assert(Math.abs(restBreath(6.1))>0&&Math.abs(restBreath(6.1))<=.006);
assert.equal(COUPLE_ATLAS.file,'couple-bed-v16.webp');assert.equal(COUPLE_MOTION.files.length,3);
for(const name of COUPLE_MOTION.files){const image=readFileSync('web/assets/'+name);assert.equal(image.toString('ascii',8,12),'WEBP');assert(image.length<650000);assert(readFileSync('web/sw.js','utf8').includes('/assets/'+name))}
for(const name of ['rafael-walk-night-v10.webp','couple-night-v10.webp',SLEEP_ATLAS.file,COUPLE_ATLAS.file]){const file=readFileSync('web/assets/'+name);assert.equal(file.toString('ascii',8,12),'WEBP');assert(file.length>10000);assert(readFileSync('web/sw.js','utf8').includes('/assets/'+name))}
assert(readFileSync('web/sw.js','utf8').includes('/night-routine.mjs'));
const fakeCanvas=(width,height)=>({clientWidth:width,clientHeight:height,width:0,height:0,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})});
for(const [w,h] of [[390,844],[844,390]]){
 const r=new SoftwareRenderer(fakeCanvas(w,h));r.target=[BED.x,1,BED.z];r.half=Math.max(3,2.5/(w/h));
 for(let i=0;i<8;i++){
  r.yaw=Math.PI/4-i*Math.PI/4;r.basis();const sp=sleepingSprite(r,{},1,true);
  assert.equal(sp.col+sp.row*4,i);assert.equal(bedFacing(r.yaw),i);assert(Math.abs(snapBedYaw(r.yaw+.03)-r.yaw)<1e-12);
  const rect=spriteProjection(r,sp);assert(Object.values(rect).every(Number.isFinite));assert(rect.right>rect.left&&rect.bottom>rect.top);
  const head=r.project(BED.head.x,1.30,BED.head.z),foot=r.project(BED.head.x,1.12,BED.head.z+2.10);
  for(const p of [head,foot])assert(p.x>rect.left&&p.x<rect.right&&p.y>rect.top&&p.y<rect.bottom,'bed landmarks remain in sprite');
  assert(spriteRows(rect,rect.top).depth<spriteRows(rect,rect.bottom).depth);
 }
 restCamera(r);r.basis();r.setStatic(home.mesh);r.render(new Mesh(),1);
 const cr=coupleBedSprite(r,{},0).rect,base=r.target.reduce((sum,v,i)=>sum+v*r.view[i],0);
 // These opaque headboard and pillow landmarks overlap the window in screen space; the bed must be in front.
 for(const [u,v] of [[.55,.13],[.68,.20],[.81,.25],[.85,.36],[.64,.43]]){const x=cr.left+u*(cr.right-cr.left),y=cr.top+v*(cr.bottom-cr.top),idx=Math.floor(y/r.height*r.canvas.height)*r.canvas.width+Math.floor(x/r.width*r.canvas.width);assert(spriteRows(cr,y).depth+base+.008>=r.depth[idx],'window must not occlude the couple or headboard')}
 for(let f=0;f<14;f++){const sp=coupleBedSprite(r,{},f),rect=sp.rect;assert.equal(sp.row*4+sp.col,f);assert(rect.left>=0&&rect.right<=w&&rect.top>=0&&rect.bottom<=h,'animated bed must fit phone');}
}
console.log('PASS: clock phases, empty bench, obstacle-free routes, bedroom interaction, single payroll/mission rollover, sleep persistence, no duplicate rest and approved animation atlas.')
