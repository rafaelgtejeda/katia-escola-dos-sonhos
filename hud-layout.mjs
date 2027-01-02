/** DOM-independent HUD geometry: avoid covering controls or clipping labels. */
export const overlaps=(a,b,pad=0)=>a.x<b.x+b.w+pad&&a.x+a.w+pad>b.x&&a.y<b.y+b.h+pad&&a.y+a.h+pad>b.y;
export const labelBox=(x,y,w,h)=>({x:x-w/2,y:y-h/2,w,h});
export function labelPosition(point,w,h,viewport,blocked,steps=2){
 for(let i=0;i<=steps;i++){
  const box=labelBox(point.x,point.y-i*(h+3),w,h);
  if(box.x<4||box.y<4||box.x+box.w>viewport.width-4||box.y+box.h>viewport.height-4)continue;
  if(!blocked.some(r=>overlaps(box,r,4)))return {x:point.x,y:point.y-i*(h+3),box};
 }
 return null;
}

// Optional uncluttered exploration: keep actionable and nearby labels.
// Interaction markers and the complete map do not depend on this preference.
export function showWorldLabel(node,position,{focused=false,nearId=null,targetId=null,journeyId=null}={}){
 return !focused||node.id===nearId||node.id===targetId||node.id===journeyId||Math.hypot(node.x-position.x,node.z-position.z)<=4.5;
}


// Keep an existing valid slot; a hidden label needs a stable free position
// before it reappears. Never keep a label over the HUD or another label.
export function stableLabelPosition(point,w,h,viewport,blocked,now,previous=null,steps=2){
 const candidate=(slot,pad)=>{
  const y=point.y-slot*(h+3),box=labelBox(point.x,y,w,h);
  return box.x>=pad&&box.y>=pad&&box.x+box.w<=viewport.width-pad&&box.y+box.h<=viewport.height-pad&&!blocked.some(r=>overlaps(box,r,pad))?{x:point.x,y,box}:null;
 };
 if(previous?.slot!=null){const pos=candidate(previous.slot,4);if(pos)return {pos,state:{slot:previous.slot,pending:null,since:now}}}
 let slot=null,pos=null;for(let i=0;i<=steps;i++){pos=candidate(i,8);if(pos){slot=i;break}}
 if(slot==null)return {pos:null,state:{slot:null,pending:null,since:now}};
 if(!previous)return {pos,state:{slot,pending:null,since:now}};
 if(previous.pending!==slot)return {pos:null,state:{slot:null,pending:slot,since:now}};
 if(now-previous.since<130)return {pos:null,state:previous};
 return {pos,state:{slot,pending:null,since:now}};
}

// Move labels using a composite transform rather than changing their layout
// coordinates independently. Preserve the original center anchor.
export function placeWorldLabel(element,x,y,visible){
 const a=Math.round(x),b=Math.round(y),display=visible?'flex':'none';
 if(element.style.display!==display)element.style.display=display;
 if(visible&&(element._x!==a||element._y!==b)){
  element._x=a;element._y=b;
  element.style.transform='translate3d('+a+'px,'+b+'px,0) translate(-50%,-50%)';
 }
}

// The HUD derives a final value once and only writes when the DOM differs.
// This prevents re-starting CSS transitions and unnecessary layout invalidation.
export function patchHUD(get,values,properties={}){
 let writes=0;
 for(const [id,value] of Object.entries(values)){const element=get(id),text=String(value);if(element&&element.textContent!==text){element.textContent=text;writes++}}
 for(const [id,props] of Object.entries(properties)){const element=get(id);if(!element)continue;
  for(const [key,value] of Object.entries(props)){const target=key==='width'?element.style:element;if(target[key]!==value){target[key]=value;writes++}}
 }
 return writes;
}
