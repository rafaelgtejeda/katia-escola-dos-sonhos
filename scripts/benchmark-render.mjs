// Optional deterministic scene benchmark (not a hardware FPS guarantee).
import {SoftwareRenderer,Mesh} from '../web/engine.mjs';
import {makeWorld} from '../web/world.mjs';
import {DEFAULT} from '../web/model.mjs';
globalThis.devicePixelRatio=2.75;
const canvas=()=>({clientWidth:390,clientHeight:844,width:0,height:0,getContext(){return {createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(){}}}});
const scene=makeWorld(DEFAULT()).mesh,empty=new Mesh();
function run(full){
 const r=new SoftwareRenderer(canvas());r.half=8.3;r.target=[9,.6,12];r.setStatic(scene);r.render(empty);
 const times=[];
 for(let i=0;i<40;i++){
  r.target=[r.target[0]+.09,.6,r.target[2]+.035];r.basis();if(full)r.staticView=null;
  const start=performance.now();r.render(empty,0,null,true);if(i>=10)times.push(performance.now()-start);
 }
 times.sort((a,b)=>a-b);
 return {resolution:r.canvas.width+'x'+r.canvas.height,medianMs:+times[Math.floor(times.length/2)].toFixed(2),fullStaticRenders:r.fullStaticRenders,scrollStaticRenders:r.scrollStaticRenders||0};
}
console.log(JSON.stringify({full:run(true),incremental:run(false)},null,2));
