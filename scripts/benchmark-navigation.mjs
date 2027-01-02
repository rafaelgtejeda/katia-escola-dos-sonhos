// Repeat deterministic path requests on actual geometry. Counts collision
// queries, hashes the exact path sequence, and reports CPU time, not FPS.
import {createHash} from 'node:crypto';
import {route} from '../web/engine.mjs';
import {makeWorld} from '../web/world.mjs';
import {DEFAULT} from '../web/model.mjs';
import {spatialCollision} from '../web/performance.mjs';
const jobs=[];
for(const campus of ['municipal','jardim'])for(const area of ['campus','classroom','canteen','city']){
 const s={...DEFAULT(),campus,level:24,built:['library','lab','canteen','court','garden']},w=makeWorld(s,area),solid=spatialCollision(w.blocks,w.bounds);
 const nodes=w.nodes.filter(n=>!solid(n.x,n.z,.28));
 for(let i=0;i<nodes.length;i++)jobs.push({from:nodes[i],to:nodes[(i*7+3)%nodes.length],bounds:w.bounds,solid});
}
function run(){const hash=createHash('sha256');let checks=0,found=0;const start=performance.now();
 for(const j of jobs){const result=route(j.from,j.to,(x,z)=>{checks++;return j.solid(x,z,.30)},j.bounds,.25);if(result.length)found++;hash.update(JSON.stringify(result))}
 return {ms:performance.now()-start,checks,found,hash:hash.digest('hex')};
}
run();const runs=Array.from({length:5},run),median=runs.map(x=>x.ms).sort((a,b)=>a-b)[2];console.log(JSON.stringify({routes:jobs.length,found:runs[0].found,collisionQueries:runs[0].checks,signature:runs[0].hash,medianMs:+median.toFixed(2)}));
