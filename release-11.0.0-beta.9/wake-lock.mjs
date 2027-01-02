// Screen lock follows the visible game, not the game clock. No timers or
// hidden media workarounds: unsupported browsers keep their normal behaviour.
export function keepScreenAwake(doc=globalThis.document,win=globalThis.window,nav=globalThis.navigator){
 let active=false,shown=true,lock=null,pending=false,generation=0;
 const eligible=()=>active&&shown&&doc.visibilityState==='visible';
 const release=sentinel=>{try{Promise.resolve(sentinel.release()).catch(()=>{})}catch{}};
 async function acquire(){
  if(!eligible()||lock||pending||!nav?.wakeLock?.request)return;
  pending=true;const current=generation;
  try{
   const sentinel=await nav.wakeLock.request('screen');
   if(!eligible()||generation!==current){release(sentinel);return}
   if(sentinel.released)return;
   lock=sentinel;
   sentinel.addEventListener('release',()=>{if(lock===sentinel)lock=null},{once:true});
  }catch{/* Permission, battery saver or OS policy: retry on next interaction/resume. */}
  finally{pending=false;if(generation!==current&&eligible())void acquire()}
 }
 function suspend(){generation++;const previous=lock;lock=null;if(previous)release(previous)}
 function sync(){if(eligible())void acquire();else suspend()}
 doc.addEventListener('visibilitychange',sync);
 win.addEventListener('pagehide',()=>{shown=false;suspend()});
 win.addEventListener('pageshow',()=>{shown=true;sync()});
 win.addEventListener('focus',sync);
 doc.addEventListener('pointerdown',acquire,{passive:true});
 doc.addEventListener('touchend',acquire,{passive:true});
 doc.addEventListener('keydown',acquire);
 return {start(){active=true;sync()},stop(){active=false;suspend()}};
}
