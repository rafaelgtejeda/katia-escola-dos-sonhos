// A stride is measured in world units, independent of render rate or joystick speed.
export const STRIDE_LENGTH=1.72;
export const advanceGait=(phase,distance)=>((phase+Math.max(0,distance)/STRIDE_LENGTH)%1+1)%1;
export const gaitFrame=phase=>Math.min(3,Math.floor(phase*4));
export function facingColumn(angle,yaw,previous=0){
 const rel=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw));
 const centers=[0,-Math.PI/2,Math.PI,Math.PI/2];
 const diff=Math.abs(Math.atan2(Math.sin(rel-centers[previous]),Math.cos(rel-centers[previous])));
 if(diff<Math.PI/4+.08)return previous;
 return Math.abs(rel)<Math.PI/4?0:Math.abs(rel)>Math.PI*3/4?2:rel<0?1:3
}
// Eight compass headings: cardinal and diagonal sprite atlases alternate.
export function facingEight(angle,yaw,previous=0){
 const rel=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw));
 const center=-(previous%8)*Math.PI/4;
 if(Math.abs(Math.atan2(Math.sin(rel-center),Math.cos(rel-center)))<Math.PI/8+.055)return previous;
 return ((Math.round(-rel/(Math.PI/4))%8)+8)%8
}
export function panoramaHalf(w,d,yaw,pitch,aspect){
 const a=Math.abs(Math.cos(yaw)),b=Math.abs(Math.sin(yaw));
 return Math.max((a*w+b*d)/2/Math.max(.25,aspect),(b*w+a*d)*Math.sin(pitch)/2+3.2)/.79
}

// Sample the same fixed tick as position. Gait wraps forward at one full stride;
// heading takes the shortest arc even when crossing +/- PI.
export function sampleActorPose(previous,current,alpha){
 const t=Math.max(0,Math.min(1,Number.isFinite(alpha)?alpha:1));
 const delta=Math.atan2(Math.sin(current.angle-previous.angle),Math.cos(current.angle-previous.angle));
 const stride=(current.gait-previous.gait+1)%1;
 return {angle:previous.angle+delta*t,gait:(previous.gait+stride*t)%1};
}
