import {routineKey,actionableNeed,completeNeed,finishPupilActivity} from './routines.mjs';
import {workReady,scheduledWork,routineCare} from './work-cycle.mjs';
import {staffBlockReason,serveSchoolMeal} from './school-stock.mjs';
import {profile,isOnDuty,isAbsent,needsTick,socialActivity} from './life.mjs';
import {periodAt,personnel,recordAction} from './school.mjs';
import {spatialCollision} from './performance.mjs';
import {freeSpawn,reserveDestination,releaseDestination,crowdStep} from './interior-engine.mjs';
import {pupilScene,pupilSceneLabel,recreationPlan,pupilClassPlan,cityPupilPlan} from './npc-activities.mjs';
import {STAFF,resourceAvailable,completeStaffTask,ingredientSource,mealServiceArea} from './model.mjs';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const students=[
{id:'student1',name:'Bia',color:'#e0a970',hair:'#654635',level:2},
{id:'student2',name:'Miguel',color:'#79b6ce',hair:'#46392c',level:3},
{id:'student3',name:'Luiza',color:'#b6a1d8',hair:'#7f4b32',level:4},
{id:'student4',name:'Davi',color:'#91c584',hair:'#3d3530',level:5},
{id:'student5',name:'Sofia',color:'#dc8dab',hair:'#a86e3f',level:7},
{id:'student6',name:'Pedro',color:'#d6ba70',hair:'#594637',level:9},
{id:'student7',name:'Alice',color:'#7fbdb1',hair:'#4f342c',level:11},
{id:'student8',name:'Gabriel',color:'#96a4dd',hair:'#5b4939',level:13}];
export const STUDENTS=students;
const defaultStats=()=>({morale:100,energy:100,tasks:0,earned:0,learning:0});
export function npcStats(s,id){if(!s.staffStats||typeof s.staffStats!=='object'||Array.isArray(s.staffStats))s.staffStats={};if(!s.studentStats||typeof s.studentStats!=='object'||Array.isArray(s.studentStats))s.studentStats={};let collection=id.startsWith('student')?s.studentStats:s.staffStats;let st=collection[id];if(!st||typeof st!=='object'||Array.isArray(st))st=collection[id]=defaultStats();for(let k of Object.keys(defaultStats()))if(!Number.isFinite(st[k]))st[k]=defaultStats()[k];st.morale=Math.max(0,Math.min(100,st.morale));st.energy=Math.max(0,Math.min(100,st.energy));st.learning=Math.max(0,Math.min(100,st.learning));return st}
export function motivateNPC(s,id){if(!s.staff.includes(id)&&!students.some(st=>st.id===id&&st.level<=s.level))return false;let st=npcStats(s,id);if(st.morale>=95)return false;st.morale=Math.min(100,st.morale+45);s.xp+=2;return true}
const roleAreas={secretary:['admin'],kitchen:['kitchen'],teaching:['classroom','lab','arts','music'],intern:['library','classroom'],coordinator:['classroom','lab','arts','music'],deputy:['classroom'],cleaning:['classroom','kitchen','library','lab','canteen','arts','music'],inspector:['classroom','canteen']};
// Commercial staff are scene actors, not school employees: no salary,
 // school stock, care ledger or mission rewards are created for them.
