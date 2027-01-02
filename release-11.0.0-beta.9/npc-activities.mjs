// Scene-independent timetable, real activity anchors and visible action semantics.
// A pupil belongs to one scene at a time. Leisure does not award school money.
import {periodAt,weatherAt} from './school.mjs';
import {pupilSubject} from './routines.mjs';
export const pupilIndex=id=>Math.max(1,Number(String(id).replace('student',''))||1);
export const CITY_ACTIVITY_END=1185;
export function pupilScene(s,id){
 const i=pupilIndex(id),m=s.minutes,p=periodAt(m);
 // Stagger departure, then meet friends in public places. No children in Kátia's home.
 if(m>=1060+((i-1)%4)*10&&m<CITY_ACTIVITY_END){
  // The public square receives most pupils; visits to shops or guided stretches
  // in the gym are optional leisure, with no purchases or financial side effects.
  const slot=(i+s.day)%5;
  if(weatherAt(s.day).id==='rain')return slot%2===0?'city-boutique':'city-gym';
  return slot===1?'city-boutique':slot===3?'city-gym':'city';
 }
 if(p.id==='closed')return null;
 if(p.id==='class'){
  // Small outdoor learning groups alternate by period and day. Rain keeps them indoors.
  const classroom=pupilSubject(s,id)?.area||'classroom';
  if(classroom==='classroom'&&weatherAt(s.day).id!=='rain'&&(i+s.day+Math.floor(p.start/60))%3===0)return 'campus';
  return classroom;
 }
 if(p.id==='break'&&weatherAt(s.day).id==='rain')return 'classroom';
 if(p.id==='lunch')return s.built.includes('canteen')?'canteen':'kitchen';
 return 'campus';
}
export function pupilSceneLabel(s,id){
 return ({campus:'Pátio e recreio',classroom:'Sala de aula',library:'Biblioteca',lab:'Laboratório',arts:'Sala de artes',music:'Sala de música',canteen:'Refeitório',kitchen:'Cozinha',city:'Praça de TaquaCity','city-boutique':'Boutique de TaquaCity','city-gym':'Academia de TaquaCity'})[pupilScene(s,id)]||'Fora do expediente';
}
const pick=(w,...ids)=>ids.map(id=>w.nodes.find(n=>n.id===id&&n.kind!=='build')).find(Boolean);
const step=(node,label,activity,duration=5)=>({node,label,activity,duration});
const surface=(w,type)=>w.mesh.mapSurfaces?.find(a=>a.type===type);
// Anchors are separate from player markers. Stations remain on the actual
// sports/playground surface; reservation checks collision and peer clearance.
function surfaceGoal(w,type,id){
 const a=surface(w,type);if(!a)return null;
 const stations=[];
 const mx=type==='court'?.36:.32,mz=type==='court'?.30:.36;
 for(const x of [-mx,0,mx])for(const z of [-mz,0,mz])if(type!=='court'||x===0||z!==0)stations.push({x:a.x+x*a.w,z:a.z+z*a.d});
 // Additional small offsets provide alternatives around the playground equipment.
 if(type==='playground')for(const x of [-.40,-.10,.12,.40])for(const z of [-.40,-.16,.16,.40])stations.push({x:a.x+x*a.w,z:a.z+z*a.d});
 return {id,x:a.x,z:a.z,npcStations:stations};
}
export function recreationPlan(n,s,w){
 const i=pupilIndex(n.id),p=periodAt(s.minutes);
 if(w.area!=='campus')return [step(pick(w,'lesson','books','exit')||n.home,'Brincando com jogos tranquilos no recreio coberto','chat',5),step(pick(w,'books','lesson','exit')||n.home,'Lendo com colegas no recreio coberto','read',5)];
 const court=surfaceGoal(w,'court','npc-court'),play=surfaceGoal(w,'playground','npc-playground'),rest=pick(w,'rest','classroom','library')||n.home;
 // Alternating cohorts distribute children across the actual available play spaces.
 const round=Math.max(0,Math.floor(n.recreationRound||0));
 const choice=(i+s.day+Math.floor((p.start||0)/60)+round)%3;
 const playKind=round%3===0?(i%2?'rope':'sand'):round%3===1?(i%2?'sand':'rope'):'hop';
 let first=choice===0&&court?step(court,'Jogando bola na quadra durante o recreio','ball',6):
  choice===1&&play?step(play,'Brincando no parquinho durante o recreio',playKind,6):
  choice===2?step(rest,'Conversando no recreio','chat',5):
  court?step(court,'Jogando bola na quadra durante o recreio','ball',6):
  play?step(play,'Brincando no parquinho durante o recreio','rope',6):step(rest,'Brincando no recreio','hop',5);
 // A second activity at a different station keeps the environment alive.
 const other=first.activity==='ball'&&play?step(play,playKind==='sand'?'Brincando com areia no parquinho':playKind==='hop'?'Pulando no parquinho':'Pulando corda no parquinho',playKind,5):
  first.activity!=='ball'&&court?step(court,'Praticando esporte na quadra','ball',5):
  first.activity!=='rope'&&first.activity!=='sand'&&play?step(play,'Pulando corda no parquinho','rope',5):
  step(rest,'Conversando com colegas','chat',4);
 return [first,other];
}
export function pupilClassPlan(n,s,w){
 const target=(...ids)=>pick(w,...ids)||n.home;
 const room=w.area,subject=pupilSubject(s,n.id);
 const settings={
  classroom:[target('lesson','books'),'Resolvendo exercícios','write'],
  library:[target('organize','bookstock'),'Lendo e pesquisando','read'],
  lab:[target('labwork'),'Explorando tecnologia','computer'],
  arts:[target('artwork'),'Criando desenhos e pinturas','paint'],
  music:[target('musicwork'),'Praticando música','music'],
  campus:[target('rest','classroom'),'Estudando em grupo ao ar livre','read']
 };
 const [node,label,activity]=settings[room]||[target('lesson','exit'),subject?.label||'Estudando','write'];
 return [step(node,label,activity,6),step(node,'Revisando a atividade',activity,4)];
}
export function cityPupilPlan(n,w,index){
 const p=(...ids)=>pick(w,...ids);
 if(w.area==='city-boutique')return step(index%2?p('boutique-fitting'):p('boutique-counter'),'Acompanhando as compras','shop',5);
 if(w.area==='city-gym')return step(index%2?p('gym-strength'):p('gym-cardio'),'Fazendo alongamento orientado','stretch',5);
 // Public plaza, gardens and storefront sidewalks; road collision requires the
 // same marked pedestrian crossings as the player.
 const stations=[
  step(p('city-square'),'Brincando com bola na praça','ball',6),
  step(p('city-square'),'Conversando com amigos na praça','chat',5),
  step(p('city-square'),'Pulando e brincando na praça','hop',5),
  step(p('city-square'),'Lendo na praça','read',5),
  step(p('boutique'),'Passeando pelas vitrines','shop',4)
 ];
 return stations[(pupilIndex(n.id)+index)%stations.length];
}
export function activityOf(n){
 if(n.phase==='work')return n.step?.activity||null;
 return null;
}
