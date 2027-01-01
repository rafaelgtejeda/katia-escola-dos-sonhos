import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DEFAULT,UPGRADES,loadGame,saveGame,gardenIncome,resumeLocation} from '../web/model.mjs';
import {makeWorld} from '../web/world.mjs';
import {spatialCollision} from '../web/performance.mjs';
import {planWalk,distance,segmentFree} from '../web/navigation.mjs';
const key='katia-school-v3',backup='katia-school-backup';
const storage={d:{},getItem(k){return this.d[k]},setItem(k,v){this.d[k]=v}};
const now=Date.now(),good={...DEFAULT(),cash:321,lastSaved:now};
storage.d[key]=JSON.stringify({...good,cash:'invalid'});storage.d[backup]=JSON.stringify(good);
assert.equal(loadGame(storage,now).cash,321);
assert(saveGame({...good,cash:350},storage));assert.equal(JSON.parse(storage.d[backup]).cash,321);
storage.d[key]=JSON.stringify({cash:5,version:5});assert.equal(loadGame(storage,now).cash,321);
const base={...DEFAULT(),lastSaved:now-120000,unlockedCampuses:['municipal','jardim'],campusData:{municipal:{built:['garden']},jardim:{built:[]}},campus:'jardim',built:[]};
storage.d[key]=JSON.stringify(base);assert.equal(loadGame(storage,now).offline,30);
storage.d[key]=JSON.stringify({...base,campus:'municipal',built:['garden']});assert.equal(loadGame(storage,now).offline,30);
let garden={...base};assert.equal(gardenIncome(garden,10000),0);assert.equal(gardenIncome(garden,10000),5);assert.equal(gardenIncome(garden,120000),30);
garden.location={campus:'jardim',area:'classroom',x:5,z:6};assert.deepEqual(resumeLocation(garden),{area:'classroom',x:5,z:6});
garden.location.area='library';assert.equal(resumeLocation(garden).area,'campus');
garden.location.x=Infinity;assert.equal(resumeLocation(garden).area,'campus');
console.log('PASS: semantic backup recovery, preservation of good backup, network garden income, fractional income, safe position restoration.');
let checked=0;
for(const campus of ['municipal','jardim'])for(let mask=0;mask<32;mask++){
 const state={...DEFAULT(),campus,built:UPGRADES.filter((u,i)=>mask&(1<<i)).map(u=>u.id),level:25};
 const w=makeWorld(state);assert.equal(w.nodes.filter(n=>n.id==='city-gate').length,1);const solid=spatialCollision(w.blocks,w.bounds),start=campus==='jardim'?{x:12.2,z:14.3}:{x:9.6,z:12.3};
 for(const n of w.nodes){assert(!solid(n.x,n.z,.46));for(const [from,to] of [[start,n],[n,start]]){const path=planWalk(from,to,solid,w.bounds);let prior=from;for(const q of path){assert(segmentFree(prior,q,solid));prior=q}assert(distance(prior,to)<.08)}checked++}
}
assert.equal(checked,928+64+32);console.log('PASS: 64 exterior construction combinations, '+checked+' points, round trip.');
const main=readFileSync('web/main3.mjs','utf8'),html=readFileSync('web/index.html','utf8'),sw=readFileSync('web/sw.js','utf8');
assert(main.includes("$('light-mode').onclick=nextQuality"));assert(!main.match(/function nextQuality\(\)\{[^\n]*location\.(replace|reload)/));
assert(html.includes('aria-label="Qualidade gráfica"'));assert(main.includes("mode==='eco'"));assert(sw.includes('/assets/audio/tema-escola.mp3'));assert(sw.includes('/legacy.html'));assert(sw.includes('ACTIVATE_UPDATE'));assert(!sw.includes('then(()=>self.skipWaiting())'));
console.log('PASS: quality state, no navigation on quality change, accessible control, complete offline audio and safe service worker update.');
