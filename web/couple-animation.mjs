// A finite-state encounter. Timing is simulation-based (not rendered-frame based).
// Walking to the bench is handled by the existing A* movement; this begins at the seat approach point.
export const ENCOUNTER_STAGES=[
 {pose:'align',duration:.42},{pose:'standing',duration:.24},{pose:'lower',duration:.23},
 {pose:'lean',duration:.24},{pose:'sitting',duration:2.5},{pose:'lean',duration:.27},
 {pose:'lower',duration:.24},{pose:'standing',duration:.23},{pose:'exit',duration:.35}
];
export const ENCOUNTER_DURATION=ENCOUNTER_STAGES.reduce((sum,stage)=>sum+stage.duration,0);
export function beginEncounter(from,to){return {elapsed:0,previousElapsed:0,from:{x:from.x,z:from.z},to:{x:to.x,z:to.z}}}
export function encounterFrame(state){
 if(!state)return {pose:'waiting',done:false,progress:0};
 if(state.elapsed>=ENCOUNTER_DURATION-1e-9)return {pose:'waiting',done:true,progress:1};
 let left=state.elapsed;for(const stage of ENCOUNTER_STAGES){if(left<stage.duration)return {pose:stage.pose,done:false,progress:Math.max(0,left/stage.duration)};left-=stage.duration}
 return {pose:'waiting',done:true,progress:1};
}
export function stepEncounter(state,dt){state.previousElapsed=state.elapsed;state.elapsed=Math.min(ENCOUNTER_DURATION,state.elapsed+Math.max(0,Math.min(.25,dt)));return encounterFrame(state)}
// Match the interpolated actor position, not the next discrete simulation pose.
export function encounterVisualFrame(state,alpha){
 if(!state)return encounterFrame(null);
 const previous=state.previousElapsed??state.elapsed;
 return encounterFrame({...state,elapsed:previous+(state.elapsed-previous)*Math.max(0,Math.min(1,alpha))});
}
export const ease=t=>t*t*(3-2*t);

// the edge of the interaction radius. The atlas poses remain eight-directional.
export function advanceBenchGaze(state,player,bench,dt,encounter=false){
 if(!bench)return {looking:false,elapsed:0};
 const d=Math.hypot(player.x-bench.x,player.z-bench.z);
 const freeSide=player.x>=bench.benchX-.12&&player.z>=bench.benchZ-.08;
 const was=!!state?.looking;
 const wanted=encounter||(freeSide&&d<(was?1.65:1.15));
 if(encounter)return {looking:true,elapsed:0};
 if(wanted===was)return {looking:was,elapsed:0};
 const elapsed=(state?.elapsed||0)+Math.max(0,Math.min(.25,dt));
 return elapsed>=.12?{looking:wanted,elapsed:0}:{looking:was,elapsed};
}

// Always land exactly on the approach anchor, including a tick that crosses
// the align/standing boundary. The collision check is supplied by the world.
export function encounterApproach(state,position,clear=()=>true){
 const progress=Math.min(1,Math.max(0,state.elapsed/ENCOUNTER_STAGES[0].duration)),t=ease(progress);
 const target={x:state.from.x+(state.to.x-state.from.x)*t,z:state.from.z+(state.to.z-state.from.z)*t};
 const next=clear(position,target)?target:position,distance=Math.hypot(next.x-position.x,next.z-position.z);
 return {position:next,distance,walking:distance>.001&&progress<1,angle:distance>.001?Math.atan2(next.x-position.x,next.z-position.z):null,done:progress>=1};
}
