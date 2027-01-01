import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DEFAULT,STAFF} from '../web/model.mjs';
import {makeWorld} from '../web/world.mjs';
import {spatialCollision} from '../web/performance.mjs';
import {NPC_BODY,NPC_SPACING} from '../web/interior-engine.mjs';
import {createNPCs,tickNPC,npcVisible,npcStats,STUDENTS} from '../web/npc.mjs';
import {pupilScene,activityOf} from '../web/npc-activities.mjs';
import {NPC_ATLASES,npcArt,npcFrame,drawNPCActivity} from '../web/npc-art.mjs';
import {Mesh,spriteProjection,SoftwareRenderer} from '../web/engine.mjs';
import {distance,groundOffset} from '../web/navigation.mjs';
const initial=()=>({...DEFAULT(),level:25,xp:1200,minutes:550,staff:STAFF.map(a=>a.id),built:['court','garden','library','lab','canteen'],expansion:{municipal:{opened:true,rooms:['arts','music']},jardim:{opened:true,rooms:['arts','music']}}});
const scenes=['campus','classroom','library','lab','arts','music','kitchen','canteen','city','city-boutique','city-gym','city-home'];
for(const day of [1,5])for(let min=0;min<1440;min+=5){
 const s={...initial(),day,minutes:min};
 for(const a of STUDENTS){const visible=scenes.filter(scene=>npcVisible(s,{...a,student:true,sceneArea:scene}));assert(visible.length<=1);assert(!visible.includes('city-home'));if(day===1&&pupilScene(s,a.id))assert.deepEqual(visible,[pupilScene(s,a.id)]);if(day===5&&min===550)assert.equal(pupilScene(s,a.id),'classroom')}
}
let minGap=Infinity,activeFrames=0,workKinds=new Set(),times=[];
function run(s,area,frames=1200){
 const world=makeWorld(s,area),solid=spatialCollision(world.blocks,world.bounds),actors=createNPCs(s,world,p=>p,[]),seen=new Map(),cash=s.cash,person=s.city.balance;
 for(let i=0;i<frames;i++){
  const t=performance.now(),active=actors.filter(n=>npcVisible(s,n));for(const n of actors)tickNPC(n,s,world,.05,solid,()=>{},active);times.push(performance.now()-t);
  for(let j=0;j<active.length;j++){
   const n=active[j],kind=activityOf(n);assert(!solid(n.x,n.z,.14),area+' collision');
   for(const m of active.slice(j+1)){
    const gap=distance(n,m);minGap=Math.min(minGap,gap);assert(gap>=NPC_BODY-1e-6,area+' body intersection');
    if(n.destination&&m.destination)assert(distance(n.destination,m.destination)>=NPC_SPACING-1e-6,area+' shared reservation')
   }
   if(!n.student||!kind)continue;
   workKinds.add(kind);activeFrames++;seen.set(kind,(seen.get(kind)||0)+1);
   if(['npc-court','npc-playground'].includes(n.step.node.id)){
    const surf=world.mesh.mapSurfaces.find(x=>x.type===(n.step.node.id==='npc-court'?'court':'playground'));assert(surf);
    assert(Math.abs(n.x-surf.x)<=surf.w/2&&Math.abs(n.z-surf.z)<=surf.d/2,'activity outside play surface');
   }
   if(i%41===0){const m=new Mesh(.55);drawNPCActivity(m,n,n,groundOffset(world,n),i*.05);assert(m.data.every(Number.isFinite));assert(m.data.length<18000)}
  }
 }
 if(area.startsWith('city')){assert.equal(s.cash,cash);assert.equal(s.city.balance,person);assert(!Object.keys(s.staffStats).some(k=>k.startsWith('city-')))}
 return {seen,actors,world,solid};
}
for(const campus of ['municipal','jardim']){
 const s=initial();s.campus=campus;const {seen,actors,world,solid}=run(s,'campus',1550);
 for(const a of ['ball','rope','sand','chat'])assert(seen.get(a)>20,campus+' no '+a);
 assert.equal(world.mesh.mapSurfaces.filter(x=>x.type==='court').length,1);
 assert.equal(world.mesh.mapSurfaces.filter(x=>x.type==='playground').length,1);
 assert(actors.some(n=>n.student&&npcStats(s,n.id).tasks>0));assert(actors.filter(n=>n.student).every(n=>npcStats(s,n.id).tasks<=1),'repeated art duplicated school credit');
 s.minutes=1205;for(const n of actors)tickNPC(n,s,world,.05,solid);assert(actors.every(n=>!n.destination));
}
for(const [area,activity] of [['classroom','write'],['library','read'],['lab','computer'],['arts','paint'],['music','music']]){
 const s=initial();let chosen;
 for(const m of [430,590,790,1000])if(STUDENTS.some(n=>pupilScene({...s,minutes:m},n.id)===area)){chosen=m;break}
 assert(chosen,area+' no assigned pupils');s.minutes=chosen;assert(run(s,area,800).seen.get(activity)>0,area+' inactive');
}
for(const area of ['canteen','kitchen']){
 const s=initial();s.minutes=745;if(area==='kitchen')s.built=s.built.filter(x=>x!=='canteen');
 assert(run(s,area,1000).seen.get('meal')>0,area+' no lunch animation');
}
for(const [area,activity] of [['city','ball'],['city-boutique','shop'],['city-gym','stretch']]){
 const s=initial();s.minutes=1120;assert(run(s,area,1100).seen.get(activity)>0,area+' no student leisure');
}
for(const n of STUDENTS){const a={...n,student:true,angle:0,phase:'work',step:{activity:'ball'},gait:.3};const art=npcArt(a);assert(art.key&&art.action);const front=npcFrame(a,0,1);assert.equal(front.key,art.action);assert.equal(front.col,0);assert.equal(npcFrame(a,0,1,()=>true,true).baseLift,0);
 const back=npcFrame({...a,artFacing:4},Math.PI,1);assert.equal(back.key,art.key);assert(back.col>=2);const walk=npcFrame({...a,walking:true,phase:'walk',gait:.3},0,1);assert.equal(walk.key,art.key);assert.equal(walk.col,1);
}
for(const f of Object.values(NPC_ATLASES)){const b=readFileSync('web/assets/'+f);assert.equal(b.toString('ascii',8,12),'WEBP');assert(b.length>100000&&b.length<500000);assert(readFileSync('web/sw.js','utf8').includes('/assets/'+f))}
const canvas={clientWidth:390,clientHeight:844,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})})};
const r=new SoftwareRenderer(canvas);r.target=[10,.7,10];r.basis();const rect=spriteProjection(r,{x:10,z:10,height:1.65,baseY:.07,image:{naturalWidth:1024,naturalHeight:1248},cols:4,rows:4});assert(rect.right>rect.left&&rect.bottom>rect.top);
times.sort((a,b)=>a-b);console.log('PASS: eight students, independent location schedule, both playgrounds and courts, '+workKinds.size+' action types, '+activeFrames+' activity ticks, min separation '+minGap.toFixed(3)+', NPC fixed-tick P95 '+times[Math.floor(times.length*.95)].toFixed(2)+' ms (synthetic, not device FPS).');
