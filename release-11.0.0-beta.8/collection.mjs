// Collection is an activity, not a side effect of passing through a resource node.
export const COLLECTION_SETTLE_SECONDS=.16;
// The walk sprite has a higher velocity threshold: still block collection during
// slow joystick movement and the tail of deceleration.
export const COLLECTION_STOP_SPEED=.025;
export function collectionMovement({pathLength=0,keys={},joy={x:0,z:0},velocity={x:0,z:0},pointerActive=false}={}){
 return pathLength>0||pointerActive||!!(keys.ArrowRight||keys.ArrowLeft||keys.ArrowUp||keys.ArrowDown||keys.w||keys.a||keys.s||keys.d)
  ||Math.hypot(joy.x,joy.z)>0||Math.hypot(velocity.x,velocity.z)>COLLECTION_STOP_SPEED;
}
export function collectionBlocked({walking=false,moving=false,encounter=false,modal=false,paused=false}={}){
 return !!(walking||moving||encounter||modal||paused);
}
// Only the actionable marker/prompt is suppressed. Map landmarks stay discoverable.
export function collectionContext(near,state={}){
 return near?.kind==='collect'&&(collectionBlocked(state)||(state.stationary??0)<COLLECTION_SETTLE_SECONDS)?null:near;
}
export function collectionReady(state){
 const {near,stationary=0,automatic=false,holdNode=null,manual=false}=state;
 return near?.kind==='collect'&&!collectionBlocked(state)
  && (manual||stationary>=COLLECTION_SETTLE_SECONDS&&(automatic||holdNode===near.id));
}
export function stationaryTime(previous,dt,walking,moving){
 return walking||moving?0:Math.min(COLLECTION_SETTLE_SECONDS,previous+Math.max(0,dt));
}
