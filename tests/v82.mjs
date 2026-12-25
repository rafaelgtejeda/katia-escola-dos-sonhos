import assert from 'node:assert/strict';
import {FramePacer,FixedStepper,PoseCache,makeQuality,adaptQuality,deviceTarget} from '../web/performance.mjs';
import {Mesh} from '../web/engine.mjs';
import {DEFAULT,loadGame} from '../web/model.mjs';
// Pacing does not round repeatedly to multiples of a display refresh.
for(const display of [60,90,120,144])for(const fps of [30,60,120]){
 const p=new FramePacer();let frames=0;
 for(let i=0;i<display*10;i++)if(p.ready(i*1000/display,fps))frames++;
 assert(Math.abs(frames/10-Math.min(fps,display))<1.1,`${display} Hz / ${fps}: ${frames}`);
}
const p=new FramePacer();assert(p.ready(0,30));assert(!p.ready(10,30));assert(p.ready(700,30));assert(!p.ready(701,30));
let distance=0;const simulation=new FixedStepper();for(let i=0;i<90;i++)simulation.advance(1/90,dt=>distance+=dt*3.6);assert(Math.abs(distance-3.6)<1e-8);
assert(simulation.advance(10,()=>{})<=12);simulation.reset();assert.equal(simulation.carry,0);
assert.equal(deviceTarget(true,true,'auto'),30);assert.equal(deviceTarget(false,true,'auto',120),30);assert.equal(deviceTarget(false,false,'auto',120),120);
const q=makeQuality(true,false,'auto',30),scale=q.scale;for(let i=0;i<2;i++)adaptQuality(q,15,27);assert(q.scale<scale);for(let i=0;i<25;i++)adaptQuality(q,100,5);assert(q.scale>=.45);assert(q.detail>=.46);
const cache=new PoseCache();let built=0;const generate=()=>{built++;return new Mesh().box(0,1,0,1,1,1,'#abc')};const pose=cache.get('npc','idle',generate);assert.equal(cache.get('npc','idle',generate),pose);assert.equal(built,1);const target=new Mesh().appendTranslated(pose,3,4);assert.equal(target.data.length,pose.data.length);for(let i=0;i<pose.data.length;i+=9){assert.equal(target.data[i],pose.data[i]+3);assert.equal(target.data[i+2],pose.data[i+2]+4);assert.equal(target.data[i+3],pose.data[i+3])}cache.get('npc','walk',generate);assert.equal(built,2);
const legacy={...DEFAULT(),frameRate:999,showFps:'yes'};const restored=loadGame({getItem:key=>key==='katia-school-v3'?JSON.stringify(legacy):null});assert.equal(restored.frameRate,0);assert.equal(restored.showFps,false);
console.log('PASS: 30/60/120 frame pacing at 60/90/120/144 Hz, fixed simulation, bounded recovery, adaptive quality, NPC pose cache, migration.');
