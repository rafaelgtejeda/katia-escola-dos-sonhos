// Original illustrated NPC atlases, shared by both software and WebGL rendering.
import {activityOf,pupilIndex} from './npc-activities.mjs';
import {facingEight} from './animation.mjs';
export const NPC_ATLASES=Object.freeze(Object.fromEntries(['pupils-a','pupils-b','adults-a','adults-b','actions-a','actions-b'].map(key=>[key,'npc-'+key+'-v17.webp'])));
const ADULTS=Object.freeze({
 recycling:['adults-a',0],cleaning:['adults-a',1],kitchen:['adults-a',2],intern:['adults-a',3],
 teaching:['adults-b',0],secretary:['adults-b',1],inspector:['adults-b',2],coordinator:['adults-b',3],deputy:['adults-b',3],
 'city-attendant':['adults-b',0],'city-customer':['adults-a',0],'city-trainer':['adults-b',2],'city-athlete':['adults-a',1],
 'city-walker':['adults-b',1],'city-visitor':['adults-a',3],'city-reader':['adults-b',3]
});
export function npcArt(n){
 if(n.student){const i=pupilIndex(n.id)-1;return {key:i<4?'pupils-a':'pupils-b',action:i<4?'actions-a':'actions-b',row:i%4,height:1.62+(i%3)*.045}}
 const [key,row]=ADULTS[n.id]||['adults-b',0];return {key,row,height:2.04+(row%3)*.065};
}
const ACTION_COLUMN={ball:0,rope:1,hop:1,stretch:1,read:2,write:2,computer:2,paint:2,music:2,chat:3,shop:3,sand:3,meal:3};
export function npcArtKeys(n){const a=npcArt(n);return a.action?[a.key,a.action]:[a.key]}
const TAU=Math.PI*2;
export function npcFrame(n,yaw,time,available=()=>true,reducedMotion=false,motion=n){
 const art=npcArt(n),dir=n.artFacing=facingEight(motion.angle,yaw,n.artFacing??0),side=dir>=5,back=dir>=3&&dir<=5;
 const phase=((motion.gait||0)*2.1)%1,step=n.walking&&!reducedMotion&&phase>=.42;
 const activity=activityOf(n),action=art.action&&Object.hasOwn(ACTION_COLUMN,activity)&&!back&&available(art.action);
 // Keep directional and action poses stable between frame updates. For rear
 // views use the true rear sprite, not a front-facing character seen from behind.
 const col=action?ACTION_COLUMN[activity]:(back?2:0)+(step?1:0);
 const rhythm=time*TAU*(activity==='rope'?1.48:activity==='ball'?1.75:1.1)+(n.offset||0);
 const jumping=activity==='rope'||activity==='hop';
 const lift=reducedMotion?0:n.walking?Math.abs(Math.sin(phase*Math.PI))*0.025:jumping?Math.max(0,Math.sin(rhythm))*.17:0;
 return {key:action?art.action:art.key,col,row:art.row,flipX:side,height:art.height*(action&&(activity==='ball'||activity==='rope'||activity==='hop'||activity==='stretch')?.93:1),baseLift:lift,activity,action:!!action};
}
// Physical toy/learning props use a single cheap dynamic mesh. No HUD badges,
// physics bodies or reward events are created by cosmetic animation.
export function drawNPCActivity(mesh,n,pos,elevation,time,reducedMotion=false,motion=n){
 const a=activityOf(n);if(!a)return;
 const s=Math.sin(motion.angle),c=Math.cos(motion.angle),front=(d,side=0)=>({x:pos.x+s*d+c*side,z:pos.z+c*d-s*side});
 const phase=time*TAU*1.75+(n.offset||0),base=.07+elevation;
 if(a==='ball'){
  const q=front(.44,.23),height=reducedMotion?.30:.13+Math.abs(Math.sin(phase))*.61;
  mesh.ellipse(q.x,base+.008,q.z,.14,.14,'#72906f',10);
  mesh.sphere(q.x,base+height,q.z,.15,.15,.15,'#d98944',10,6);
  mesh.ellipse(q.x,base+height+.143,q.z,.065,.065,'#935f40',8);
 }else if(a==='rope'){
  const pulse=reducedMotion?0:Math.sin(time*TAU*1.48+(n.offset||0));
  const points=[];for(let i=0;i<=10;i++){const u=i/10,angle=Math.PI*u,q=front(.16+Math.sin(angle)*pulse*.42,(u-.5)*.92);points.push([q.x,base+.72-Math.sin(angle)*(.59-.08*pulse),q.z])}
  for(let i=1;i<points.length;i++)mesh.limb(points[i-1],points[i],.018,'#cf9b55',4);
 }else if(a==='sand'){
  const q=front(.38,.25);mesh.cylinder(q.x,base+.12,q.z,.12,.09,.23,'#dd8e61',9);mesh.cylinder(q.x,base+.25,q.z,.10,.10,.025,'#e6bd83',9);
  const r=front(.30,-.2);mesh.limb([r.x,base+.03,r.z],[r.x+.05,base+.32,r.z+.05],.025,'#729dad',5);
 }else if(a==='meal'){
  const q=front(.42);mesh.cylinder(q.x,base+.79,q.z,.19,.19,.045,'#f4e6ce',10);mesh.sphere(q.x,base+.84,q.z,.11,.055,.10,'#d2a35f',8,4);
 }else if(a==='paint'||a==='write'||a==='computer'||a==='music'){
  // Small task-specific item complements the held workbook pose.
  const q=front(.44,.18),h=base+.82;
  if(a==='paint'){mesh.box(q.x,h,q.z,.16,.045,.23,'#e9d9bb',motion.angle);for(let i=0;i<3;i++)mesh.sphere(q.x+.05*(i-1),h+.035,q.z,.025,.022,.025,['#c96063','#e3b44d','#4d93a6'][i],6,4)}
  else if(a==='computer'){mesh.box(q.x,h,q.z,.22,.035,.16,'#536f78',motion.angle);mesh.box(q.x,h+.115,q.z-.07,.22,.19,.025,'#83bdc5',motion.angle)}
  else if(a==='music'){mesh.box(q.x,h,q.z,.24,.06,.15,'#54646d',motion.angle);for(let i=0;i<4;i++)mesh.box(q.x-.075+i*.05,h+.035,q.z,.035,.025,.1,'#f5ead7',motion.angle)}
  else mesh.limb([q.x-.06,h,q.z],[q.x+.09,h+.09,q.z+.03],.017,'#d6a04b',5);
 }else if(a==='clean'){
  const sweep=reducedMotion?0:Math.sin(phase*.55)*.14,q=front(.35,.24+sweep),handle=front(.22,.14);mesh.limb([q.x,base+.05,q.z],[handle.x,base+1.18,handle.z],.025,'#b89465',5);mesh.box(q.x,base+.075,q.z,.25,.10,.16,'#d8aa60',motion.angle)
 }else if(a==='cook'){
  const q=front(.4,.18);mesh.cylinder(q.x,base+.8,q.z,.15,.13,.17,'#adbab9',10);const stir=reducedMotion?0:phase*.6,tip=front(.4+.14*Math.cos(stir),.18+.14*Math.sin(stir));mesh.limb([q.x,base+.81,q.z],[tip.x,base+.93,tip.z],.018,'#647e7b',5)
 }
}
