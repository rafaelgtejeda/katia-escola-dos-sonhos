import assert from 'node:assert/strict';
import {DEFAULT,addItem,recycle,saveGame,loadGame,hireStaff,completeStaffTask,reputation} from '../web/model.mjs';
import {journal,missionState,syncMissions,claimMission,delegateMission,pinMission,pinnedMission,missionEvent,SEASONS} from '../web/mission-engine.mjs';
import {maintain,operations} from '../web/school.mjs';
import {currentReport} from '../web/management.mjs';
import {chooseLoveMoment,completeLoveEncounter,loveStatus} from '../web/romance.mjs';
import {beginEncounter,stepEncounter,encounterFrame,ENCOUNTER_STAGES} from '../web/couple-animation.mjs';
import {makeWorld} from '../web/world.mjs';
import {spatialCollision} from '../web/performance.mjs';
import {readFileSync} from 'node:fs';
const fresh=()=>({...DEFAULT(),cash:10000});
let s=fresh();syncMissions(s);let id='recycle:1',q=s.quest;assert(!claimMission(s,id));addItem(s,'paper',4);recycle(s);assert(journal(s).find(v=>v.id===id).ready);
let cash=s.cash,rep=reputation(s);assert(claimMission(s,id));assert.equal(s.cash-cash,25);assert.equal(currentReport(s).categories.rewards.in,25);assert(reputation(s)>rep);assert(!claimMission(s,id));assert.equal(s.quest,q);
let map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};assert(saveGame(s,storage));s=loadGame(storage);assert(!claimMission(s,id));assert.equal(missionState(s).history[0].status,'claimed');
s=fresh();s.level=8;s.xp=315;s.day=1;s.built=['garden','library'];syncMissions(s);
let lesson=journal(s).find(v=>v.id==='lesson:1');for(let k=0;k<4&&!lesson;k++){let v=journal(s).find(v=>v.category==='Diária');if(!v)break;for(const step of v.steps){if(step.key==='harvest'||step.key==='cook')missionEvent(s,step.key,step.goal);else s[step.key]=(s[step.key]||0)+step.goal}claimMission(s,v.id);lesson=journal(s).find(v=>v.id==='lesson:1')}
assert(lesson);assert(hireStaff(s,'teaching'));assert(delegateMission(s,lesson.id,'teaching'));assert(pinMission(s,lesson.id));assert.equal(pinnedMission(s).id,lesson.id);completeStaffTask(s,'teaching');assert(journal(s).find(v=>v.id===lesson.id).workerTasks>=1);assert(saveGame(s,storage));s=loadGame(storage);assert.equal(journal(s).find(v=>v.id===lesson.id).worker,'teaching');s.day++;syncMissions(s);assert(missionState(s).history.some(h=>h.id===lesson.id&&h.status==='expired'));
s=fresh();s.level=4;s.day=5;operations(s).condition=55;syncMissions(s);assert(maintain(s));assert(journal(s).find(x=>x.id==='repair:5').ready);assert(journal(s).find(x=>x.id==='rain:5').ready);
s=fresh();syncMissions(s);assert(completeLoveEncounter(s,chooseLoveMoment(s),1000));missionEvent(s,'romance');assert.equal(loveStatus(s,1001).multiplier,1.5);assert(journal(s).find(v=>v.id==='romance:1').ready);assert(!completeLoveEncounter(s,chooseLoveMoment(s),1001));
s=fresh();s.level=20;s.xp=900;s.day=8;s.built=['library','garden','court','lab','canteen'];s.unlockedCampuses.push('jardim');s.campusData.jardim={built:['library','garden','court']};s.staff=['recycling','kitchen','teaching','intern'];s.collected=100;s.sold=100;s.served=50;s.organized=20;s.lessons=50;operations(s).learning=90;operations(s).satisfaction=95;missionEvent(s,'care',10);missionEvent(s,'maintenance');s.life={eventCount:2};for(let i=0;i<SEASONS.length;i++){let x=journal(s).find(x=>x.id==='season:'+i);assert(x?.ready,x?.title);assert(claimMission(s,x.id));assert(!claimMission(s,x.id))}
for(const hz of [12,30,60,120]){const e=beginEncounter({x:0,z:0},{x:1,z:1}),poses=[];for(let i=0;i<hz*8;i++){let f=stepEncounter(e,1/hz);if(poses.at(-1)!==f.pose)poses.push(f.pose);if(f.done)break}assert(encounterFrame(e).done);assert.deepEqual(poses,[...ENCOUNTER_STAGES.map(s=>s.pose),'waiting'])}
for(const art of [false,true]){let world=makeWorld(DEFAULT(),'campus',{coupleArt:art}),node=world.nodes.find(n=>n.kind==='romance'),solid=spatialCollision(world.blocks,world.bounds);assert(node&&!solid(node.x,node.z));assert(!solid(world.romanceBench.katia.x,world.romanceBench.z+1.05))}
for(const pose of ['waiting','lower','lean','sitting']){let b=readFileSync('web/assets/couple-'+pose+'.webp');assert.equal(b.toString('ascii',8,12),'WEBP');assert(b.length<1000000)}
console.log('PASS: dynamic mission claims and ledger, old campaign, save, delegation, weather, seven seasons, love cooldown, 8-angle assets, encounter timing and approach collision.');
