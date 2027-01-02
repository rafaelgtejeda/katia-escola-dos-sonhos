import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DEFAULT} from '../web/model.mjs';
import {route} from '../web/engine.mjs';
import {makeWorld} from '../web/world.mjs';
import {spatialCollision,CallbackDiagnostics} from '../web/performance.mjs';
import {patchHUD} from '../web/hud-layout.mjs';

// Frozen Beta 4 route signature, actual campus/room/city geometry.
const hash=createHash('sha256');let checks=0,paths=0;
for(const campus of ['municipal','jardim'])for(const area of ['campus','classroom','canteen','city']){
 const s={...DEFAULT(),campus,level:24,built:['library','lab','canteen','court','garden']},w=makeWorld(s,area),solid=spatialCollision(w.blocks,w.bounds);
 const nodes=w.nodes.filter(n=>!solid(n.x,n.z,.28));
 for(let i=0;i<nodes.length;i++){const result=route(nodes[i],nodes[(i*7+3)%nodes.length],(x,z)=>{checks++;return solid(x,z,.30)},w.bounds,.25);assert(result.length);paths++;hash.update(JSON.stringify(result))}
}
assert.equal(paths,59);assert.equal(hash.digest('hex'),'cbd0611808651cb336efc2f3a3fb10a387b6a8e254bcb0600fbd16b907720f21');
assert(checks<60000,'collision checks are bounded; previous version used 288934');
// Never retain occupancy across separate searches: a changed obstacle must reroute.
let closed=false;const blocked=(x,z)=>closed&&x>=2.5&&x<=3.5&&z<5;
const before=route({x:1,z:1},{x:5,z:1},blocked,{w:7,d:7},.25);closed=true;
const after=route({x:1,z:1},{x:5,z:1},blocked,{w:7,d:7},.25);
assert.notDeepEqual(before,after);assert(after.every(p=>!blocked(p.x,p.z)));

// DOM patching: stable content and properties cause zero writes.
let count=0;const observe=obj=>new Proxy(obj,{set(t,k,v){count++;t[k]=v;return true}});
const elements={cash:observe({textContent:'0'}),bar:{style:observe({width:'0%'})},action:observe({disabled:false})},get=id=>elements[id];
assert.equal(patchHUD(get,{cash:10},{bar:{width:'50%'},action:{disabled:true}}),3);
assert.equal(patchHUD(get,{cash:10},{bar:{width:'50%'},action:{disabled:true}}),0);
assert.equal(count,3);assert.equal(patchHUD(get,{cash:11},{bar:{width:'50%'},action:{disabled:false}}),2);
// Work, render and phase measurements must all belong to the same callback.
const stats=new CallbackDiagnostics();
stats.record(0,55,true,{hud:40,save:5,render:6});stats.record(100,1,false,{simulation:1});
assert.equal(stats.samples[0].work,55);assert.equal(stats.samples[0].hud,40);assert.equal(stats.samples[0].save,5);assert.equal(stats.samples[0].rendered,true);
for(let i=2;i<90;i++)stats.record(i*100,50,true,{hud:41,save:i===10?9:0,render:2});
const result=stats.report(30);assert.equal(result.heaviestPhase.label,'interface');assert.equal(result.phaseP95.hud,41);assert.equal(result.saveMaxMs,9);
console.log('PASS: 59 exact Beta 4 routes, '+checks+' collision queries, fresh occupancy, zero redundant HUD writes and aligned phase diagnostics');
