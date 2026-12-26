// Room-to-room itinerary. Destinations are resolved against the live scene, not cached coordinates.
export function journeyGoal(id,station=null,label=id){
 if(typeof id!=='string'||!id)return null;
 return {id,station:station||null,label};
}
export function journeyStep(goal,area,nodes){
 if(!goal)return null;
 const inside=area!=='campus';
 const id=inside?(area===goal.id&&goal.station?goal.station:'exit'):goal.id;
 const node=nodes.find(n=>n.id===id);
 if(!node)return null;
 if(inside&&id==='exit')return {node,final:false};
 if(!inside&&goal.station){if(node.kind!=='enter'||node.area!==goal.id)return null;return {node,final:false}}
 return {node,final:true};
}
