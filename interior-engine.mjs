// Interior Engine: one room contract for furnishings, interaction, navigation
// and save migration. Runtime reservations live on actors, never in save data.
import {spatialCollision} from './performance.mjs';
import {route} from './engine.mjs';
import {distance,segmentFree,planWalk} from './navigation.mjs';
export const NPC_SPACING=.74, NPC_BODY=.46;
const point=(x,z)=>({x,z});
const pair=(x,z)=>[x,z];
const grid=(xs,zs)=>xs.flatMap(x=>zs.map(z=>pair(x,z)));
const ROOMS=Object.freeze({
 classroom:{accent:'#c9a15f',device:'Painel da aula',icon:'📝',work:grid([1.7,3.84,5.92,8.13],[2.8,4.2,5.65]),anchor:[6.3,.44],height:1.59},
 kitchen:{accent:'#77a89e',device:'Exaustor da cozinha',icon:'🍳',work:grid([4.3,5.5,6.8,8.1],[2.4,3.5]),anchor:[6,1.07],height:1.85},
 library:{accent:'#aa8768',device:'Luminária de leitura',icon:'📖',work:grid([2,3,4,6,7,8],[3.05,6.05]),anchor:[3,4.1],height:1.04},
 lab:{accent:'#829fbc',device:'Monitor de demonstração',icon:'💻',work:grid([1.6,2.8,4.2,5.5,6.8,8],[3.8,4.9]),anchor:[4.3,2.3],height:1.14},
 canteen:{accent:'#d9b478',device:'Painel do cardápio',icon:'🍽️',work:grid([1.05,4.5,5.5,8.85],[2.7,4.2,5.7]),anchor:[5,.26],height:1.62},
 admin:{accent:'#91a9b4',device:'Luminária da secretaria',icon:'📋',work:grid([2,4,6,8],[1.95,4.15]),anchor:[3.3,3.1],height:1.02},
 arts:{accent:'#c4a0a5',device:'Luz da galeria',icon:'🎨',work:grid([2.4,5,7.6],[3.35,5.65]),anchor:[5,.25],height:2.13},
 music:{accent:'#9bb499',device:'Metrônomo',icon:'🎵',work:grid([1.2,4,6,8.8],[3.1,5.6]),anchor:[5.8,1.06],height:1.66},
 'city-boutique':{accent:'#bd8a9d',device:'Iluminação do expositor',icon:'👗',work:[],anchor:[5.4,1.45],height:1.19},
 'city-gym':{accent:'#6b9297',device:'Cronômetro da academia',icon:'⏱️',work:[],anchor:[8.1,.27],height:1.78},
 'city-home':{accent:'#aa957f',device:'Televisão da sala',icon:'📺',work:[],anchor:[2.6,4.58],height:1.34}
});
const roomKey=(state,area)=>area.startsWith('city-')?area:(state.campus==='jardim'?'jardim':'municipal')+':'+area;
export function sanitizeInteriors(state){
 const old=state.interiors,rooms={};
 for(const [key,value] of Object.entries(old?.rooms||{})){
  const valid=Object.hasOwn(ROOMS,key)&&key.startsWith('city-')||/^(municipal|jardim):/.test(key)&&Object.hasOwn(ROOMS,key.split(':')[1])&&!key.includes(':city-');
  if(valid&&value&&typeof value==='object')rooms[key]={lights:value.lights!==false,device:value.device===true};
 }
 state.interiors={schema:1,rooms};return state.interiors;
}
export function interiorState(state,area){
 if(!Object.hasOwn(ROOMS,area))return null;
 if(state.interiors?.schema!==1||!state.interiors.rooms||Array.isArray(state.interiors.rooms))sanitizeInteriors(state);
 const key=roomKey(state,area),rooms=state.interiors.rooms;
 if(!rooms[key]||typeof rooms[key]!=='object'||Array.isArray(rooms[key]))rooms[key]={lights:true,device:false};return rooms[key];
}
export function useInterior(state,area,control){
 const room=interiorState(state,area);
 if(!room||!['lights','device'].includes(control))return null;
 room[control]=!room[control];return room[control];
}
export function interiorLights(world,state){return world.interior&&!interiorState(state,world.area).lights?[]:world.lights||[]}
export function interiorNight(world,state,night){return world.interior&&!interiorState(state,world.area).lights?Math.max(.25,night):night}

