// A finite-state encounter. Timing is simulation-based (not rendered-frame based).
// Walking to the bench is handled by the existing A* movement; this begins at the seat approach point.
export const ENCOUNTER_STAGES=[
 {pose:'align',duration:.42},{pose:'standing',duration:.24},{pose:'lower',duration:.23},
 {pose:'lean',duration:.24},{pose:'sitting',duration:2.5},{pose:'lean',duration:.27},
 {pose:'lower',duration:.24},{pose:'standing',duration:.23},{pose:'exit',duration:.35}
];
export function beginEncounter(from,to){return {elapsed:0,from:{x:from.x,z:from.z},to:{x:to.x,z:to.z}}}
export function encounterFrame(state){
 if(!state)return {pose:'waiting',done:false,progress:0};
 let left=state.elapsed;for(const stage of ENCOUNTER_STAGES){if(left<stage.duration)return {pose:stage.pose,done:false,progress:Math.max(0,left/stage.duration)};left-=stage.duration}
 return {pose:'waiting',done:true,progress:1};
}
export function stepEncounter(state,dt){state.elapsed+=Math.max(0,Math.min(.25,dt));return encounterFrame(state)}
export const ease=t=>t*t*(3-2*t);
