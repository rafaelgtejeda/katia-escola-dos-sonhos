// Shared navigation contract: a node's x/z is the walkable interaction point,
// never the centre of an obstacle. Labels retain the visual object anchor.
import {spatialCollision} from './performance.mjs';
import {route} from './engine.mjs';
export const INTERACTION_RADIUS=.85;
export const MARKER_RADIUS=.29;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const canInteract=(p,n)=>distance(p,n)<=INTERACTION_RADIUS;
export function segmentFree(a,b,solid,r=.28){
 const steps=Math.max(1,Math.ceil(distance(a,b)/.09));
 for(let i=0;i<=steps;i++){const t=i/steps;if(solid(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,r))return false}
 return true;
}
export function finalizeWorld(world){
 const solid=spatialCollision(world.blocks,world.bounds);
 for(const node of world.nodes){
  const source={x:node.x,z:node.z};
  node.labelX??=source.x;node.labelZ??=source.z;
  // Prefer the authored standing position; if occupied, search its immediate vicinity.
  if(solid(node.x,node.z,.46)){
   let chosen=null;
   for(let radius=.15;radius<=2.85&&!chosen;radius+=.15){
    for(let i=0;i<32;i++){
     const a=Math.PI/2+i*Math.PI/16,x=source.x+Math.cos(a)*radius,z=source.z+Math.sin(a)*radius;
     if(!solid(x,z,.46)&&!world.nodes.some(n=>n!==node&&distance(n,{x,z})<.65)){chosen={x,z};break}
    }
   }
   if(chosen)Object.assign(node,chosen);
  }
 }
 return world;
}
// Accurate height over floor, tiles and outdoor constructed platforms.
export function markerHeight(world,pos,r=MARKER_RADIUS){
 let y=world.area==='campus'?.05:.046;
 for(const tile of world.mesh.mapSurfaces||[]){
  if(Math.abs(pos.x-tile.x)<=tile.w/2+r&&Math.abs(pos.z-tile.z)<=tile.d/2+r)y=Math.max(y,tile.y);
 }
 return y+.024;
}
export function planWalk(start,end,solid,bounds){
 if(segmentFree(start,end,solid))return distance(start,end)<.07?[]:[end];
 // A denser lattice and clearance avoid cutting corners around desks and gates.
 const blocked=(x,z)=>solid(x,z,.30);
 const raw=route(start,end,blocked,bounds,.25);
 if(!raw.length||distance(raw.at(-1),end)>.08)return [];
 let result=[],from=start,index=0;
 while(index<raw.length){
  let j=raw.length-1;
  while(j>=index&&!segmentFree(from,raw[j],solid))j--;
  if(j<index)return [];
  result.push(raw[j]);from=raw[j];index=j+1;
 }
 return result;
}


// The rendered foot follows the top surface, without changing navigation or collisions.
export function groundOffset(world,pos){
 let y=.05;
 for(const tile of world.mesh.mapSurfaces||[]){
  if(Math.abs(pos.x-tile.x)<=tile.w/2&&Math.abs(pos.z-tile.z)<=tile.d/2)y=Math.max(y,tile.y);
 }
 return y-.05;
}
