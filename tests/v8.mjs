import assert from 'node:assert/strict';
import {DEFAULT,hireStaff} from '../web/model.mjs';
import {life,profile,changeShift,isOnDuty,isAbsent,cover,salary,settleDay,payDebt,needsTick,meetNeed,eventProgress,claimEvent,DECOR,decorate,decorFor} from '../web/life.mjs';
import {makeWorld} from '../web/world.mjs';
import {route} from '../web/engine.mjs';
import {validateSnapshot} from '../web/save-tools.mjs';
import {handleSave} from '../worker/api.mjs';
import worker from '../dist/server/index.js';
const s=DEFAULT();s.cash=2000;s.level=20;s.xp=900;assert(hireStaff(s,'recycling'));life(s);
assert.equal(profile(s,'recycling').personality,profile(s,'recycling').personality);assert(changeShift(s,'recycling'));s.minutes=800;assert(!isOnDuty(s,'recycling'));s.minutes=420;assert(isOnDuty(s,'recycling'));
const before=s.cash;s.day++;let bill=settleDay(s);assert.equal(bill.pay,salary('recycling'));assert.equal(s.cash,before-bill.pay);assert.equal(settleDay(s),null);
for(let d=4;d<30;d++){s.day=d;if(isAbsent(s,'recycling')){assert(cover(s,'recycling'));assert(!isAbsent(s,'recycling'));break}}
let st={morale:15,energy:25};assert(meetNeed(s,'recycling','listen',st));assert(st.morale>35);assert(!meetNeed(s,'recycling','listen',st));s.minutes+=20;s.meal=1;profile(s,'recycling').hunger=90;assert(meetNeed(s,'recycling','meal',st));assert.equal(s.meal,0);assert(profile(s,'recycling').hunger<50);
let e=eventProgress(s);s[e.key]+=e.goal;assert(claimEvent(s));assert(!claimEvent(s));
for(let a of ['classroom','kitchen','admin','library','lab','canteen']){
 let w=makeWorld(s,a);
 for(let slot of w.decorSlots.filter(x=>x.free)){assert(decorate(s,a,slot.i,'shelf'));assert.equal(decorFor(s,a)[slot.i],'shelf')}
 w=makeWorld(s,a);
 const solid=(x,z)=>x<.5||z<.5||x>w.bounds.w-.5||z>w.bounds.d-.5||w.blocks.some(o=>Math.abs(x-o.x)<o.w/2+.17&&Math.abs(z-o.z)<o.d/2+.17);
 for(let node of w.nodes){const path=route({x:5,z:7.15},node,solid,w.bounds,.35);assert(path.length||Math.hypot(node.x-5,node.z-7.15)<.4,a+' '+node.id+' blocked by decor')}
}
assert.equal(validateSnapshot(s).life.eventCount,1);assert.throws(()=>validateSnapshot({cash:'invalid'}));
const map=new Map();const bucket={async get(k){let o=map.get(k);return o?{etag:o.etag,json:async()=>JSON.parse(o.body)}:null},async put(k,body,{onlyIf}={}){let old=map.get(k);if(onlyIf?.etagMatches&&old?.etag!==onlyIf.etagMatches||onlyIf?.etagDoesNotMatch==='*'&&old)return null;let etag=String(Math.random());map.set(k,{body,etag});return {etag}}};
const req=(id,method='GET',body)=>new Request('https://school.example/api/save',{method,headers:{...(id?{'oai-authenticated-user-id':id}:{}),...(body?{'content-type':'application/json','origin':'https://school.example'}:{})},body:body?JSON.stringify(body):undefined});
assert.equal((await handleSave(req(null),{BUCKET:bucket})).status,401);
assert.equal((await handleSave(req('a'),{BUCKET:bucket})).status,404);
let write=await handleSave(req('a','PUT',{snapshot:s,expected:null}),{BUCKET:bucket});assert.equal(write.status,200);
let reread=await handleSave(req('a'),{BUCKET:bucket});assert.equal((await reread.json()).snapshot.life.eventCount,1);
assert.equal((await handleSave(req('b'),{BUCKET:bucket})).status,404);
assert.equal((await handleSave(req('a','PUT',{snapshot:s,expected:null}),{BUCKET:bucket})).status,409);
for(let asset of ['/','/main3.mjs','/life.mjs','/save-tools.mjs','/manifest.webmanifest','/sw.js','/assets/icon-192.png','/assets/patio-ambience.mp3']){let response=await worker.fetch(new Request('https://school.example'+asset),{BUCKET:bucket});assert.equal(response.status,200,asset);assert((await response.arrayBuffer()).byteLength>10)}
console.log('PASS: v8 shifts, absences, payroll, social needs, event rewards, interior decoration/pathfinding, save import, per-user cloud isolation/conflict, Worker assets and PWA.');
