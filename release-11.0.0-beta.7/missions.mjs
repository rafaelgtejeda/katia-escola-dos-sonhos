import {recordExpansionActivity} from './expansion.mjs';
import {changeCash} from './management.mjs';
// Mission orchestration: one source for progress, claim eligibility and next-step guidance.
import {QUESTS,UPGRADES,total,recyclingValue,ingredientSource,mealServiceArea} from './model.mjs';
import {weekly,claimWeekly,roomRank,recordAction} from './school.mjs';
import {eventProgress,claimEvent,calendar} from './life.mjs';
import {claimProject,schoolProjects,recordSchoolActivity,PROJECTS} from './school-stock.mjs';
import {loveStatus} from './romance.mjs';
const route=(label,action,detail)=>({label,action,detail});
export const DAILY_GOAL=15,DAILY_REWARD=40;
export function dailyStatus(s){
 const d=s.daily;
 if(!d||d.day!==s.day||!Number.isFinite(d.base)||d.base<0||d.base>s.collected||!Number.isFinite(d.goal)||d.goal<1)s.daily={day:s.day,base:s.collected,goal:DAILY_GOAL,claimed:false};
 return {...s.daily,reward:DAILY_REWARD,progress:Math.min(s.daily.goal,Math.max(0,s.collected-s.daily.base))};
}
export function claimDaily(s){
 const d=dailyStatus(s);if(d.claimed||d.progress<d.goal)return false;s.daily.claimed=true;changeCash(s,d.reward,"rewards");return true;
}
export const eventGoal=e=>({lessons:'Realize '+e.goal+' atividades escolares.',served:'Distribua '+e.goal+' refeições.',sold:'Recicle '+e.goal+' materiais.',organized:'Organize '+e.goal+' livros.',collected:'Colete '+e.goal+' materiais.'})[e.key]||'Conclua o objetivo do evento.';
// At midnight, grant completed rewards which would otherwise be reset. Unfinished goals still expire.
export function settleExpiringRewards(s){
 let amount=0,claims=0;
 const award=(fn)=>{const before=s.cash;if(fn()){amount+=s.cash-before;claims++}};
 award(()=>claimDaily(s));award(()=>claimEvent(s));
 if(s.day%7===0){award(()=>claimWeekly(s));for(const campus of s.unlockedCampuses)for(const p of PROJECTS)award(()=>claimProject(s,p.id,campus))}
 return {amount,claims};
}
export function recordLesson(s,area,node,now=Date.now()){
 if(node?.kind!=='lesson'||!Number.isFinite(now))return 0;
 if(Number.isFinite(s.lessonReadyAt)&&s.lessonReadyAt>now&&s.lessonReadyAt-now<=5000)return 0;
 s.lessonReadyAt=now+5000/loveStatus(s,now).multiplier;s.lessons++;
 recordSchoolActivity(s,'lessons');recordExpansionActivity(s,area);recordAction(s,'lesson');s.xp+=7;
 const reward=(node.bonus||10)+roomRank(s,area)*2+(calendar(s).name==='Feira de ciências'?5:0);
 changeCash(s,reward,"lessons");return reward;
}
const buildIn=(s,id)=>s.unlockedCampuses.find(c=>(c===s.campus?s.built:s.campusData[c]?.built||[]).includes(id));
function buildGuide(s,id){
 const spec=UPGRADES.find(u=>u.id===id);
 if(s.cash<spec.cost)return total(s)>=s.capacity?fullGuide(s):recyclingValue(s)?route('Ir à cooperativa','gotoRecycle','Recicle os materiais da mochila para conseguir a verba.'):route('Coletar papel','gotoCollect','Você precisa de '+(spec.cost-s.cash)+' de verba. Colete e recicle materiais.');
 return route('Construir '+spec.name,'missionBuild:'+id,'Custa '+spec.cost+' de verba.');
}
const fullGuide=(s,needed=1)=>recyclingValue(s)?route('Ir à cooperativa','gotoRecycle','Libere espaço para continuar: recicle os materiais da mochila.'):route('Abrir mochila','bag','Libere '+Math.max(1,needed-(s.capacity-total(s)))+' espaço(s) guardando, usando ou descartando itens.');
export function missionGuide(s){
 if(!QUESTS[s.quest])return route('Metas de evolução','career','A campanha foi concluída. Continue desenvolvendo a rede.');
 if(s.quest===0||s.quest===1){
  if(s.quest===1&&recyclingValue(s))return route('Ir à cooperativa','gotoRecycle','Troque os recicláveis por verba e progresso.');
  return total(s)>=s.capacity?fullGuide(s):route('Coletar papel','gotoCollect','Toque no ponto de papel para coletar materiais.');
 }
 if(s.quest===2)return buildGuide(s,'library');
 if(s.quest===3)return buildGuide(s,'garden');
 if(s.quest===4){
  if(s.meal>0)return route('Distribuir refeição','gotoServe','Leve as refeições prontas ao '+(mealServiceArea(s)==='canteen'?'refeitório.':'balcão da cozinha.'));
  if(s.food>=2)return route('Preparar merenda','gotoKitchen','Use dois ingredientes para preparar uma refeição.');
  if(s.capacity-total(s)<2-s.food)return fullGuide(s,2-s.food);
  return route(ingredientSource(s)==='garden'?'Colher ingredientes':'Receber ingredientes','gotoIngredients','Pegue dois ingredientes; depois prepare a merenda na cozinha.');
 }
 if(s.quest===5){
  const campus=buildIn(s,'library');
  if(!campus)return buildGuide(s,'library');
  if(!s.built.includes('library'))return route('Visitar biblioteca','campus:'+campus,'A biblioteca construída está em outro campus.');
  if(s.book>0)return route('Organizar livros','gotoLibrary','Use os livros que já estão na mochila.');
  return total(s)>=s.capacity?fullGuide(s):route('Recolher livros','gotoBooks','Recolha os livros na estante da biblioteca.');
 }
 if(s.quest===6){
  const campuses=[...s.unlockedCampuses].sort((a,b)=>(b===s.campus?s.built:(s.campusData[b]?.built||[])).length-(a===s.campus?s.built:(s.campusData[a]?.built||[])).length);
  if(campuses[0]!==s.campus)return route('Visitar campus','campus:'+campuses[0],'Conclua as cinco construções na mesma escola.');
  const missing=UPGRADES.find(u=>!s.built.includes(u.id));if(missing)return buildGuide(s,missing.id);
 }
 return route('Organizar aula','gotoClass','Faça uma atividade pedagógica na sala de aula ou em outro espaço desbloqueado.');
}
