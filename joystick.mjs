// Pointer-based floating joystick: an anchor is created for each touch or mouse press.
export const TAP_TIMEOUT=450;
export const DRAG_SLOP=9;
export function joystickVector(dx,dz,radius,deadzone=DRAG_SLOP){
 const distance=Math.hypot(dx,dz),range=Math.max(radius,deadzone+1);
 if(distance<=deadzone)return {x:0,z:0};
 const strength=Math.min(1,(distance-deadzone)/(range-deadzone));
 return {x:dx/distance*strength,z:dz/distance*strength}
}
export function bindFloatingJoystick({surface,base,knob,canStart=()=>true,onStart=()=>{},onInput=()=>{},onEnd=()=>{},onTap=()=>{},clock=()=>performance.now()}){
 let active=null;
 function draw(v={x:0,z:0}){let r=base.clientWidth*.31;knob.style.transform='translate('+v.x*r+'px,'+v.z*r+'px)'}
 function reset(e=null,allowTap=false){
  if(!active||(e&&e.pointerId!==active.id))return false;
  let a=active;active=null;
  let x=e?.clientX??a.x,y=e?.clientY??a.y;
  let tapped=allowTap&&!a.dragged&&Math.hypot(x-a.x,y-a.y)<=DRAG_SLOP&&clock()-a.time<=TAP_TIMEOUT;
  base.hidden=true;draw();onInput({x:0,z:0});onEnd();
  try{if(surface.hasPointerCapture(a.id))surface.releasePointerCapture(a.id)}catch{}
  if(tapped&&canStart())onTap(e);
  return true
 }
 function down(e){
  if(active||!canStart()||(e.pointerType==='mouse'&&e.button!==0))return;
  e.preventDefault();let r=surface.getBoundingClientRect();
  active={id:e.pointerId,x:e.clientX,y:e.clientY,time:clock(),dragged:false};
  base.style.left=(e.clientX-r.left)+'px';base.style.top=(e.clientY-r.top)+'px';base.hidden=false;draw();onStart();onInput({x:0,z:0});
  try{surface.setPointerCapture(e.pointerId)}catch{}
 }
 function move(e){
  if(!active||e.pointerId!==active.id)return;
  e.preventDefault();let dx=e.clientX-active.x,dz=e.clientY-active.y;
  if(Math.hypot(dx,dz)>DRAG_SLOP)active.dragged=true;
  let v=joystickVector(dx,dz,base.clientWidth*.42);draw(v);onInput(v)
 }
 function up(e){if(active?.id===e.pointerId){e.preventDefault();reset(e,true)}}
 function cancel(e){reset(e,false)}
 surface.addEventListener('pointerdown',down,{passive:false});
 surface.addEventListener('pointermove',move,{passive:false});
 surface.addEventListener('pointerup',up,{passive:false});
 surface.addEventListener('pointercancel',cancel);
 surface.addEventListener('lostpointercapture',cancel);
 return {cancel:()=>reset(null,false),isActive:()=>!!active}
}
