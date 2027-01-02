import assert from 'node:assert/strict';
import {CallbackDiagnostics,GameLoop,sceneLights} from '../web/performance.mjs';
import {placeWorldLabel} from '../web/hud-layout.mjs';
import {interiorLights,useInterior} from '../web/interior-engine.mjs';
import {makeWorld} from '../web/world.mjs';
import {DEFAULT} from '../web/model.mjs';
const report=(interval,cost,renderEvery=1)=>{
 const d=new CallbackDiagnostics();for(let i=0;i<=150;i++)d.record(i*interval,cost,i%renderEvery===0,{simulation:.4,render:1.2,labels:.3});
 return d.report(30)
};
const throttled=report(1000,2);assert.equal(throttled.cause,'cadence');assert.equal(throttled.callbackFps,1);assert.equal(throttled.workP95,2);assert.equal(throttled.gapP95,1000);
const normal=report(1000/60,3,2);assert.equal(normal.cause,'normal');assert(Math.abs(normal.renderFps-30)<.01);assert(Math.abs(normal.callbackFps-60)<.01);
assert.equal(report(40,39).cause,'work');
const interrupted=new CallbackDiagnostics();interrupted.record(0,1,true);interrupted.record(16,1,true);interrupted.interrupt();interrupted.record(10000,1,true);assert.equal(interrupted.samples.length,1);interrupted.reset();assert.equal(interrupted.report(),null);
// Simulate an already-dispatched stale RAF after a mode change.
let next=0,calls=0;const raf=new Map(),timeouts=new Map(),host={performance:{now:()=>0},requestAnimationFrame:f=>(raf.set(++next,f),next),cancelAnimationFrame:id=>raf.delete(id),setTimeout:f=>(timeouts.set(++next,f),next),clearTimeout:id=>timeouts.delete(id)};
const loop=new GameLoop(()=>calls++,host);loop.setMode('play');const stale=[...raf.values()][0];loop.setMode('menu');stale(25);assert.equal(calls,0);assert.equal(timeouts.size,1);loop.setMode('play');assert.equal(raf.size,1);stale(30);assert.equal(calls,0);assert.equal(raf.size,1);
// One transform write replaces two layout-coordinate writes; unchanged frames do not rewrite the style.
const writes=[],style=new Proxy({display:'none'},{set(o,k,v){writes.push(k);o[k]=v;return true}}),label={style};
placeWorldLabel(label,12.3,45.9,true);assert.deepEqual(writes,['display','transform']);assert.equal(style.transform,'translate3d(12px,46px,0) translate(-50%,-50%)');
placeWorldLabel(label,12.2,46.1,true);assert.equal(writes.length,2);
placeWorldLabel(label,13.2,46.1,true);assert.equal(writes.at(-1),'transform');assert.equal(writes.length,3);
placeWorldLabel(label,0,0,false);assert.equal(style.display,'none');
// Camera-driven lighting selection respects the player's switch.
const s=DEFAULT(),w=makeWorld(s,'classroom');assert(interiorLights(w,s).length>0);useInterior(s,'classroom','lights');
assert.deepEqual(sceneLights(interiorLights(w,s),{x:5,z:5},false),[]);assert.deepEqual(sceneLights(interiorLights(w,s),{x:6,z:6},true),[]);
console.log('PASS: 1 Hz cadence vs expensive callbacks, 60/30 pacing, lifecycle race, transform write deduplication and switched-off interior lights.');
