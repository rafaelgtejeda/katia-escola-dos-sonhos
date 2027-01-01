import assert from 'node:assert/strict';
import {DEFAULT,total,addItem,recycle,cook,serve,organize,buy,progress,loadGame,saveGame} from '../web/model.mjs';
import {route} from '../web/engine.mjs';
import {makeWorld} from '../web/world.mjs';
let s=DEFAULT();assert.equal(addItem(s,'paper',20),12);assert.equal(total(s),12);assert.equal(addItem(s,'plastic'),0);assert.equal(recycle(s),60);assert.equal(s.cash,110);assert.equal(total(s),0);assert.equal(s.sold,12);assert.equal(progress(s).length,2);assert.equal(s.quest,2);assert.ok(buy(s,'library'));assert.ok(!buy(s,'library'));assert.equal(addItem(s,'food',2),2);assert.equal(cook(s),1);assert.equal(s.food,0);assert.equal(s.meal,1);assert.equal(serve(s),12);assert.equal(s.served,1);assert.equal(addItem(s,'book'),1);assert.equal(organize(s),10);assert.equal(s.organized,1);
let storage={d:{'katia-school-v1':JSON.stringify({cash:99,paper:3,built:['garden'],capacity:12,xp:45,quest:2})},getItem(k){return this.d[k]},setItem(k,v){this.d[k]=v}};let loaded=loadGame(storage,0);assert.equal(loaded.cash,99);assert.equal(loaded.paper,3);assert.equal(loaded.level,2);assert.ok(loaded.built.includes('garden'));assert.ok(saveGame(loaded,storage));assert.equal(loadGame(storage,Date.now()).cash,99);
let solid=(x,z)=>x<.5||z<.5||x>9.6||z>9.6||(x>3.5&&x<6.5&&z>3.5&&z<6.5);let r=route({x:2,z:5},{x:8,z:5},solid,{w:10,d:10});assert.ok(r.length>8);assert.ok(r.every(q=>!solid(q.x,q.z)));assert.ok(Math.abs(r.at(-1).x-8)<.4);
for(let area of ['campus','classroom','kitchen','library','lab','canteen']){let w=makeWorld(loaded,area);assert.ok(w.mesh.data.length>1000);assert.ok(w.nodes.length>=(area==='canteen'&&!loaded.built.includes('canteen')?1:2));assert.ok(w.mesh.data.every(Number.isFinite))}
console.log('PASS: inventory, economy, progression, migration, routes and all 6 scenes.');
import {campusBuildings,reputation,unlockCampus,changeCampus,hireStaff,staffWork} from '../web/model.mjs';
let network=DEFAULT();assert.equal(unlockCampus(network,'jardim'),false);network.cash=1000;network.level=5;assert.ok(buy(network,'library'));assert.ok(buy(network,'garden'));assert.equal(campusBuildings(network),2);assert.ok(unlockCampus(network,'jardim'));assert.ok(changeCampus(network,'jardim'));assert.equal(network.built.length,0);assert.ok(buy(network,'court'));assert.ok(changeCampus(network,'municipal'));assert.deepEqual(network.built,['library','garden']);assert.equal(campusBuildings(network),3);assert.ok(reputation(network)>=36);assert.ok(changeCampus(network,'jardim'));assert.deepEqual(network.built,['court']);let w2=makeWorld(network);assert.equal(w2.bounds.w,25);assert.ok(w2.mesh.data.every(Number.isFinite));let migrated=loadGame(storage,Date.now());assert.deepEqual(migrated.unlockedCampuses,['municipal']);assert.equal(migrated.version,5);network.cash=1000;network.level=14;assert.ok(hireStaff(network,'kitchen'));assert.equal(hireStaff(network,'kitchen'),false);assert.equal(staffWork(network,'kitchen'),0);addItem(network,'food',2);assert.equal(staffWork(network,'kitchen'),12);assert.equal(network.served,1);assert.ok(hireStaff(network,'teaching'));assert.equal(staffWork(network,'teaching'),8);assert.ok(hireStaff(network,'recycling'));assert.equal(staffWork(network,'recycling'),1);assert.equal(network.paper,1);
console.log('PASS: multi-campus unlock and isolated construction, automated staff and migration.');
import {createNPCs,tickNPC,npcStats,motivateNPC,STUDENTS,npcVisible} from '../web/npc.mjs';
import {resourceAvailable,completeStaffTask,canHire} from '../web/model.mjs';
let v5=DEFAULT();let map=makeWorld(v5);assert.deepEqual(map.bounds,{w:36,d:37.2});assert.equal(createNPCs(v5,map,p=>p).length,0);assert.equal(resourceAvailable(v5,'wood'),false);assert.equal(canHire(v5,'recycling'),false);
v5.level=8;v5.xp=315;v5.cash=5000;assert.ok(hireStaff(v5,'recycling'));assert.ok(hireStaff(v5,'kitchen'));assert.ok(hireStaff(v5,'teaching'));assert.equal(resourceAvailable(v5,'wood'),true);assert.ok(resourceAvailable(v5,'metal'));assert.ok(!canHire(v5,'deputy'));
const solidMap=(x,z,r=.17)=>x<.35+r||z<.35+r||x>map.bounds.w-.35-r||z>map.bounds.d-.35-r||map.blocks.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r);
const findFree=(pos)=>{if(!solidMap(pos.x,pos.z))return pos;for(let r=.3;r<8;r+=.3)for(let i=0;i<24;i++){let a=i*Math.PI/12,q={x:pos.x+r*Math.cos(a),z:pos.z+r*Math.sin(a)};if(!solidMap(q.x,q.z))return q}return {x:9,z:12}};
let npcs=createNPCs(v5,map,findFree);assert.equal(npcs.length,3+STUDENTS.filter(a=>a.level<=8).length);let startCash=v5.cash;
for(let i=0;i<6200;i++)for(let n of npcs)tickNPC(n,v5,map,.05,solidMap);
console.log(npcs.map(n=>({id:n.id,tasks:npcStats(v5,n.id).tasks,morale:npcStats(v5,n.id).morale,status:n.status})));
for(let id of ['recycling','kitchen','teaching','student1'])assert.ok(npcStats(v5,id).tasks>0,id+' actually completed jobs');
assert.ok(v5.cash>startCash);let pupil=npcs.find(n=>n.id==='student1'),employee=npcs.find(n=>n.id==='teaching');
for(let n of [pupil,employee]){let st=npcStats(v5,n.id);st.morale=20;n.phase='choose';n.wait=0;tickNPC(n,v5,map,.1,solidMap);assert.equal(n.phase,'demotivated');assert.ok(motivateNPC(v5,n.id));tickNPC(n,v5,map,.1,solidMap);assert.equal(n.phase,'choose')}
let dest=map.nodes.find(n=>n.id==='metalstock');assert.ok(route({x:9.6,z:12.3},dest,(x,z)=>solidMap(x,z,.28),map.bounds).length>0);
assert.ok(saveGame(v5,storage));let restored=loadGame(storage,Date.now());assert.equal(restored.staffStats.teaching.tasks,v5.staffStats.teaching.tasks);assert.equal(restored.studentStats.student1.morale,v5.studentStats.student1.morale);console.log('PASS: bigger campus, progressive resources, staff and pupil unlocks, navigation, jobs, morale, encouragement and persistence.');
// Walk cycle is driven by displacement, not by wall clock time.
import {advanceGait,gaitFrame,facingColumn,STRIDE_LENGTH} from '../web/animation.mjs';
assert.equal(gaitFrame(advanceGait(0,STRIDE_LENGTH*.26)),1);assert.equal(gaitFrame(advanceGait(0,STRIDE_LENGTH*.51)),2);assert.ok(Math.abs(advanceGait(.4,0)-.4)<1e-8);assert.equal(facingColumn(Math.PI/2,0,0),3);
// Per-pixel depth rejects a foreground obstruction and retains the visible sprite beside it.
import {SoftwareRenderer,spriteProjection} from '../web/engine.mjs';
const mockImg={complete:true,naturalWidth:4,naturalHeight:1};
let cache=new WeakMap([[mockImg,{width:4,height:1,data:new Uint8ClampedArray([230,40,40,255,230,40,40,255,230,40,40,255,230,40,40,255])}]]);
let mock={canvas:{width:4,height:4},ratio:1,width:4,height:4,view:[0,0,1],target:[0,0,0],project(x,y,z){return {x:2,y:4-y,depth:z}},depth:new Float32Array(16).fill(-99),image:{data:new Uint8ClampedArray(64)},spriteCache:cache};
mock.depth[5]=3;SoftwareRenderer.prototype.drawSprite.call(mock,{image:mockImg,cols:4,rows:1,col:0,row:0,x:0,z:1,height:3},0);
assert.equal(mock.image.data[5*4+3],0,'foreground geometry occludes the sprite');assert.ok(mock.image.data.some((v,i)=>i%4===3&&v>0),'unobstructed part of sprite remains visible');
for(let id of ['classroom','kitchen']){let loc=map.nodes.find(n=>n.id===id);assert.ok(route({x:9.6,z:12.3},loc,(x,z)=>solidMap(x,z,.28),map.bounds).length>0,id+' remains accessible behind the facade')}
console.log('PASS: new facade, distance-based gait and depth-tested billboard pixels.');

