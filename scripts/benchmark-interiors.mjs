// Synthetic CPU render benchmark with actual room geometry and animated NPCs.
// Illustrates the 33.33 ms rendering budget; not a device or browser FPS proof.
import {Mesh,SoftwareRenderer} from '../web/engine.mjs';
import {makeWorld,character} from '../web/world.mjs';
import {DEFAULT,STAFF} from '../web/model.mjs';
import {createNPCs,tickNPC,npcVisible} from '../web/npc.mjs';
import {spatialCollision,PoseCache} from '../web/performance.mjs';
import {drawInteriorActivity,interiorLights,useInterior} from '../web/interior-engine.mjs';
globalThis.devicePixelRatio=2.75;
globalThis.innerWidth=390;
const canvas=()=>({clientWidth:390,clientHeight:844,width:0,height:0,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})});
const percentile=(a,p)=>+a[Math.min(a.length-1,Math.ceil(a.length*p)-1)].toFixed(2);
for(const [area,minute] of [['classroom',485],['canteen',735],['city-boutique',660],['city-home',1230]]){
 const s={...DEFAULT(),level:24,xp:1035,staff:STAFF.map(n=>n.id),built:['library','canteen','lab'],minutes:minute},w=makeWorld(s,area),solid=spatialCollision(w.blocks,w.bounds);
 const player={x:w.bounds.w/2,z:w.bounds.d-1.2},people=createNPCs(s,w,p=>p,[player]),renderer=new SoftwareRenderer(canvas());
 const m=new Mesh(.52),poses=new PoseCache(),samples=[],simulation=[];
 renderer.target=[w.bounds.w/2,.6,w.bounds.d/2];renderer.half=8.5;renderer.qualityMode='eco';renderer.resolutionScale=.86;renderer.setStatic(w.mesh);renderer.lights=interiorLights(w,s);useInterior(s,area,'device');renderer.resize();
 for(let i=0;i<90;i++){
  const start=performance.now();if(i%2===0)for(const n of people)tickNPC(n,s,w,.05,solid,()=>{},[...people,player]);let ai=performance.now()-start;
  m.clear();drawInteriorActivity(m,w,s,i/30);
  for(const n of people.filter(n=>npcVisible(s,n))){const angle=Math.round(n.angle*16/Math.PI)*Math.PI/16,phase=Math.floor((n.walking?(n.gait||0)*1.55:i/60+n.t)*8)/8,key=[angle,phase,n.walking,n.phase].join(':');const pose=poses.get(n.id,key,()=>{const mesh=new Mesh(.52);character(mesh,0,0,angle,phase,n.walking,{scale:n.student?.73:.93,working:n.phase==='work',color:n.color,hair:n.hair,mood:100});return mesh});m.appendTranslated(pose,n.x,n.z)}
  // Shared room camera is stationary as in the game. Include occasional panning.
  if(i%15===0)renderer.target=[renderer.target[0]+.06,.6,renderer.target[2]];renderer.basis();
  renderer.render(m,minute>=1140?.9:0,null,true);const elapsed=performance.now()-start;if(i>=10){samples.push(elapsed);simulation.push(ai)}
 }
 samples.sort((a,b)=>a-b);simulation.sort((a,b)=>a-b);console.log(JSON.stringify({area,npcs:people.length,resolution:renderer.canvas.width+'x'+renderer.canvas.height,medianMs:percentile(samples,.5),p95Ms:percentile(samples,.95),aiP95Ms:percentile(simulation,.95),syntheticMedianFps:+(1000/percentile(samples,.5)).toFixed(1),overBudget:samples.filter(x=>x>1000/30).length,samples:samples.length}));
}
