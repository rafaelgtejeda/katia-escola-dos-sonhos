import assert from 'node:assert/strict';
import {DEFAULT,QUESTS,UPGRADES,progress,addItem,recycle,buy,cook,serve,organize,upgradeBag,discardItem,MAX_BAG,saveGame,loadGame,resumeLocation} from '../web/model.mjs';
import {dailyStatus,claimDaily,settleExpiringRewards,recordLesson,missionGuide,eventGoal} from '../web/missions.mjs';
import {weekly} from '../web/school.mjs';
import {calendar,eventProgress,life} from '../web/life.mjs';
import {PROJECTS,schoolStock,schoolProjects,recordSchoolActivity,claimProject} from '../web/school-stock.mjs';
import {makeWorld} from '../web/world.mjs';
import {npcStats,createNPCs,tickNPC} from '../web/npc.mjs';
const s=DEFAULT(),rewards=[];
function check(index){rewards.push(...progress(s));assert.equal(s.quest,index);assert(Number.isFinite(s.cash)&&s.cash>=0);assert.equal(progress(s).length,0)}
assert.equal(missionGuide(s).action,'gotoCollect');addItem(s,'paper',5);check(1);
assert.equal(missionGuide(s).action,'gotoRecycle');addItem(s,'paper',3);recycle(s);check(2);
assert.equal(missionGuide(s).action,'missionBuild:library');assert(buy(s,'library'));check(3);
while(s.cash<140){addItem(s,'paper',12);recycle(s)}assert(buy(s,'garden'));check(4);
assert.equal(missionGuide(s).action,'gotoIngredients');addItem(s,'food',6);assert.equal(missionGuide(s).action,'gotoKitchen');
for(let i=0;i<3;i++)assert(cook(s));assert.equal(missionGuide(s).action,'gotoServe');for(let i=0;i<3;i++)assert(serve(s,'kitchen'));check(5);
assert.equal(missionGuide(s).action,'gotoBooks');addItem(s,'book',5);assert.equal(missionGuide(s).action,'gotoLibrary');for(let i=0;i<5;i++)assert(organize(s));check(6);
for(const u of UPGRADES.filter(u=>!s.built.includes(u.id))){while(s.cash<u.cost){addItem(s,'paper',12);recycle(s)}assert(buy(s,u.id))}
check(7);assert.equal(missionGuide(s).action,'gotoClass');
for(let i=0;i<5;i++)assert(recordLesson(s,'classroom',{kind:'lesson'},100000+i*5000));check(8);
assert.equal(rewards.length,QUESTS.length);assert.equal(new Set(rewards.map(q=>q.title)).size,QUESTS.length);assert.equal(missionGuide(s).action,'projects');
assert.equal(recordLesson(s,'classroom',{kind:'lesson'},120001),0);assert.equal(recordLesson(s,'classroom',{kind:'collect'},130000),0);
// Full inventory recovery: avoid impossible collect instructions and preserve paid capacity.
const full=DEFAULT();full.quest=4;full.book=12;assert.equal(missionGuide(full).action,'bag');assert(discardItem(full,'book'));assert.equal(full.book,11);assert(!discardItem(full,'__proto__'));assert.equal(addItem(full,'food',NaN),0);
full.cash=1000;full.capacity=196;assert(upgradeBag(full));assert.equal(full.capacity,MAX_BAG);assert(!upgradeBag(full));assert.equal(full.cash,910);
const storage={d:{},getItem(k){return this.d[k]},setItem(k,v){this.d[k]=v}};
full.capacity=216;assert(saveGame(full,storage));assert.equal(loadGame(storage).capacity,216);
s.location={campus:'municipal',area:'admin',x:5,z:5};s.xp=0;s.level=1;assert.equal(resumeLocation(s).area,'campus');
const network={...DEFAULT(),campus:'jardim',unlockedCampuses:['municipal','jardim'],campusData:{municipal:{built:['library']},jardim:{built:[]}},quest:5};assert.equal(missionGuide(network).action,'campus:municipal');
// Automatic settlement only grants completed, unclaimed goals, including inactive-campus projects.
const rollover=DEFAULT();rollover.day=7;rollover.unlockedCampuses.push('jardim');rollover.campusData.jardim={built:[]};dailyStatus(rollover);weekly(rollover);eventProgress(rollover);
rollover.collected=15;rollover.sold=20;recordSchoolActivity(rollover,'care',6);rollover.campus='jardim';recordSchoolActivity(rollover,'books',5);rollover.campus='municipal';
const result=settleExpiringRewards(rollover);assert.equal(result.claims,5);assert.equal(result.amount,40+60+120+60+65);assert.equal(settleExpiringRewards(rollover).claims,0);
rollover.day=8;assert.equal(dailyStatus(rollover).progress,0);assert.equal(eventProgress(rollover).progress,0);assert(!weekly(rollover).claimed);assert(!schoolProjects(rollover).some(p=>p.claimed));
assert(!claimDaily(rollover));assert.equal(settleExpiringRewards(rollover).claims,0);
for(let day=1;day<=14;day++)assert(eventGoal(calendar(rollover,day)).includes(String(calendar(rollover,day).goal)));
const malformed=DEFAULT();malformed.staffStats={kitchen:'bad'};malformed.studentStats={student1:{morale:999,energy:-12}};assert.equal(npcStats(malformed,'kitchen').energy,100);assert.equal(npcStats(malformed,'student1').morale,100);assert.equal(npcStats(malformed,'student1').energy,0);
const worker=DEFAULT();worker.staff=['kitchen'];worker.minutes=1200;const wn=createNPCs(worker,makeWorld(worker),p=>p)[0];wn.resting=true;wn.need='meal';wn.cargo='food';tickNPC(wn,worker,makeWorld(worker),.05,()=>false);assert(!wn.resting);assert.equal(wn.need,null);assert.equal(wn.cargo,null);
console.log('PASS: complete eight-mission campaign, next-step guidance, inventory recovery, lesson cooldown, rollover rewards, campus selection and NPC state repair.');