const CITY_ACTORS={
 'city':[
  {id:'city-walker',name:'Joana',role:'Moradora',color:'#d39c84',hair:'#49342d',cityActor:true,stations:['city-square','boutique','gym']},
  {id:'city-visitor',name:'André',role:'Morador',color:'#7899ae',hair:'#534435',cityActor:true,stations:['gym','city-square','boutique']},
  {id:'city-reader',name:'Beatriz',role:'Moradora',color:'#b38da9',hair:'#694332',cityActor:true,stations:['city-square','home','city-square']}],
 'city-boutique':[
  {id:'city-attendant',name:'Lívia',role:'Atendente',color:'#c48b9f',hair:'#765347',cityActor:true,stations:['boutique-counter','boutique-fitting']},
  {id:'city-customer',name:'Marina',role:'Cliente',color:'#83aeb0',hair:'#4b3b35',cityActor:true,stations:['boutique-fitting','boutique-counter']}],
 'city-gym':[
  {id:'city-trainer',name:'Lucas',role:'Instrutor',color:'#6fa299',hair:'#5a473d',cityActor:true,stations:['gym-cardio','gym-strength']},
  {id:'city-athlete',name:'Renata',role:'Aluna da academia',color:'#b4a1c8',hair:'#814c35',cityActor:true,stations:['gym-strength','gym-cardio']}]
};
export const npcVisible=(s,n)=>n.student&&n.sceneArea?(!isAbsent(s,n.id)&&pupilScene(s,n.id)===n.sceneArea):n.cityActor?s.minutes>=(n.id==='city-trainer'||n.id==='city-athlete'?360:480)&&s.minutes<1260:isOnDuty(s,n.id);
// Scheduled actors waiting for a free spawn are not physically in the scene.
export const npcPresent=(s,n)=>npcVisible(s,n)&&n.wasVisible!==false;
export function createNPCs(s,world,findFree,existing=[]){
 let ids=STAFF.filter(a=>s.staff.includes(a.id)&&(world.area==='campus'||roleAreas[a.id]?.includes(world.area)));
 const schoolArea=['campus','classroom','lab','library','canteen','kitchen','arts','music'].includes(world.area),cityArea=['city','city-boutique','city-gym'].includes(world.area);
 let pupils=students.filter(a=>s.level>=a.level&&(schoolArea||cityArea)).map(a=>({...a,role:cityArea?'Aluno em passeio':'Aluno',student:true,sceneArea:world.area,cityActor:cityArea,cityLeisure:cityArea}));
 const city=CITY_ACTORS[world.area]||[];
 let origin=world.area==='campus'?(s.campus==='jardim'?{x:12,z:13}:{x:9.5,z:12}):world.area==='city'?{x:13,z:19.4}:{x:5,z:6.4};
 const occupied=[...existing,origin],result=[],solid=spatialCollision(world.blocks,world.bounds);
 for(const [i,a] of [...ids,...pupils,...city].entries()){if(existing.some(x=>x.id===a.id))continue;const angle=i*2.399,rad=.9+Math.sqrt(i)*.75,defaultPos={x:origin.x+Math.cos(angle)*rad,z:origin.z+Math.sin(angle)*rad};let anchor=defaultPos;if(a.student&&npcVisible(s,a)&&world.area==='campus'&&periodAt(s.minutes).id==='break'){const goal=recreationPlan({...a,home:defaultPos},s,world)[0]?.node;const stations=goal?.npcStations;if(stations?.length)anchor=stations[(i*3)%stations.length];else if(goal)anchor={x:goal.x+Math.cos(angle)*1.2,z:goal.z+Math.sin(angle)*1.2}}const preferred=findFree(anchor),pos=freeSpawn(world,preferred,occupied,solid);if(!pos)continue;if(!a.cityActor)npcStats(s,a.id);const n={...a,...pos,home:{...pos},wasVisible:npcVisible(s,a),angle:.6,walking:false,t:i*.7,offset:i,status:'Escolhendo tarefa',steps:[],path:[],wait:i*.17,phase:'choose',cargo:null,destination:null,stuck:0};occupied.push(n);result.push(n)}
 return result;
}
const task=(n,label,duration=2,activity=null)=>({node:n,label,duration,activity});
function pick(world,...ids){for(let id of ids){let n=world.nodes.find(n=>n.id===id);if(n&&n.kind!=='build')return n}return null}
export function mealServiceNode(s,w){const area=mealServiceArea(s),id=w.area==='campus'?area:area==='canteen'?'servebig':'serve';return w.nodes.find(n=>n.id===id&&(n.kind==='enter'||n.kind==='serve'))||null}
function plan(n,s,w){
 let trait=profile(s,n.id).personality,p=(...ids)=>pick(w,...ids),home=n.home,at=(node,label,duration)=>task(node||home,label,duration,n.student?null:n.id==='teaching'||n.id==='intern'?'read':n.id==='cleaning'?'clean':n.id==='kitchen'?'cook':n.id==='secretary'||n.id==='coordinator'||n.id==='deputy'?'write':'chat');
 let classNode=p('lesson','classroom','labwork','artwork','musicwork','organize','bookstock','servebig','exit'),rest=p('rest','sports','court','exit')||home;let period=periodAt(s.minutes).id,priority=n.student?'auto':personnel(s,n.id).priority;
 let supply=p('paper','woodstock','plastics','plastic','books','pantry'),food=p(ingredientSource(s),'cook'),kitchen=p('cook','kitchen','servebig','serve'),library=p('organize','library','books','bookstock','classroom'),admin=p('records','admin','classroom','lesson'),recycle=p('recycle'),service=mealServiceNode(s,w);
 // Assignments are a bias, not a replacement for the employee's occupation.
 if(n.student&&period==='class')return pupilClassPlan(n,s,w);
 if(n.student&&period==='break')return recreationPlan(n,s,w);
 if(n.student&&period==='lunch')return [task(service||rest,'Na fila da merenda',3,'chat'),task(service||rest,'Almoçando',5,'meal')];
 if(period==='arrival'||period==='departure'){if(n.student)return [at(p('exit','classroom')||home,period==='arrival'?'Chegando à escola':'Organizando a saída',3),at(classNode,'Guardando materiais',2)]}
 if(!n.student){let assignment=priority;if(assignment==='support'&&['intern','teaching','coordinator','secretary','deputy'].includes(n.id))return [at(classNode,'Apoiando atividades pedagógicas',4),at(library,'Conferindo materiais',3)];if(assignment==='care'&&['cleaning','inspector','intern','deputy'].includes(n.id))return [at(rest,'Cuidando da convivência',4),at(classNode,'Apoiando a comunidade',3)]}
 switch(n.id){
 case 'recycling':{let candidates=w.nodes.filter(a=>a.kind==='collect'&&['paper','plastic','wood','metal'].includes(a.item)&&resourceAvailable(s,a.item));let src=(priority==='support'?candidates.find(a=>a.item==='paper'):priority==='care'?candidates.find(a=>a.item==='plastic'):null)||candidates[(npcStats(s,n.id).tasks)%Math.max(1,candidates.length)]||supply;return src&&recycle?[{...at(src,'Recolhendo '+(src.label||'materiais'),1.8),cargo:src.item},at(recycle,'Entregando à cooperativa',2)]:[]}
 case 'cleaning':return [at(priority==='support'?classNode:p('paper','exit')||home,'Limpando o ambiente',3),at(rest,'Organizando área comum',3)];
 case 'kitchen':return [at(food||kitchen,'Buscando ingredientes',2),at(kitchen,priority==='support'?'Preparando merenda para as turmas':'Preparando merenda',priority==='care'?3:4),at(service||kitchen,'Organizando refeições prontas',2)];
 case 'intern':return [at(p('books','bookstock','paper','classroom'),'Buscando materiais',2),at(s.built.includes('library')?library:classNode,s.built.includes('library')?'Organizando e entregando livros':'Apoiando materiais da sala',3)];
 case 'teaching':return [at(classNode,'Preparando a aula',2),at(classNode,'Ensinando os alunos',6)];
 case 'secretary':return [at(admin,priority==='care'?'Atendendo famílias':'Conferindo matrículas',3),at(admin,'Organizando documentos',3)];
 case 'inspector':return [at(classNode,priority==='support'?'Apoiando entrada nas salas':'Acompanhando os alunos',2),at(rest,'Supervisionando o recreio',4)];
 case 'coordinator':return [at(classNode,'Acompanhando a aula',4),at(admin,'Planejando atividades',3)];
 case 'deputy':return [at(admin,'Organizando a escola',3),at(kitchen||classNode,'Supervisionando os setores',4)];
 default:if(n.student)return npcStats(s,n.id).tasks%2===0?[at(classNode,trait==='Curioso'?'Fazendo perguntas':'Estudando',trait==='Organizado'?4:5),at(s.built.includes('library')?library:classNode,trait==='Criativo'?'Criando um projeto':'Fazendo atividade',3)]:[at(classNode,'Resolvendo exercícios',4),at(s.built.includes('library')?library:classNode,'Revisando a atividade',2)];return [];
 }
}
function retry(n,label='Procurando outro caminho'){releaseDestination(n);n.path=[];n.steps=[];n.phase='choose';n.wait=.8+(n.offset%5)*.19;n.resting=false;n.need=null;n.cargo=null;n.walking=false;n.status=label}
function startStep(n,step,w,solid,neighbors){const path=reserveDestination(n,step.node,w,solid,neighbors);if(!path){retry(n,'Aguardando espaço livre');return}n.status='Indo: '+step.label.toLowerCase();n.step=step;n.phase='walk';n.path=path;n.walking=false;n.stuck=0}

