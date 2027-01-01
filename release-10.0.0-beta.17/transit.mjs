// Public transport is a short, deterministic simulation, independent of render FPS.
// World-space bus axes: forward along local +X, door along local -Z (right side).
export const TRANSIT_APRON_DEPTH=5.2;
export const BUS=Object.freeze({length:4.35,width:1.62,height:2.68,doorX:1.18,doorZ:-.82,stepHeight:.36,wheelRadius:.40});
export const BUS_STAGES=Object.freeze([
 {id:'approach',seconds:2.55},{id:'opening',seconds:.52},{id:'boarding',seconds:1.22},
 {id:'closing',seconds:.44},{id:'leaving',seconds:1.7},{id:'travel',seconds:1.6},
 {id:'arriving',seconds:2.2},{id:'opening-destination',seconds:.52},
 {id:'disembarking',seconds:1.26},{id:'closing-destination',seconds:.42},{id:'departing',seconds:1.65}
]);
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t;
const point=(a,b,t)=>({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t)});
const copy=p=>({x:p.x,z:p.z});
export function busLocal(stop,x,z){const a=stop.heading;return {x:stop.dock.x+x*Math.cos(a)+z*Math.sin(a),z:stop.dock.z-x*Math.sin(a)+z*Math.cos(a)}}
// Road-facing door aligns precisely with the waiting marker in all three locations.
export function transitStopSpec(boarding,{laneZ,heading=0,approach=10,departure=10}={}){
 const sign=Math.cos(heading)>=0?1:-1,dock={x:boarding.x-BUS.doorX*sign,z:laneZ};
 const stop={boarding:copy(boarding),dock,heading,approach,departure};
 stop.door=busLocal(stop,BUS.doorX,BUS.doorZ);stop.interior=busLocal(stop,BUS.doorX,-.12);
 return stop;
}
const fromOffset=(stop,offset)=>busLocal(stop,offset,0);
export function startBusTrip(stop,from,destination){return {stage:0,elapsed:0,stop,from:copy(from),destination,arrived:false,events:[]}}
export function setBusDestination(trip,stop){trip.stop=stop;trip.from=copy(stop.boarding);trip.arrived=true;return trip}
export function busPhase(trip){return BUS_STAGES[trip.stage]?.id||'done'}
export function advanceBusTrip(trip,dt){
 const events=[];let remaining=Math.max(0,Math.min(.25,Number.isFinite(dt)?dt:0));
 while(remaining>1e-8&&trip.stage<BUS_STAGES.length){
  const phase=BUS_STAGES[trip.stage],step=Math.min(remaining,Math.max(0,phase.seconds-trip.elapsed));trip.elapsed+=step;remaining-=step;
  if(trip.elapsed>=phase.seconds-1e-8){trip.stage++;trip.elapsed=0;const next=busPhase(trip);events.push(next);
   // Pause at the scene boundary until the owning game has committed the map swap.
   if(next==='arriving'||next==='done')break;
  }
 }
 return events;
}
export function busFrame(trip){
 const phase=busPhase(trip),duration=BUS_STAGES[trip.stage]?.seconds||1,u=clamp(trip.elapsed/duration),q=smooth(u),stop=trip.stop;
 let bus={...stop.dock},door=0,player={...stop.boarding},visible=true,walking=false,elevation=0,vehicleVisible=phase!=='travel'&&phase!=='done',wheel=stop.approach/BUS.wheelRadius,braking=false,fade=false;
 switch(phase){
 case 'approach': case 'arriving': {
  const offset=-stop.approach*(1-u)**1.7;bus=fromOffset(stop,offset);wheel=(stop.approach+offset)/BUS.wheelRadius;braking=u>.62;
  if(phase==='approach'){const v=smooth(Math.min(1,u*2.5));player=point(trip.from,stop.boarding,v);walking=v<1&&Math.hypot(trip.from.x-stop.boarding.x,trip.from.z-stop.boarding.z)>.04}else visible=false;
  break;
 }
 case 'opening':case 'opening-destination':door=q;braking=true;visible=phase==='opening';break;
 case 'boarding':case 'disembarking': {
  door=1;braking=true;const k=phase==='boarding'?u:1-u;
  // Two walking segments: from curb to step, then up into the cabin.
  if(k<.68){player=point(stop.boarding,stop.door,smooth(k/.68));elevation=0}else{const step=smooth((k-.68)/.32);player=point(stop.door,stop.interior,step);elevation=BUS.stepHeight*step}
  visible=k<.94;walking=visible;break;
 }
 case 'closing':door=1-q;visible=false;braking=true;break;
 case 'closing-destination':door=1-q;braking=true;break;
 case 'leaving':case 'departing': {
  const offset=stop.departure*u*u;bus=fromOffset(stop,offset);wheel=(stop.approach+offset)/BUS.wheelRadius;visible=phase==='departing';break;
 }
 case 'travel':visible=false;fade=true;break;
 }
 return {phase,progress:u,bus,door,player,visible,walking,elevation,vehicleVisible,wheel,braking,fade,heading:stop.heading};
}
export function busStatus(phase,destination){return ({approach:['Ônibus chegando','Aguarde na parada'],opening:['Portas abrindo','Aguarde para embarcar'],boarding:['Kátia embarcando','Entrando no ônibus'],closing:['Portas fechando','Prepare-se para a viagem'],leaving:['Partindo para '+destination,'Boa viagem!'],travel:['A caminho de '+destination,'Viagem em andamento'],arriving:['Chegando a '+destination,'Aguarde o ônibus parar'], 'opening-destination':['Portas abrindo','Chegamos ao destino'],disembarking:['Kátia desembarcando','Saindo do ônibus'],'closing-destination':['Desembarque concluído','Aguarde o ônibus partir'],departing:['Bem-vinda a '+destination,'O ônibus está partindo']})[phase]||['Viagem concluída',''];}
