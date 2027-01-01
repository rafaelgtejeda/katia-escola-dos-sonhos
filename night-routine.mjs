// Rafael's deterministic timetable uses the same game clock as Kátia.
// No saved position or random route: reloads and travel reproduce the same phase.
export const NIGHT=Object.freeze({departure:1140,schoolExit:1160,cityArrival:1170,bedtime:1195,homeDeparture:360,cityExit:385,schoolArrival:395,benchArrival:420,dawn:360,boostMinutes:120,boost:1.10});
export const BED=Object.freeze({x:2.5,z:2.0,approach:{x:4.35,z:2.8},head:{x:2.0,z:.91}});
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const minute=v=>Number.isFinite(v)?((v%1440)+1440)%1440:0;
const phase=(m,id,area,start,end,reverse=false)=>({id,area,progress:clamp((m-start)/(end-start),0,1),reverse});
export function rafaelRoutine(value){
 const m=minute(value);
 if(m<NIGHT.homeDeparture||m>=NIGHT.bedtime)return {id:'sleeping',area:'city-home',progress:1};
 if(m<NIGHT.cityExit)return phase(m,'cityWalk','city',NIGHT.homeDeparture,NIGHT.cityExit,true);
 if(m<NIGHT.schoolArrival)return {id:'transit',area:null,progress:0};
 if(m<NIGHT.benchArrival)return phase(m,'schoolWalk','campus',NIGHT.schoolArrival,NIGHT.benchArrival,true);
 if(m<NIGHT.departure)return {id:'bench',area:'campus',progress:1};
 if(m<NIGHT.schoolExit)return phase(m,'schoolWalk','campus',NIGHT.departure,NIGHT.schoolExit);
 if(m<NIGHT.cityArrival)return {id:'transit',area:null,progress:0};
 return phase(m,'cityWalk','city',NIGHT.cityArrival,NIGHT.bedtime);
}
export const onBench=m=>rafaelRoutine(m).id==='bench';
export const atHome=m=>rafaelRoutine(m).id==='sleeping';
// A sampled polyline follows obstacle-free map navigation at a continuous speed.
export function sampleRafaelRoute(points,progress,reverse=false){
 if(!Array.isArray(points)||points.length<2)return null;
 const p=reverse?[...points].reverse():points;
 const lengths=p.slice(1).map((b,i)=>Math.hypot(b.x-p[i].x,b.z-p[i].z)),total=lengths.reduce((a,b)=>a+b,0);
 if(!(total>0))return null;
 let distance=total*clamp(progress,0,1),left=distance;
 for(let i=0;i<lengths.length;i++){
  const len=lengths[i];if(!len)continue;
  if(left<=len||i===lengths.length-1){const a=p[i],b=p[i+1],t=clamp(left/len,0,1);return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,angle:Math.atan2(b.x-a.x,b.z-a.z),distance,total}}
  left-=len;
 }
 return null
}
export function rafaelWalkFrame(distance,walking=true){if(!walking)return 0;return [1,0,2,0][Math.floor(Math.max(0,distance)*4/1.72)%4]}
export function sanitizeNight(s){
 const n=s.night&&typeof s.night==='object'&&!Array.isArray(s.night)?s.night:{};
 const day=Math.max(1,Math.floor(s.day||1));
 s.night={lastRestDay:Number.isInteger(n.lastRestDay)?clamp(n.lastRestDay,0,day):0,nights:Number.isInteger(n.nights)?clamp(n.nights,0,day):0};
 return s.night
}
export function wakeTarget(s){return {day:s.day+(s.minutes>=NIGHT.bedtime?1:0),minutes:NIGHT.dawn}}
export function canSleep(s){return atHome(s.minutes)&&s.city?.location==='city'&&s.city?.room==='city-home'&&sanitizeNight(s).lastRestDay!==wakeTarget(s).day}
export function minutesUntilDawn(s){if(!atHome(s.minutes))return 0;const w=wakeTarget(s);return (w.day-s.day)*1440+w.minutes-s.minutes}
export function settleRest(s,expected){if(!expected||expected.minutes!==NIGHT.dawn||s.day!==expected.day||s.minutes!==expected.minutes)return false;const n=sanitizeNight(s);if(n.lastRestDay===s.day)return false;n.lastRestDay=s.day;n.nights++;return true}
export const rested=s=>s.night?.lastRestDay===s.day&&s.minutes>=NIGHT.dawn&&s.minutes<NIGHT.dawn+NIGHT.boostMinutes;
export const REST_STAGES=Object.freeze([
 {first:0,last:2,seconds:1.26,caption:'Que bom terminar o dia juntos.'},{first:3,last:5,seconds:1.26,caption:'Um momento de carinho.'},
 {first:6,last:8,seconds:1.26,caption:'Um beijo de boa noite.'},{first:9,last:13,seconds:2.10,caption:'Boa noite, meu amor.'},{first:13,last:13,seconds:2.0,caption:'Os dois descansam abraçados.'},{first:13,last:13,seconds:.9,caption:'Bom dia! Um novo dia começa.'}
]);
export const REST_DURATION=REST_STAGES.reduce((n,x)=>n+x.seconds,0);
export function restFrame(elapsed){let left=Math.max(0,elapsed);for(let i=0;i<REST_STAGES.length;i++){const st=REST_STAGES[i];if(left<st.seconds){const progress=left/st.seconds,frame=st.first+Math.min(st.last-st.first,Math.floor(progress*(st.last-st.first+1)));return {...st,frame,index:i,progress,done:false}}left-=st.seconds}return {...REST_STAGES.at(-1),frame:13,index:REST_STAGES.length-1,progress:1,done:true}}
