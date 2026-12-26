import assert from 'node:assert/strict';
import {DEFAULT,saveGame,loadGame} from '../web/model.mjs';
import {LOVE,LOVE_MOMENTS,LOVE_MILESTONES,loveStatus,activateLove,chooseLoveMoment,completeLoveEncounter,loveCaption,bondStatus,sanitizeRelationship} from '../web/romance.mjs';
import {validateSnapshot} from '../web/save-tools.mjs';
import {makeWorld} from '../web/world.mjs';
import {journeyGoal,journeyStep} from '../web/journey.mjs';
const s=DEFAULT(),cash=s.cash,xp=s.xp;
let now=Date.now();
assert.equal(bondStatus(s).meetings,0);
assert.equal(bondStatus(s).next.count,1);
const first=chooseLoveMoment(s,'rain'); assert.equal(first.id,'first');
assert.notEqual(loveCaption(first,5),loveCaption(first,3));assert.notEqual(loveCaption(first,3),loveCaption(first,1));
for(let i=1;i<=12;i++){
 const m=chooseLoveMoment(s,'sun'),result=completeLoveEncounter(s,m,now);
 assert(result);assert.equal(bondStatus(s).meetings,i);assert.equal(result.milestone?.count,LOVE_MILESTONES.find(x=>x.count===i)?.count);
 assert.deepEqual(loveStatus(s,now),{active:60000,cooldown:180000,multiplier:1.5});
 assert.equal(completeLoveEncounter(s,m,now+1),false);assert.equal(bondStatus(s).meetings,i);
 assert.equal(loveStatus(s,now+LOVE.duration).multiplier,1);assert.equal(loveStatus(s,now+LOVE.cooldown).cooldown,0);
 now+=LOVE.cooldown;
 if(i===6)s.day++;
}
assert.equal(bondStatus(s).days,2);assert.equal(bondStatus(s).bond,'Amor eterno');assert.equal(bondStatus(s).next,null);
for(const [minute,weather,id] of [[490,'sun','morning'],[1200,'rain','rain'],[1090,'sun','sunset'],[1200,'sun','stars'],[700,'sun','pause'],[700,'sun','gratitude']]){
 s.minutes=minute;const m=chooseLoveMoment(s,weather);assert.equal(m.id,id);assert(completeLoveEncounter(s,m,now));now+=LOVE.cooldown;
}
const r=bondStatus(s);assert.equal(r.history.length,12);assert.equal(r.seen.length,LOVE_MOMENTS.length);assert.equal(s.cash,cash);assert.equal(s.xp,xp);
assert.equal(completeLoveEncounter(s,{id:'bad'},now),false);assert.equal(bondStatus(s).meetings,18);
const storage={data:{},getItem(k){return this.data[k]||null},setItem(k,v){this.data[k]=v}};
assert(saveGame(s,storage));const loaded=loadGame(storage,Date.now());assert.deepEqual(loaded.relationship,s.relationship);assert.deepEqual(loaded.love,s.love);
assert.deepEqual(validateSnapshot(s).relationship,s.relationship);
const legacy=DEFAULT();assert(activateLove(legacy,Date.now()));const migrated=validateSnapshot(legacy);assert.deepEqual(migrated.love,legacy.love);assert.equal(bondStatus(migrated).meetings,0);
const invalid={...DEFAULT(),relationship:{meetings:2,days:100,lastDay:999,seen:['bad','first','first'],history:[null,{id:'first',day:100,minutes:0},{id:'bad',day:1,minutes:0},{id:'first',day:1,minutes:500}]}};
assert.deepEqual(sanitizeRelationship(invalid),{meetings:2,days:1,lastDay:1,seen:['first'],history:[{id:'first',day:1,minutes:500}]});
const goal=journeyGoal('rafael');assert.equal(journeyStep(goal,'campus',makeWorld(s).nodes).node.id,'rafael');assert.equal(journeyStep(goal,'kitchen',makeWorld(s,'kitchen').nodes).final,false);
console.log('PASS: 10 romantic moments, 4 milestones, dialogue, persisted memories, migration, booster and cooldown, bounded history and guidance.');