// Apply after the existing furniture and decor have been assembled. No new
// obstacles are added: fixtures are attached to walls or existing furniture.
export function prepareInterior(world,state){
 const spec=ROOMS[world.area];if(!spec)return world;
 const {mesh:m,bounds:{w,d}}=world,solid=spatialCollision(world.blocks,world.bounds);
 const exit=world.nodes.find(n=>n.kind==='exit'||n.kind==='cityExit');
 const from=exit?point(exit.x,exit.z):point(w/2,d-1.5);
 const available=(x,z)=>!solid(x,z,.46)&&world.nodes.every(n=>distance(n,point(x,z))>1)&&
  (segmentFree(from,point(x,z),solid)||planWalk(from,point(x,z),solid,world.bounds).length>0);
 // Secondary interactions remain away from existing markers and clear of aisles.
 const candidates=(x,z)=>[point(x,z),...Array.from({length:6},(_,i)=>.7+i*.35).flatMap(r=>Array.from({length:16},(_,i)=>point(x+Math.cos(i*Math.PI/8)*r,z+Math.sin(i*Math.PI/8)*r)))];
 function addControl(id,anchor,preferred,label,icon,control,height){
  const q=candidates(...preferred).find(q=>available(q.x,q.z));if(!q)return;
  world.nodes.push({...q,id,label,icon,kind:'interiorControl',control,labelX:anchor[0],labelZ:anchor[1],height});return q;
 }
 // Baseboard, wall cap and an understated entrance runner in the existing cutaway style.
 m.box(w/2,.11,.24,w-.3,.13,.09,spec.accent);
 m.box(w/2,2.39,.12,w-.3,.095,.18,spec.accent);
 m.plane(w/2,.051,d-.46,2.02,.25,spec.accent);
 let switchAt=null;
 for(const [ax,az] of [[.22,d-1.12],[.22,2.2],[w-.22,d-1.12],[w-.22,2.2]]){
  const preferred=[ax<w/2?1.2:w-1.2,az];
  if(addControl('interior-lights',[ax,az],preferred,'Interruptor','💡','lights',.85)){switchAt=[ax,az];break}
 }
 if(!switchAt){
  // The dining hall can have both side corridors occupied by decor.
  // Mount the switch on the cutaway entry post, outside the walkable floor.
  const anchor=[w/2-1.2,d-.08];
  addControl('interior-lights',anchor,[w/2-1.0,d-1.8],'Interruptor','💡','lights',.85);
  switchAt=anchor;
 }
 const frontSwitch=switchAt[1]>d-.2,switchSide=switchAt[0]<w/2?1:-1;
 m.box(switchAt[0],.68,switchAt[1],.13,.27,.22,'#f3ebd8');
 if(frontSwitch){m.box(switchAt[0],.33,switchAt[1],.18,.66,.16,'#9baba1');m.box(switchAt[0],.68,switchAt[1]-.12,.09,.12,.025,'#8f9d8d')}
 else m.box(switchAt[0]+switchSide*.074,.68,switchAt[1],.035,.12,.09,'#8f9d8d');
 addControl('interior-device',spec.anchor,[spec.anchor[0]+.8,spec.anchor[1]+1.0],spec.device,spec.icon,'device',spec.height+.35);
 // Each object has a room-specific model rather than a shared placeholder.
 const [x,z]=spec.anchor,y=spec.height;
 let screen={x,y,z:z+.08,w:.38,h:.15};
 if(world.area==='city-home'){
  m.box(x,y-.44,z,1.69,.17,.54,'#bd9676');
  m.box(x,y-.15,z,.37,.25,.18,'#647274');
  m.box(x,y,z,1.45,.84,.13,'#36464e');
  // The couch faces the screen; the back casing is finished on the other side.
  m.box(x,y,z+.076,1.31,.70,.024,'#24343d');screen={x,y,z:z+.093,w:1.26,h:.65};
 }else if(world.area==='kitchen'){
  m.box(x,y,z,.98,.29,.86,'#a6b9b6');m.box(x,y+.39,z,.31,.52,.40,'#8ea6a7');
  m.box(x,y-.08,z+.439,.74,.12,.025,'#577075');screen={x,y:y-.08,z:z+.456,w:.60,h:.075};
 }else if(['library','admin','city-boutique'].includes(world.area)){
  m.cylinder(x,y-.10,z,.15,.18,.045,'#bd9b6b',10);
  m.cylinder(x,y+.08,z,.024,.024,.35,'#a38860',8);
  m.cylinder(x,y+.30,z,.13,.25,.23,'#d8b66f',12);
  screen={x,y:y+.205,z:z+.14,w:.22,h:.05};
 }else if(world.area==='lab'){
  screen={x,y,z:z+.103,w:.52,h:.29};
 }else if(world.area==='music'){
  m.box(x,y-.12,z,.25,.06,.25,'#a07d58');m.box(x,y,z,.20,.28,.18,'#856345');
  m.box(x,y,z+.1,.12,.22,.026,'#dfd1af');screen={x,y,z:z+.12,w:.10,h:.17};
 }else if(world.area==='arts'){
  m.box(x,y,z,.85,.16,.30,'#ad8d6e');m.box(x,y-.066,z+.08,.66,.06,.12,'#f3dca6');screen={x,y:y-.075,z:z+.158,w:.54,h:.045};
 }else{
  const width=world.area==='classroom'?.67:1.05;
  m.box(x,y,z,width,.46,.09,'#a88e70');m.box(x,y,z+.06,width-.1,.35,.025,'#344c50');screen={x,y,z:z+.08,w:width-.15,h:.29};
 }
 world.interior={spec,switchAt,switchSide,frontSwitch,screen,work:spec.work.map(([x,z])=>point(x,z)).filter(q=>!solid(q.x,q.z,.25))};
 interiorState(state,world.area);return world;
}
export function drawInteriorActivity(mesh,world,state,time){
 if(!world.interior)return;
 const {spec,switchAt,switchSide,frontSwitch,screen}=world.interior,room=interiorState(state,world.area);
 const lampColor=room.lights?'#fbe4a2':'#657b82';if(frontSwitch)mesh.box(switchAt[0],.68,switchAt[1]-.138,.045,.07,.012,lampColor);else mesh.box(switchAt[0]+switchSide*.096,.68,switchAt[1],.012,.07,.045,lampColor);
 if(room.device){
  const {x,y,z,w,h}=screen,pulse=.48+.46*Math.sin(time*2.1),fill=w*(.5+.4*pulse);
  mesh.box(x,y,z,w,h,.012,['library','admin','arts','city-boutique'].includes(world.area)?'#fff0ad':'#77b7a9');
  if(world.area==='music')mesh.box(x+Math.sin(time*6)*.032,y,z+.012,.014,h*.88,.012,'#4e5f5c');
  else if(h>.10)mesh.box(x-w/2+fill/2,y-h*.28,z+.013,fill,h*.15,.012,'#f4e5b6');
 }

}

