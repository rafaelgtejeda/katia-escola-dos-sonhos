// Deterministic in-world gym activity, independent of FPS and wall-clock time.
// The marker remains the safe save position; scripted steps may climb equipment.
export const WORKOUTS=Object.freeze({
 cardio:Object.freeze({id:'cardio',title:'Treino de caminhada',station:'gym-cardio',safe:{x:2.1,z:4.72},active:{x:2.1,z:3.32},height:.32,seconds:4.5}),
 strength:Object.freeze({id:'strength',title:'Treino funcional',station:'gym-strength',safe:{x:9.6,z:6.75},active:{x:9.6,z:6.75},height:0,seconds:4.5})
});
const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{const t=clamp(v);return t*t*(3-2*t)},lerp=(a,b,t)=>a+(b-a)*t,mix=(a,b,t)=>({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t)});
const phases=['prepare','mount','exercise','dismount','recover'];
function seconds(session){return [0.65,session.spec.height ? .85 : .35,session.spec.seconds,session.spec.height ? .85 : .35,.35][session.stage]||0}
export function startWorkout(id,position){const spec=Object.hasOwn(WORKOUTS,id)?WORKOUTS[id]:null;return spec?{spec,from:{...position},stage:0,elapsed:0,completed:false,rewarded:false,cancelled:false,cancelFrom:null}:null}
export function workoutPhase(s){return s.stage>=phases.length?'done':phases[s.stage]}
export function advanceWorkout(s,dt){
 let left=Math.min(.25,Math.max(0,Number.isFinite(dt)?dt:0));
 while(left>1e-8&&s.stage<phases.length){let remaining=seconds(s)-s.elapsed,step=Math.min(left,remaining);s.elapsed+=step;left-=step;
  if(s.elapsed>=seconds(s)-1e-8){if(s.stage===2&&!s.cancelled)s.completed=true;s.stage++;s.elapsed=0}
 }
 return workoutPhase(s)==='done';
}
export function workoutFrame(s){
 const spec=s.spec,phase=workoutPhase(s),u=clamp(s.elapsed/(seconds(s)||1)),q=ease(u);
 let player={...spec.safe},height=0,scale=1,walking=false,angle=Math.PI,stride=0,pose='idle';
 if(phase==='prepare'){player=mix(s.from,spec.safe,q);walking=Math.hypot(s.from.x-spec.safe.x,s.from.z-spec.safe.z)>.04;angle=walking?Math.atan2(spec.safe.x-s.from.x,spec.safe.z-s.from.z):Math.PI}
 if(phase==='mount'){player=mix(spec.safe,spec.active,q);height=spec.height*ease((u-.22)/.55);walking=spec.height>0}
 if(phase==='exercise'){
  player={...spec.active};height=spec.height;
  if(spec.id==='cardio'){walking=true;stride=2.15;player.z+=Math.sin(s.elapsed*6)*.045}
  else {const cycle=(s.elapsed%1.5)/1.5;pose=cycle>=.25&&cycle<.75?'squat':'idle';scale=pose==='squat'?.92:1}
 }
 if(phase==='recover'&&spec.height>0)angle=0;
 if(phase==='dismount'){const from=s.cancelFrom||{player:spec.active,height:spec.height};player=mix(from.player,spec.safe,q);height=from.height*(1-ease((u-.16)/.67));walking=Math.hypot(from.player.x-spec.safe.x,from.player.z-spec.safe.z)>.04;angle=0}
 return {phase,player,height,scale,walking,pose:walking?'walk':pose,angle,stride,percent:s.completed?100:s.stage<2?0:s.stage===2?Math.floor(u*100):0,belt:spec.id==='cardio'&&phase==='exercise'?s.elapsed:0};
}
export function cancelWorkout(s){if(s.completed||s.cancelled||s.stage>=3)return false;s.cancelFrom=workoutFrame(s);s.cancelled=true;s.stage=3;s.elapsed=0;return true}
export function workoutStatus(s,f){if(s.cancelled)return ['Encerrando treino','Sem cobrança · voltando ao ponto seguro'];if(f.phase==='prepare'||f.phase==='mount')return ['Preparando o treino','Toque para cancelar gratuitamente'];if(f.phase==='exercise')return [s.spec.title+' · '+f.percent+'%','Toque para cancelar · cobrança só ao concluir'];return ['Treino concluído','Retornando ao ponto seguro']}

// Commit the completed exercise once; the remaining animation is cosmetic.
// Reloading during dismount must not discard an earned workout or charge twice.
export function settleWorkout(session,commit){
 if(!session.completed||session.cancelled||session.rewarded)return false;
 if(!commit())return false;
 session.rewarded=true;return true
}