// Floating pointer anchor, dead zone, analog movement, tap navigation and cancellation.
import {bindFloatingJoystick,joystickVector} from '../web/joystick.mjs';
assert.deepEqual(joystickVector(3,2,40),{x:0,z:0});
assert.ok(Math.abs(Math.hypot(...Object.values(joystickVector(60,60,40)))-1)<1e-10);
assert.ok(joystickVector(20,0,40).x>0&&joystickVector(20,0,40).x<1);
let events={},captured=null,fakeTime=0,taps=0,stops=0,input=null;
const surf={getBoundingClientRect:()=>({left:10,top:15}),addEventListener:(type,fn)=>events[type]=fn,setPointerCapture:id=>captured=id,hasPointerCapture:id=>captured===id,releasePointerCapture:()=>captured=null};
const ring={hidden:true,style:{},clientWidth:100},knob={style:{}};
let control=bindFloatingJoystick({surface:surf,base:ring,knob,onInput:v=>input=v,onTap:()=>taps++,onEnd:()=>stops++,clock:()=>fakeTime});
const e=(x,y,id=1)=>({clientX:x,clientY:y,pointerId:id,pointerType:'touch',button:0,preventDefault(){}});
events.pointerdown(e(125,410));assert.equal(ring.style.left,'115px');assert.equal(ring.style.top,'395px');assert.equal(ring.hidden,false);
events.pointermove(e(170,410));assert.ok(input.x>.9);assert.equal(input.z,0);
events.pointerup(e(170,410));assert.equal(taps,0);assert.equal(ring.hidden,true);assert.deepEqual(input,{x:0,z:0});
events.pointerdown(e(300,250,2));assert.equal(ring.style.left,'290px');assert.equal(ring.style.top,'235px');
fakeTime+=90;events.pointerup(e(301,250,2));assert.equal(taps,1);
events.pointerdown(e(90,100,3));events.pointercancel(e(90,100,4));assert.ok(control.isActive());events.pointercancel(e(90,100,3));assert.ok(!control.isActive());assert.equal(taps,1);
events.pointerdown(e(200,300,1));events.pointermove(e(240,300,1));events.pointermove(e(200,300,1));events.pointerup(e(200,300,1));assert.equal(taps,1,'returning to the origin after a drag must not trigger tap navigation');
events.pointerdown(e(40,50,1));fakeTime+=500;events.pointerup(e(40,50,1));assert.equal(taps,1,'hold is not a tap');
console.log('PASS: floating control reanchors, drag and tap are distinct, and cancel resets movement.');
import {readFileSync,statSync} from 'node:fs';
let index=readFileSync(new URL('../web/index.html',import.meta.url),'utf8'),main=readFileSync(new URL('../web/main3.mjs',import.meta.url),'utf8');
assert.ok(index.indexOf('id="loading"')<index.indexOf('<main id="game"'),'branded loader is first in DOM');
assert.ok(index.includes('class="booting"')&&index.includes('id="game" inert')&&index.includes('id="critical-loading"'));
assert.ok(main.includes('renderFirstFrame()}catch(e){if(renderer.software)throw e;useLightRenderer();renderFirstFrame()}'));
assert.ok(!main.includes('location.reload()'),'automatic startup does not reload the document');
const bytes=['katia','katia-walk-v6','katia-idle-v6'].reduce((n,v)=>n+statSync(new URL('../web/assets/'+v+'.webp',import.meta.url)).size,0);
assert.ok(bytes<850000,'character images use a compact WebP payload');
console.log('PASS: one critical loading screen, in-place renderer fallback, optimized assets.');
// Landscape objects must not prevent access to any existing gameplay destination.
for(const campus of ['municipal','jardim'])for(const built of [[],['library','garden','court','lab','canteen']]){
 const world=makeWorld({...DEFAULT(),campus,built});
 const solid=(x,z)=>x<.63||z<.63||x>world.bounds.w-.63||z>world.bounds.d-.63||world.blocks.some(o=>Math.abs(x-o.x)<o.w/2+.28&&Math.abs(z-o.z)<o.d/2+.28);
 const spawn=campus==='municipal'?{x:9.6,z:12.3}:{x:12.5,z:13.5};
 assert.ok(!solid(spawn.x,spawn.z),'starting point is clear');
 for(const n of world.nodes){
   let path=route(spawn,n,solid,world.bounds);
   assert.ok(path.length>0,campus+' '+n.id+' reachable');
   assert.ok(path.every(p=>!solid(p.x,p.z)),campus+' '+n.id+' collision-free route');
   assert.ok(Math.hypot(path.at(-1).x-n.x,path.at(-1).z-n.z)<2.4,campus+' '+n.id+' actionable distance');
 }
 assert.ok(world.mesh.data.every(Number.isFinite));
}
console.log('PASS: landscape navigation, all plots and both campuses with and without upgrades.');
// Plot layout regression: the canteen is no longer located over a main avenue.
for(const campus of ['municipal','jardim']){
 const map=makeWorld({...DEFAULT(),campus,built:['canteen','court']});
 const canteen=map.nodes.find(n=>n.id==='canteen');
 const building=map.blocks.find(b=>Math.abs(b.x-canteen.x)<.01&&b.z<canteen.z&&canteen.z-b.z<2.5&&b.w>3);
 assert.ok(building,campus+' canteen footprint');
 const avenue=campus==='municipal'?{x:10,w:4.1}:{x:12.5,w:4.7};
 assert.ok(Math.abs(building.x-avenue.x)>(building.w+avenue.w)/2,campus+' no canteen overlap with avenue');
 assert.equal(map.nodes.filter(n=>n.id==='court').length,1);
 if(campus==='municipal'){
   const playground=map.nodes.find(n=>n.id==='sports');
   assert.equal(playground.label,'Parquinho infantil');
   assert.ok(playground.x-2.675>27.5+3.4/2,'playground outside east avenue');
 }
}
console.log('PASS: canteen off avenues, only one sports court and distinct playground.');
import {operations,periodAt,weatherAt,personnel,setPriority,train,maintain,upgradeRoom,roomRank,recordAction,tickOperations,weekly,claimWeekly} from '../web/school.mjs';
let ops=DEFAULT();ops.cash=1000;ops.level=10;assert.ok(hireStaff(ops,'teaching'));assert.equal(periodAt(540).id,'break');assert.equal(periodAt(720).id,'lunch');assert.equal(periodAt(1200).id,'closed');assert.equal(weatherAt(5).id,'rain');assert.ok(setPriority(ops,'teaching'));assert.equal(personnel(ops,'teaching').priority,'support');assert.ok(train(ops,'teaching'));assert.equal(personnel(ops,'teaching').training,1);assert.ok(upgradeRoom(ops,'classroom'));assert.equal(roomRank(ops,'classroom'),1);assert.equal(upgradeRoom(ops,'library'),false);let o=operations(ops);o.cleanliness=35;o.condition=50;assert.ok(maintain(ops));assert.equal(o.cleanliness,53);recordAction(ops,'cleaning');assert.equal(o.cleanliness,58);assert.ok(tickOperations(ops));assert.equal(tickOperations(ops),false);weekly(ops);ops.sold+=20;assert.ok(claimWeekly(ops));assert.equal(claimWeekly(ops),false);
let opsStore={data:{},setItem(k,v){this.data[k]=v},getItem(k){return this.data[k]}};assert.ok(saveGame(ops,opsStore));let restoredOps=loadGame(opsStore);assert.equal(personnel(restoredOps,'teaching').training,1);assert.equal(roomRank(restoredOps,'classroom'),1);assert.equal(weekly(restoredOps).claimed,true);
for(let area of ['classroom','kitchen','library','lab','canteen','admin']){
 let w=makeWorld({...ops,built:['library','lab','canteen']},area),solid=(x,z)=>x<.63||z<.63||x>w.bounds.w-.63||z>w.bounds.d-.63||w.blocks.some(b=>Math.abs(x-b.x)<b.w/2+.28&&Math.abs(z-b.z)<b.d/2+.28);
 let spawn={x:5,z:6.85};assert.ok(!solid(spawn.x,spawn.z),area+' spawn clear');for(let n of w.nodes){let path=route(spawn,n,solid,w.bounds);assert.ok(path.length>0,area+' '+n.id+' accessible');assert.ok(path.every(q=>!solid(q.x,q.z)),area+' collision-free');assert.ok(Math.hypot(path.at(-1).x-n.x,path.at(-1).z-n.z)<1.3,area+' node actionable')}
}
let routine=DEFAULT();routine.level=5;routine.minutes=550;let world=makeWorld(routine);let pupil2=createNPCs(routine,world,p=>p).find(n=>n.student);pupil2.wait=0;tickNPC(pupil2,routine,world,.05,()=>false);assert.ok(pupil2.status.includes('recreio'));routine.minutes=740;pupil2.phase='choose';pupil2.steps=[];pupil2.wait=0;tickNPC(pupil2,routine,world,.05,()=>false);assert(!npcVisible(routine,pupil2));assert.equal(pupil2.status,'Em Cozinha');const lunchWorld=makeWorld(routine,'kitchen'),lunchPupil=createNPCs(routine,lunchWorld,p=>p).find(n=>n.id===pupil2.id);tickNPC(lunchPupil,routine,lunchWorld,.05,()=>false);assert(npcVisible(routine,lunchPupil));assert.ok(lunchPupil.status.includes('merenda'));routine.minutes=1200;pupil2.phase='choose';pupil2.wait=0;tickNPC(pupil2,routine,world,.05,()=>false);assert.ok(pupil2.status.includes('expediente'));
console.log('PASS: new schedule, weather, training, upgrades, maintenance, weekly challenge, save migration, all interior access and student routines.');
assert.ok(saveGame(ops,opsStore));opsStore.data['katia-school-v3']='{invalid';let backup=loadGame(opsStore);assert.equal(roomRank(backup,'classroom'),1);assert.equal(personnel(backup,'teaching').training,1);
console.log('PASS: automatic backup recovers a damaged primary save.');
import {localLight,nightTint,uniformTint} from '../web/engine.mjs';
import {facingEight,panoramaHalf} from '../web/animation.mjs';
import {remoteSlot,canUseUniform,nightFactor} from '../web/school.mjs';
assert.equal(nightFactor(0),1);assert.equal(nightFactor(720),0);assert.equal(nightFactor(1110),.5);
const lamp={x:3,y:2.3,z:4,r:5.7};
let closeLight=localLight(3,0,4,[lamp]),farLight=localLight(20,0,4,[lamp]);assert.ok(closeLight.power>.5);assert.equal(farLight.power,0);assert.ok(nightTint(.5,.5,.5,1,closeLight.power)[0]>nightTint(.5,.5,.5,1,farLight.power)[0]);
for(let d=0;d<8;d++)assert.equal(facingEight(-d*Math.PI/4,0,(d+4)%8),d);
for(let aspect of [.475,1.33,1.777,2.4])for(let yaw of [0,.78,1.57,2.34]){let h=panoramaHalf(36,32,yaw,.75,aspect);assert.ok(h*aspect>(Math.abs(Math.cos(yaw))*36+Math.abs(Math.sin(yaw))*32)/2)}
assert.ok(canUseUniform(5,2));assert.ok(!canUseUniform(4,2));assert.deepEqual(uniformTint(.7,.5,.3,[.4,.3,.7]),[.7,.5,.3]);assert.notDeepEqual(uniformTint(.1,.55,.5,[.75,.2,.2]),[.1,.55,.5]);
let remote=DEFAULT();assert.equal(remoteSlot(remote,'teaching',false),false);remote.minutes+=75;assert.equal(remoteSlot(remote,'teaching',false),true);assert.equal(remoteSlot(remote,'teaching',false),false);remote.minutes+=75;assert.equal(remoteSlot(remote,'teaching',true),false);assert.equal(remoteSlot(remote,'teaching',false),false);
for(let campus of ['municipal','jardim']){let w=makeWorld({...DEFAULT(),campus});assert.ok(w.lights.length>=6);assert.ok(w.mesh.flags.length>=1)}assert.equal(makeWorld(DEFAULT(),'classroom').lights.length,6);
console.log('PASS: local illumination, night transitions, eight directions, responsive projection, uniforms and exclusive background schedules.');
