// Approved illustrated sprites, calibrated against the physical mattress.
// The eight angles share two stable landmarks: pillow/head and blanket foot.
import {BED,REST_DURATION} from './night-routine.mjs';
export const BED_YAW=Math.PI/4;
const STEP=Math.PI/4,TAU=Math.PI*2;
export const SLEEP_ATLAS=Object.freeze({file:'rafael-bed-v13.webp',cols:4,rows:2});
export const COUPLE_ATLAS=Object.freeze({file:'couple-bed-v16.webp',cols:4,rows:4,frames:14,frameSeconds:.42});
// Motion-compensated offline in-betweens: 5 samples per approved pose
// interval. The game never computes optical flow or decodes video per frame.
export const COUPLE_MOTION=Object.freeze({files:['couple-motion-a-v16.webp','couple-motion-b-v16.webp','couple-motion-c-v16.webp'],cols:5,rows:5,frames:66,subdivisions:5,frameSeconds:.42/5});
export function coupleMotionFrame(elapsed){
 const index=clamp(Math.floor(Math.max(0,elapsed)/COUPLE_MOTION.frameSeconds+1e-7),0,COUPLE_MOTION.frames-1);
 const perPage=COUPLE_MOTION.cols*COUPLE_MOTION.rows,cell=index%perPage;
 return {index,page:Math.floor(index/perPage),cell};
}
export function restBreath(elapsed,reducedMotion=false){
 if(reducedMotion)return 0;
 const sleepStart=5.46,seconds=Math.max(0,elapsed-sleepStart);
 // Gentle local blanket movement; taper away before dawn.
 const fade=Math.min(1,seconds/.45,Math.max(0,(8.78-elapsed)/.45));
 return Math.sin(seconds*2.2)*.006*Math.max(0,fade);
}
const marks=[
 [189,66,65,190],[128,64,126,201],[83,65,190,193],[44,111,215,131],
 [60,185,184,74],[121,195,121,67],[190,189,85,64],[218,110,37,130]
].map(p=>p.map(x=>x/256));
export function bedFacing(yaw){return ((Math.round((BED_YAW-yaw)/STEP)%8)+8)%8}
export function snapBedYaw(yaw){return BED_YAW+Math.round((yaw-BED_YAW)/STEP)*STEP}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function groundedRect(renderer,{left,right,top,bottom},x,y,z){
 // Orthographic depth of a horizontal plane: dependent on screen Y alone.
 // Both CPU and WebGL use the same row interpolation; walls still occlude art.
 const p=renderer.project(x,y,z),slope=renderer.up[1]/renderer.view[1]*2*renderer.half/renderer.height;
 return {left,right,top,bottom,depthTop:p.depth+(top-p.y)*slope,depthBottom:p.depth+(bottom-p.y)*slope};
}
export function sleepingRect(renderer,time=0,reducedMotion=false,bed=BED){
 const index=bedFacing(renderer.yaw),[hx,hy,fx,fy]=marks[index];
 const head=renderer.project(bed.head.x,1.30,bed.head.z),foot=renderer.project(bed.head.x,1.12,bed.head.z+2.10);
 const dx=foot.x-head.x,dy=foot.y-head.y,ax=fx-hx,ay=fy-hy;
 const base=Math.hypot(dx,dy)/Math.hypot(ax,ay);
 // On diagonal views the scale follows each axis; on cardinal views preserve
 // the natural artwork aspect instead of dividing by the tiny off-axis delta.
 const width=Math.abs(ax)>.24&&Math.abs(dx)>.20*Math.hypot(dx,dy)?clamp(Math.abs(dx/ax),base*.72,base*1.30):base;
 // The mattress anchors never scale with breathing; only local blanket pixels move.
 const height=Math.abs(ay)>.24&&Math.abs(dy)>.20*Math.hypot(dx,dy)?clamp(Math.abs(dy/ay),base*.72,base*1.30):base;
 const left=head.x-hx*width,top=head.y-hy*height;
 return groundedRect(renderer,{left,right:left+width,top,bottom:top+height},bed.head.x,1.26,bed.head.z);
}
export function sleepingSprite(renderer,image,time=0,reducedMotion=false,bed=BED){
 const i=bedFacing(renderer.yaw);
 return {x:bed.head.x,z:bed.head.z+1.0,image,cols:SLEEP_ATLAS.cols,rows:SLEEP_ATLAS.rows,col:i%4,row:Math.floor(i/4),rect:sleepingRect(renderer,0,true,bed),breath:reducedMotion?0:Math.sin(time*1.85)*.003};
}
export function coupleBedSprite(renderer,image,frame,bed=BED,atlas=COUPLE_ATLAS,breath=0){
 const p=renderer.project(bed.x,.95,bed.z),pixels=renderer.height/(2*renderer.half),size=3.90*pixels;
 const left=p.x-size/2,top=p.y-size/2;
 const rect=groundedRect(renderer,{left,right:left+size,top,bottom:top+size},bed.x,.98,bed.z);
 // The animated furniture includes upright people and headboard. Its top is
 // in front of the back wall, not on the horizontal mattress plane.
 rect.depthTop=renderer.project(bed.x,2.05,bed.z-.92).depth+.12;
 rect.depthBottom=Math.max(rect.depthBottom,rect.depthTop+.08);
 return {x:bed.x,z:bed.z,image,cols:atlas.cols,rows:atlas.rows,col:frame%atlas.cols,row:Math.floor(frame/atlas.cols),rect,breath};
}
export function restCamera(renderer,bed=BED){
 // Center the entire animated double bed even on narrow portrait screens.
 const aspect=renderer.width/Math.max(1,renderer.height);
 renderer.yaw=BED_YAW;renderer.target=[bed.x,1.10,bed.z];renderer.half=Math.max(3.0,2.28/aspect);
}

// Visual time is advanced only when a frame is actually submitted. A late
// callback may stretch playback, never jump an entire approved pose.
export function advanceRestVisual(elapsed,delta,reducedMotion=false){
 const dt=Number.isFinite(delta)?Math.max(0,delta):0;
 const step=reducedMotion?.25:COUPLE_MOTION.frameSeconds;
 return Math.min(REST_DURATION,Math.max(0,elapsed)+Math.min(dt,step));
}
