import assert from 'node:assert/strict';
import {DEFAULT} from '../web/model.mjs';
import {makeWorld} from '../web/world.mjs';
import {npcMotionSample,spatialCollision} from '../web/performance.mjs';
import {createNPCs,npcVisible,npcPresent,tickNPCGroup,tickNPC} from '../web/npc.mjs';
import {npcFrame,drawNPCActivity} from '../web/npc-art.mjs';
import {NPC_SPACING} from '../web/interior-engine.mjs';
import {Mesh} from '../web/engine.mjs';

const n={id:'city-walker',x:2,z:3,prevX:0,prevZ:1,angle:-Math.PI+.1,prevAngle:Math.PI-.1,gait:.3,prevGait:0,walking:true};
const mid=npcMotionSample(n,.025);
assert.equal(mid.x,1);assert.equal(mid.z,2);assert.equal(mid.gait,.15);assert(Math.abs(mid.angle-Math.PI)<1e-9);
assert.equal(npcMotionSample(n,-1).x,0);assert.equal(npcMotionSample(n,1).x,2);
assert.equal(npcMotionSample({x:3,z:2,angle:1},.02).angle,1);
const early=npcFrame(n,0,0,()=>true,false,npcMotionSample(n,0));
const late=npcFrame(n,0,0,()=>true,false,npcMotionSample(n,.05));
assert.notEqual(early.col,late.col);assert.equal(n.gait,.3);

const s={...DEFAULT(),minutes:0},w=makeWorld(s,'city'),solid=spatialCollision(w.blocks,w.bounds);
const actors=createNPCs(s,w,p=>p,[]);
assert(actors.length>=3);assert(actors.every(a=>!npcPresent(s,a)));
s.minutes=600;
const home={...actors[0].home};for(const a of actors)a.home={...home};
let rewards=0;const complete=()=>rewards++;
tickNPCGroup(actors,s,w,.05,()=>true,complete);
assert(actors.every(a=>npcVisible(s,a)&&!npcPresent(s,a)&&a.status==='Aguardando espaço livre'));
tickNPCGroup(actors,s,w,.05,solid,complete);
assert(actors.every(a=>npcPresent(s,a)));assert.equal(rewards,0);
for(let i=0;i<actors.length;i++){
 const a=actors[i];assert.equal(a.x,a.prevX);assert.equal(a.z,a.prevZ);
 for(const b of actors.slice(i+1))assert(Math.hypot(a.x-b.x,a.z-b.z)>=NPC_SPACING-1e-7);
}
const a=actors[0],start={x:a.x,z:a.z},goal={x:a.x+.4,z:a.z};
Object.assign(a,{phase:'walk',wait:0,path:[start,start,goal],destination:goal,step:{node:goal,label:'Caminhando',duration:1},stuck:0});
tickNPC(a,s,w,.05,()=>false,()=>{},[]);
assert(a.x>start.x&&a.walking);
for(const activity of ['clean','cook']){
 const actor={...n,walking:false,phase:'work',step:{activity},offset:0};
 const mesh=(t,reduced)=>{const m=new Mesh(.6);drawNPCActivity(m,actor,actor,0,t,reduced,mid);assert(m.data.length&&m.data.every(Number.isFinite));return m.data};
 assert.notDeepEqual(mesh(0,false),mesh(.3,false));
 assert.deepEqual(mesh(0,true),mesh(.3,true));
}
console.log('PASS NPC motion: shortest-arc heading, gait, queued spawns, shared clearance, waypoints and reduced motion');
