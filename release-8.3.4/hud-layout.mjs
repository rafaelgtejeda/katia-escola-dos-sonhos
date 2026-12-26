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