function walkNPC(n,dt,solid,neighbors){
  while(n.path.length&&dist(n,n.path[0])<.018)n.path.shift();
  let q=n.path[0];if(!q){if(!n.destination||dist(n,n.destination)>.08){retry(n);return}n.phase='work';n.status=n.step.label;n.wait=n.step.duration;n.walking=false;let goal=n.step.node;if(dist(n,goal)>.001)n.angle=Math.atan2(goal.x-n.x,goal.z-n.z);return}
  let d=dist(n,q);
  let speed=n.student?1.85:2.2,amount=Math.min(d,speed*dt),next=crowdStep(n,q,amount,solid,neighbors),travel=dist(n,next),progress=d-dist(next,q);
  if(progress<.004)n.stuck=(n.stuck||0)+dt;else n.stuck=Math.max(0,(n.stuck||0)-dt*2);
  if(n.stuck>1.8){retry(n,'Liberando o corredor');return}
  if(travel>.001){n.angle=Math.atan2(next.x-n.x,next.z-n.z);n.gait=(n.gait||0)+travel;n.x=next.x;n.z=next.z}
  n.walking=travel>.002;return
 }
function tickCommercial(n,s,w,dt,solid,neighbors){
 if(!npcVisible(s,n)){releaseDestination(n);n.path=[];n.phase='choose';n.wait=0;n.walking=false;n.status='Estabelecimento fechado';return}
 if(n.wait>0){n.wait=Math.max(0,n.wait-dt);n.walking=false;return}
 if(n.phase==='walk'){walkNPC(n,dt,solid,neighbors);return}
 if(n.phase==='work'){releaseDestination(n);n.stationIndex=(n.stationIndex||0)+1;n.phase='choose';n.wait=1.2;return}
 const i=n.stationIndex||0;
 if(n.cityLeisure){const step=cityPupilPlan(n,w,i);if(step?.node)startStep(n,step,w,solid,neighbors);else n.wait=1;return}
 const node=pick(w,n.stations[i%n.stations.length]);if(!node){n.wait=1;return}
 const role=n.role,activity=role==='Atendente'||role==='Cliente'?'shop':role==='Instrutor'||role==='Aluna da academia'?'stretch':i%2?'chat':'read';
 startStep(n,task(node,role==='Atendente'?'Organizando a loja':role==='Instrutor'?'Orientando os exercícios':role==='Cliente'?'Escolhendo vestidos':role==='Aluna da academia'?'Fazendo exercícios':'Passeando pela cidade',5,activity),w,solid,neighbors);
}
export function tickNPC(n,s,w,dt,solid,onComplete=()=>{},neighbors=[]){
 if(n.student){const key=routineKey(s),scene=pupilScene(s,n.id);if(n.routineKey!==key||n.routineScene!==scene){releaseDestination(n);n.routineKey=key;n.routineScene=scene;n.recreationRound=0;n.steps=[];n.path=[];n.phase='choose';n.wait=0;n.resting=false;n.need=null;n.cargo=null;n.walking=false}}
 if(!npcVisible(s,n)){
  releaseDestination(n);n.steps=[];n.path=[];n.phase='choose';n.walking=false;n.wait=0;n.resting=false;n.need=null;n.cargo=null;n.wasVisible=false;
  n.status=n.student&&pupilScene(s,n.id)?'Em '+pupilSceneLabel(s,n.id):n.cityActor?'Estabelecimento fechado':isAbsent(s,n.id)?'Ausente hoje':'Fora do expediente';return
 }
 if(n.wasVisible===false){
  const goal=n.student&&w.area==='campus'&&periodAt(s.minutes).id==='break'?recreationPlan(n,s,w)[0]?.node:null,spots=goal?.npcStations;const anchor=spots?.length?spots[(n.offset*3)%spots.length]:n.home;const pos=freeSpawn(w,anchor,neighbors.filter(o=>o!==n),solid);if(!pos){n.walking=false;n.status='Aguardando espaço livre';return}
  n.x=pos.x;n.z=pos.z;n.prevX=pos.x;n.prevZ=pos.z;n.prevAngle=n.angle;n.prevGait=n.gait||0;n.wasVisible=true;
 }
 if(n.cityActor){tickCommercial(n,s,w,dt,solid,neighbors);return}
 let st=npcStats(s,n.id);needsTick(s,n.id,st);
 if(n.wait>0){n.wait=Math.max(0,n.wait-dt);n.walking=false;return}
 if(n.phase==='choose'){
  releaseDestination(n);
  if(periodAt(s.minutes).id==='closed'){n.steps=[];n.status='Descansando fora do expediente';n.walking=false;st.energy=Math.min(100,st.energy+4);n.wait=.5;return}
  if(routineCare(s,n.id,st,n.student))onComplete(n,0);if(st.morale<35){n.status='Precisa de incentivo';n.walking=false;n.phase='demotivated';return}
  const need=actionableNeed(s,n.id,st);
  if(need){n.steps=[];n.resting=true;n.need=need;const target=need==='meal'?mealServiceNode(s,w):need==='social'?pick(w,'rest','court','sports','exit'):pick(w,'rest','exit');startStep(n,task(target||n.home,need==='meal'?'Pausa para alimentação':need==='social'?'Conversando com colegas':'Descansando',need==='rest'?6:4,need==='meal'?'meal':need==='social'?'chat':'rest'),w,solid,neighbors);return}
  // The ledger still limits rewards to one per slot, but children keep performing visible activities.
  if(!n.student&&!n.steps.length){if(!workReady(s,n.id)){n.status='Organizando a próxima tarefa';n.wait=1.5;n.walking=false;return}const reason=staffBlockReason(s,n.id);if(reason){n.status=reason;n.wait=3;n.walking=false;return}}if(!n.steps.length)n.steps=plan(n,s,w);if(!n.steps.length){n.status='Aguardando tarefa';n.wait=3;return}
  startStep(n,n.steps.shift(),w,solid,neighbors);return
 }
 if(n.phase==='demotivated'){routineCare(s,n.id,st,n.student);if(st.morale>=35){n.phase='choose';n.status='Motivado!'}return}
 if(n.phase==='walk'){walkNPC(n,dt,solid,neighbors);return}
 if(n.phase==='work'){
  releaseDestination(n);
  if(n.step.cargo)n.cargo=n.step.cargo;
  const peer=neighbors.find(o=>o.id&&o.id!==n.id&&dist(n,o)<3)?.id;
  if(n.resting){const kind=n.need||'rest',result=completeNeed(s,n.id,st,kind,peer);if(result.done)onComplete(n,result.reward);n.need=null;n.resting=false;n.phase='choose';n.wait=result.done?.5:5;n.status=result.done?'Pausa concluída':kind==='meal'?'Aguardando merenda':'Aguardando próxima pausa';return}
  if(!n.steps.length){if(n.student){if(periodAt(s.minutes).id==='break'&&w.area==='campus')n.recreationRound=(n.recreationRound||0)+1;const result=finishPupilActivity(s,n.id,st,peer);if(result.done)onComplete(n,result.reward)}else{let value=scheduledWork(s,n.id,n.cargo);st.energy=Math.min(100,st.energy+personnel(s,n.id).training*3);if(value)recordAction(s,n.id);onComplete(n,value)}n.cargo=null;n.wait=1.5;n.status=(!n.student&&staffBlockReason(s,n.id))||'Tarefa concluída'}
  n.phase='choose';n.walking=false;
 }
}

// Run a fixed AI step. Newly admitted actors immediately reserve physical space
// for subsequent arrivals in the same tick; waiting actors remain invisible.
export function tickNPCGroup(actors,s,w,dt,solid,onComplete,player){
 const neighbors=actors.filter(n=>npcPresent(s,n));
 if(player)neighbors.push(player);
 for(const n of actors){
  n.prevX=n.x;n.prevZ=n.z;n.prevAngle=n.angle;n.prevGait=n.gait||0;
  tickNPC(n,s,w,dt,solid,onComplete,neighbors);
  if(npcPresent(s,n)&&!neighbors.includes(n))neighbors.push(n);
 }
}