// Deterministic separated spawn points. Avoid player entrance and existing actors.
export function freeSpawn(world,preferred,occupied,solid){
 const spacing=NPC_SPACING;
 const valid=q=>!solid(q.x,q.z,.28)&&occupied.every(a=>distance(q,a)>=spacing);
 if(valid(preferred))return point(preferred.x,preferred.z);
 for(let r=.45;r<=Math.max(world.bounds.w,world.bounds.d);r+=.45){
  for(let i=0;i<24;i++){const a=i*Math.PI/12,q=point(preferred.x+Math.cos(a)*r,preferred.z+Math.sin(a)*r);if(valid(q))return q}
 }
 return null;
}
export function releaseDestination(actor){actor.destination=null;actor.stuck=0}
function candidates(world,goal){
 if(goal.npcStations)return goal.npcStations;
 // Room-specific workstation positions keep pupils and staff distributed around
 // desks, benches and worktops. Exit tasks use only nearby positions, not desks.
 const dedicated=world.interior&&!['exit','city-exit'].includes(goal.id)?world.interior.work:[];
 const result=[...dedicated];
 for(const r of [1.0,1.75,2.5,3.25])for(let i=0;i<Math.floor(r*8);i++){
  const a=i*2*Math.PI/Math.floor(r*8);result.push(point(goal.x+Math.cos(a)*r,goal.z+Math.sin(a)*r))
 }
 if(!goal.id)result.unshift(point(goal.x,goal.z));
 return result;
}
const freePath=(a,b,solid)=>segmentFree(a,b,solid,.17);
export function reserveDestination(actor,goal,world,solid,neighbors){
 releaseDestination(actor);
 const others=neighbors.filter(o=>o!==actor&&o.id!==actor.id);
 const valid=q=>!solid(q.x,q.z,.25)&&(goal.npcStations||!goal.id||distance(q,goal)>.79)&&
  others.every(o=>distance(q,o)>=NPC_SPACING&&(!o.destination||distance(q,o.destination)>=NPC_SPACING))&&
  world.nodes.every(n=>distance(n,q)>((n.kind==='exit'||n.kind==='cityExit')?.89:.57));
 // Calculate each distance score once; preserve stable candidate ordering.
 const choices=candidates(world,goal).filter(valid).map(target=>({target,score:distance(target,goal)*.66+distance(target,actor)*.34})).sort((a,b)=>a.score-b.score);
 for(const {target} of choices.slice(0,18)){
  let path=freePath(actor,target,solid)?[target]:route(actor,target,(x,z)=>solid(x,z,.19),world.bounds,.30);
  if(!path.length||distance(path.at(-1),target)>.06)continue;
  // Prevent the final grid segment or a snapped starting cell from clipping a desk.
  if(!path.every((p,i)=>freePath(i?path[i-1]:actor,p,solid)))continue;
  actor.destination=target;return path;
 }
 return null;
}

// Avoid body intersections without pushing through furniture. If movement fails,
// the caller abandons the reservation after a bounded stall and tries again.
export function crowdStep(actor,q,amount,solid,neighbors){
 const d=distance(actor,q);if(d<1e-6)return point(actor.x,actor.z);
 const dx=(q.x-actor.x)/d,dz=(q.z-actor.z)/d;
 const peers=neighbors.filter(o=>o!==actor&&o.id!==actor.id);
 const safe=p=>!solid(p.x,p.z,.17)&&peers.every(o=>{
  const old=distance(actor,o),next=distance(p,o);
  return next>=NPC_BODY||old<NPC_BODY&&next>old+.0001;
 });
 for(const [forward,side] of [[1,0],[.65,.76],[.65,-.76],[0,1],[0,-1]]){
  const p=point(actor.x+(dx*forward-dz*side)*amount,actor.z+(dz*forward+dx*side)*amount);
  if(safe(p))return p;
 }
 return point(actor.x,actor.z);
}
