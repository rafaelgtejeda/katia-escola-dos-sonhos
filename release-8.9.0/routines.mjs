import {hasExpansionRoom} from './expansion.mjs';
// Shared, clock-driven pupil activities and needs. No dependence on rendering or scene.
import {periodAt,recordAction} from './school.mjs';
import {profile,isOnDuty,socialActivity} from './life.mjs';
import {serveSchoolMeal,staffBlockReason,schoolStock} from './school-stock.mjs';
const time=s=>s.day*1440+s.minutes;
const DAY_PERIOD_KEY=s=>s.day+':'+(periodAt(s.minutes).start??-1);
export const routineKey=s=>DAY_PERIOD_KEY(s);
const pupilKey=s=>routineKey(s)+':'+Math.floor(s.minutes/45);
function ledger(s,key){if(!s[key]||typeof s[key]!=='object'||Array.isArray(s[key]))s[key]={};return s[key]}
export function pupilReady(s,id){return id.startsWith('student')&&isOnDuty(s,id)&&ledger(s,'pupilActivity')[id]!==pupilKey(s)}
export function careNeed(s,id,stats){
 const p=profile(s,id);
 if(p.hunger>(p.personality==='Tranquilo'?85:75)&&!(id==='kitchen'&&!staffBlockReason(s,id)))return 'meal';
 if(p.social<(p.personality==='Comunicativo'?35:p.personality==='Reservado'?12:22))return 'social';
 if(stats.energy<30)return 'rest';
 return null;
}
// A missing meal must not freeze the whole school. Keep hunger visible in People,
// but let people perform other activities and retry when stock becomes available.
export function actionableNeed(s,id,stats){
 const p=profile(s,id),slots=ledger(s,'needActivity'),slot=Math.floor(time(s)/45);
 const available=kind=>slots[id+':'+kind]!==slot;
 if(careNeed(s,id,stats)==='meal'&&available('meal')&&schoolStock(s).items.meal>0&&(!id.startsWith('student')||periodAt(s.minutes).id!=='lunch'||ledger(s,'pupilLunch')[id]!==routineKey(s)))return 'meal';
 if(p.social<(p.personality==='Comunicativo'?35:p.personality==='Reservado'?12:22)&&available('social'))return 'social';
 if(stats.energy<30&&available('rest'))return 'rest';
 return null;
}
const eligiblePeer=(s,id,peer)=>peer&&peer!==id&&isOnDuty(s,peer)?peer:null;
export function completeNeed(s,id,stats,kind,peer=null){
 if(!isOnDuty(s,id)||!['meal','rest','social'].includes(kind))return {done:false,reward:0};
 const key=id+':'+kind,slots=ledger(s,'needActivity'),slot=Math.floor(time(s)/45);
 if(slots[key]===slot)return {done:false,reward:0};
 const p=profile(s,id),student=id.startsWith('student');
 if(kind==='meal'&&student&&periodAt(s.minutes).id==='lunch'&&ledger(s,'pupilLunch')[id]===routineKey(s))return {done:false,reward:0};
 if(kind==='meal'&&!serveSchoolMeal(s,p,stats,student))return {done:false,reward:0};
 if(kind==='social')socialActivity(s,id,eligiblePeer(s,id,peer));
 if(kind==='rest')stats.energy=Math.min(100,stats.energy+55);
 if(kind==='meal'){stats.morale=Math.min(100,stats.morale+4);if(student&&periodAt(s.minutes).id==='lunch')ledger(s,'pupilLunch')[id]=routineKey(s)}
 if(kind==='social')stats.morale=Math.min(100,stats.morale+4);
 slots[key]=slot;
 return {done:true,reward:kind==='meal'&&student?12:0};
}
export function finishPupilActivity(s,id,stats,peer=null){
 if(!pupilReady(s,id))return {done:false,reward:0};
 const period=periodAt(s.minutes).id;
 if(period==='closed')return {done:false,reward:0};
 ledger(s,'pupilActivity')[id]=pupilKey(s);stats.tasks++;
 let reward=0;
 if(period==='class'){
  stats.energy=Math.max(0,stats.energy-13);stats.morale=Math.max(0,stats.morale-5);
  stats.learning=Math.min(100,stats.learning+4);recordAction(s,'student');
 }else{
  if(period==='lunch'&&ledger(s,'pupilLunch')[id]!==routineKey(s)){
   const meal=completeNeed(s,id,stats,'meal');reward=meal.reward;
  }
  stats.energy=Math.min(100,stats.energy+(period==='break'?18:8));
  stats.morale=Math.min(100,stats.morale+3);
  socialActivity(s,id,eligiblePeer(s,id,peer));recordAction(s,'studentRest');
 }
 return {done:true,reward};
}
// Deterministic variety without random teleportation or extra load.
export function pupilSubject(s,id){
 const period=periodAt(s.minutes);
 if(period.id!=='class')return null;
 const index=Number(id.replace('student',''))||1;
 const options=[{area:'classroom',label:'Estudando na turma'},{area:'classroom',label:'Resolvendo exercícios'}];
 if(s.built.includes('library'))options.push({area:'library',label:'Lendo e pesquisando'});
 if(s.built.includes('lab'))options.push({area:'lab',label:'Explorando tecnologia'});
 if(hasExpansionRoom(s,'arts'))options.push({area:'arts',label:'Criando arte'});
 if(hasExpansionRoom(s,'music'))options.push({area:'music',label:'Praticando música'});
 return options[(s.day+Math.floor(period.start/60)+index)%options.length];
}
export function routineLocation(s,id){
 const period=periodAt(s.minutes).id;
 if(id.startsWith('student')){
  if(period==='lunch')return s.built.includes('canteen')?'Refeitório':'Cozinha';
  if(period==='break')return 'Pátio e recreio';
  if(period==='class'){const area=pupilSubject(s,id)?.area;return ({library:'Biblioteca',lab:'Laboratório',classroom:'Sala de aula',arts:'Sala de artes',music:'Sala de música'})[area]||'Sala de aula'}
  return 'Entrada e corredores';
 }
 return ({recycling:'Cooperativa e pátio',cleaning:'Ambientes comuns',kitchen:'Cozinha e merenda',intern:s.built.includes('library')?'Biblioteca':'Sala de aula',teaching:'Sala de aula',secretary:'Secretaria',inspector:'Pátio e corredores',coordinator:'Salas de aula',deputy:'Setores da escola'})[id]||'Escola';
}
