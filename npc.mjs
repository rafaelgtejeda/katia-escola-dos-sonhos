import {routineKey,pupilReady,actionableNeed,completeNeed,finishPupilActivity,pupilSubject} from './routines.mjs';
import {workReady,scheduledWork,routineCare} from './work-cycle.mjs';
import {staffBlockReason,serveSchoolMeal} from './school-stock.mjs';
import {profile,isOnDuty,isAbsent,needsTick,socialActivity} from './life.mjs';
import {periodAt,personnel,recordAction} from './school.mjs';
import {route} from './engine.mjs';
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
export function createNPCs(s,world,findFree){
 let ids=STAFF.filter(a=>s.staff.includes(a.id)&&(world.area==='campus'||roleAreas[a.id]?.includes(world.area)));
 let pupils=students.filter(a=>s.level>=a.level&&(world.area==='campus'||['classroom','lab','library','canteen','arts','music'].includes(world.area))).map(a=>({...a,role:'Aluno',student:true}));
 let origin=world.area==='campus'?(s.campus==='jardim'?{x:12,z:13}:{x:9.5,z:12}):{x:5,z:6.4};
 return [...ids,...pupils].map((a,i)=>{let angle=i*2.399,rad=.6+Math.sqrt(i)*.75,pos=findFree({x:origin.x+Math.cos(angle)*rad,z:origin.z+Math.sin(angle)*rad});npcStats(s,a.id);return {...a,...pos,home:{...pos},angle:.6,walking:false,t:i*.7,offset:i,status:'Escolhendo tarefa',steps:[],path:[],wait:i*.15,phase:'choose',cargo:null}});
}
const task=(n,label,duration=2)=>({node:n,label,duration});
function pick(world,...ids){for(let id of ids){let n=world.nodes.find(n=>n.id===id);if(n&&n.kind!=='build')return n}return null}
export function mealServiceNode(s,w){const area=mealServiceArea(s),id=w.area==='campus'?area:area==='canteen'?'servebig':'serve';return w.nodes.find(n=>n.id===id&&(n.kind==='enter'||n.kind==='serve'))||null}
function plan(n,s,w){
 let trait=profile(s,n.id).personality,p=(...ids)=>pick(w,...ids),home=n.home,at=(node,label,duration)=>task(node||home,label,duration);
 let classNode=p('lesson','classroom','labwork','artwork','musicwork','organize','bookstock','servebig','exit'),rest=p('rest','sports','court','exit')||home;let period=periodAt(s.minutes).id,priority=n.student?'auto':personnel(s,n.id).priority;
 let supply=p('paper','woodstock','plastics','plastic','books','pantry'),food=p(ingredientSource(s),'cook'),kitchen=p('cook','kitchen','servebig','serve'),library=p('organize','library','books','bookstock','classroom'),admin=p('records','admin','classroom','lesson'),recycle=p('recycle'),service=mealServiceNode(s,w);
 // Assignments are a bias, not a replacement for the employee's occupation.
 if(n.student&&period==='class'){let subject=pupilSubject(s,n.id),target=subject?.area==='library'?p('organize','bookstock','library'):subject?.area==='lab'?p('labwork','lab'):subject?.area==='arts'?p('artwork','arts'):subject?.area==='music'?p('musicwork','music'):classNode;return [at(target||classNode,subject?.label||'Estudando',5),at(target||classNode,'Revisando a atividade',3)]}
 if(n.student&&period==='break')return [at(p('sports','court','rest','exit')||rest,'Brincando no recreio',4),at(rest,'Conversando com colegas',3)];
 if(n.student&&period==='lunch')return [at(service||rest,'Na fila da merenda',3),at(service||rest,'Almoçando',4)];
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
function startStep(n,step,w,solid){let goal=step.node;let a=n.offset*2.399,offset=n.offset?Math.min(1.25,.45+Math.sqrt(n.offset)*.24):0,alt={x:goal.x+Math.cos(a)*offset,z:goal.z+Math.sin(a)*offset};if(!solid(alt.x,alt.z,.2))goal=alt;n.status='Indo: '+step.label.toLowerCase();n.step=step;n.phase='walk';n.path=route(n,goal,(x,z)=>solid(x,z,.17),w.bounds,.45);if(!n.path.length&&dist(n,goal)>.85){n.wait=2;n.phase='choose';n.steps=[];n.resting=false;n.need=null;n.cargo=null;n.status='Procurando outro caminho';return}n.walking=false}
export function tickNPC(n,s,w,dt,solid,onComplete=()=>{},neighbors=[]){
 let st=npcStats(s,n.id);needsTick(s,n.id,st);if(!isOnDuty(s,n.id)){n.steps=[];n.path=[];n.phase='choose';n.walking=false;n.wait=0;n.resting=false;n.need=null;n.cargo=null;n.status=isAbsent(s,n.id)?'Ausente hoje':'Fora do expediente';return}if(n.student){const key=routineKey(s);if(n.routineKey!==key){n.routineKey=key;n.steps=[];n.path=[];n.phase='choose';n.wait=0;n.resting=false;n.need=null;n.cargo=null;n.walking=false}}
 if(n.wait>0){n.wait=Math.max(0,n.wait-dt);n.walking=false;return}
 if(n.phase==='choose'){
  if(periodAt(s.minutes).id==='closed'){n.steps=[];n.status='Descansando fora do expediente';n.walking=false;st.energy=Math.min(100,st.energy+4);n.wait=.5;return}
  if(routineCare(s,n.id,st,n.student))onComplete(n,0);if(st.morale<35){n.status='Precisa de incentivo';n.walking=false;n.phase='demotivated';return}
  const need=actionableNeed(s,n.id,st);
  if(need){n.steps=[];n.resting=true;n.need=need;const target=need==='meal'?mealServiceNode(s,w):need==='social'?pick(w,'rest','court','sports','exit'):pick(w,'rest','exit');startStep(n,task(target||n.home,need==='meal'?'Pausa para alimentação':need==='social'?'Conversando com colegas':'Descansando',need==='rest'?6:4),w,solid);return}
  if(n.student&&!n.steps.length&&!pupilReady(s,n.id)){n.status=periodAt(s.minutes).id==='class'?'Acompanhando a turma':'Aguardando próxima atividade';n.wait=1.5;n.walking=false;return}
  if(!n.student&&!n.steps.length){if(!workReady(s,n.id)){n.status='Organizando a próxima tarefa';n.wait=1.5;n.walking=false;return}const reason=staffBlockReason(s,n.id);if(reason){n.status=reason;n.wait=3;n.walking=false;return}}if(!n.steps.length)n.steps=plan(n,s,w);if(!n.steps.length){n.status='Aguardando tarefa';n.wait=3;return}
  startStep(n,n.steps.shift(),w,solid);return
 }
 if(n.phase==='demotivated'){routineCare(s,n.id,st,n.student);if(st.morale>=35){n.phase='choose';n.status='Motivado!'}return}
 if(n.phase==='walk'){
  let q=n.path[0];if(!q){n.phase='work';n.status=n.step.label;n.wait=n.step.duration;n.walking=false;return}
  let d=dist(n,q);if(d<.018){n.x=q.x;n.z=q.z;n.path.shift();return}
  let speed=n.student?1.6:2.2,step=Math.min(d,speed*dt),dx=(q.x-n.x)/d,dz=(q.z-n.z)/d,nx=n.x+dx*step,nz=n.z+dz*step;
  // Soft steering around people in shared corridors. Statically blocked geometry always wins.
  for(let other of neighbors){if(other===n)continue;let dx0=nx-other.x,dz0=nz-other.z,gap=Math.hypot(dx0,dz0);if(gap<.50&&gap>.001){let push=Math.min(.55-gap,dt*1.8);let ax=nx+dx0/gap*push,az=nz+dz0/gap*push;if(!solid(ax,az,.17)){nx=ax;nz=az}}}
  if(solid(nx,nz,.145)){n.path=[];n.steps=[];n.phase='choose';n.wait=1;n.resting=false;n.need=null;n.cargo=null;n.walking=false;n.status='Recalculando rota';return}
  let travel=Math.hypot(nx-n.x,nz-n.z);n.gait=(n.gait||0)+travel;n.x=nx;n.z=nz;n.angle=Math.atan2(dx,dz);n.walking=travel>.002;return
 }
 if(n.phase==='work'){
  if(n.step.cargo)n.cargo=n.step.cargo;
  const peer=neighbors.find(o=>o.id&&o.id!==n.id&&dist(n,o)<3)?.id;
  if(n.resting){const kind=n.need||'rest',result=completeNeed(s,n.id,st,kind,peer);if(result.done)onComplete(n,result.reward);n.need=null;n.resting=false;n.phase='choose';n.wait=result.done?.5:5;n.status=result.done?'Pausa concluída':kind==='meal'?'Aguardando merenda':'Aguardando próxima pausa';return}
  if(!n.steps.length){if(n.student){const result=finishPupilActivity(s,n.id,st,peer);if(result.done)onComplete(n,result.reward)}else{let value=scheduledWork(s,n.id,n.cargo);st.energy=Math.min(100,st.energy+personnel(s,n.id).training*3);if(value)recordAction(s,n.id);onComplete(n,value)}n.cargo=null;n.wait=1.5;n.status=(!n.student&&staffBlockReason(s,n.id))||'Tarefa concluída'}
  n.phase='choose';n.walking=false;
 }
}
