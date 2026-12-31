import {CITY_ROOMS,isCityScene} from './city.mjs';
// Room-to-room itinerary. Destinations are resolved against the live scene, not cached coordinates.
export function journeyGoal(id,station=null,label=id){
 if(typeof id!=='string'||!id)return null;
 return {id,station:station||null,label};
}
export function journeyStep(goal,area,nodes){
 if(!goal)return null;

 // Preserve the school itinerary contract, extending it to door/bus transitions.
 const destinationInCity=['city-gate','boutique','gym','home','city-square','city-return','city-exit'].includes(goal.id);
 if(isCityScene(area)||destinationInCity){
  const room=Object.hasOwn(CITY_ROOMS,area)?CITY_ROOMS[area]:null;
  let id,final=false;
  if(room){if(goal.id===room.node&&goal.station){id=goal.station;final=true}else{id='city-exit';final=goal.id==='city-exit'}}
  else if(area==='city'){
   if(destinationInCity&&goal.id!=='city-gate'){id=goal.id;final=!goal.station}
   else if(destinationInCity)return null;
   else{id='city-return';final=false}
  }else if(destinationInCity){id=area==='campus'?'city-gate':'exit';final=area==='campus'&&goal.id==='city-gate'}
  else return null;
  const node=nodes.find(n=>n.id===id);return node?{node,final}:null
 }
 const inside=area!=='campus';
 const id=inside?(area===goal.id&&goal.station?goal.station:'exit'):goal.id;
 const node=nodes.find(n=>n.id===id);
 if(!node)return null;
 if(inside&&id==='exit')return {node,final:false};
 if(!inside&&goal.station){if(node.kind!=='enter'||node.area!==goal.id)return null;return {node,final:false}}
 return {node,final:true};
}
