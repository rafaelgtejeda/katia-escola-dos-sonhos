import {changeCash} from './management.mjs';
// Optional permanent network goals, available after the main campaign. Existing lifetime totals count.
import {QUESTS,campusBuildings} from './model.mjs';
import {missionGuide} from './missions.mjs';
export const CAREER=Object.freeze([
 {id:'recycling100',title:'Escola sustentável',icon:'♻️',goal:100,reward:100,value:s=>s.sold,unit:'materiais reciclados',action:'gotoRecycle'},
 {id:'meals50',title:'Merenda para todos',icon:'🍲',goal:50,reward:140,value:s=>s.served,unit:'refeições distribuídas',action:'gotoServe'},
 {id:'books30',title:'Rede de leitores',icon:'📚',goal:30,reward:140,value:s=>s.organized,unit:'livros organizados',action:'gotoLibrary'},
 {id:'lessons40',title:'Aprendizagem contínua',icon:'📖',goal:40,reward:180,value:s=>s.lessons,unit:'atividades escolares',action:'gotoClass'},
 {id:'campuses2',title:'Escola que cresce',icon:'🏫',goal:2,reward:180,value:s=>s.unlockedCampuses.length,unit:'campi desbloqueados',action:'network'},
 {id:'buildings10',title:'Rede dos sonhos',icon:'🏆',goal:10,reward:250,value:campusBuildings,unit:'espaços construídos',action:'network'},
 {id:'team9',title:'Equipe completa',icon:'🤝',goal:9,reward:220,value:s=>s.staff.length,unit:'funcionários contratados',action:'staff'},
 {id:'recycling300',title:'Comunidade sustentável',icon:'🌎',goal:300,reward:250,value:s=>s.sold,unit:'materiais reciclados',action:'gotoRecycle'},
 {id:'lessons100',title:'Educação transformadora',icon:'⭐',goal:100,reward:320,value:s=>s.lessons,unit:'atividades escolares',action:'gotoClass'},
]);
export function careerStatus(s){
 const claims=Array.isArray(s.careerClaims)?s.careerClaims:[];
 s.careerClaims=[...new Set(claims.filter(id=>CAREER.some(g=>g.id===id)))];
 return CAREER.map(g=>({...g,action:({gotoRecycle:()=>missionGuide({...s,quest:1}).action,gotoServe:()=>missionGuide({...s,quest:4}).action,gotoLibrary:()=>missionGuide({...s,quest:5}).action}[g.action]?.()||g.action),progress:Math.min(g.goal,Math.max(0,Number(g.value(s))||0)),claimed:s.careerClaims.includes(g.id)}));
}
export function claimCareer(s,id){
 if(s.quest<QUESTS.length)return false;
 const goal=careerStatus(s).find(g=>g.id===id);
 if(!goal||goal.claimed||goal.progress<goal.goal)return false;
 s.careerClaims.push(id);changeCash(s,goal.reward,"rewards");s.xp+=15;return true;
}
