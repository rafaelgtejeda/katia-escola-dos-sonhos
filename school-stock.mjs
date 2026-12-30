import {missionEvent} from './mission-engine.mjs';
import {changeCash} from './management.mjs';
/** School inventory and project domain. Separate from the player's bag and isolated by campus. */
export const SUPPLIES=Object.freeze({
 food:{name:'Ingredientes',icon:'🥕',capacity:60,initial:12,daily:8,pack:6,price:18},
 meal:{name:'Refeições prontas',icon:'🍲',capacity:30,initial:0,daily:0},
 book:{name:'Livros para organizar',icon:'📚',capacity:40,initial:6,daily:3,pack:4,price:20},
 paper:{name:'Material pedagógico',icon:'📄',capacity:50,initial:12,daily:6,pack:5,price:15}
});
export const PROJECTS=Object.freeze([
 {id:'meals',name:'Cozinha em atividade',icon:'🍲',goal:8,reward:75,description:'Prepare 8 refeições na cozinha, com Kátia ou a merendeira.'},
 {id:'lessons',name:'Aprender brincando',icon:'📖',goal:8,reward:90,description:'Realize 8 aulas ou atividades pedagógicas.'},
 {id:'books',name:'Leitura que transforma',icon:'📚',goal:5,reward:65,description:'Organize 5 livros na biblioteca.'},
 {id:'care',name:'Escola acolhedora',icon:'🌱',goal:6,reward:60,description:'Realize 6 tarefas de cuidado, limpeza ou manutenção.'}
]);
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v,f=0)=>Number.isFinite(v)?Math.max(0,Math.floor(v)):f;
const clamp=(v,max)=>Math.max(0,Math.min(max,v));
function campusStock(s,id=s.campus){
 if(!obj(s.schoolStock))s.schoolStock={};
 if(!obj(s.schoolStock[id]))s.schoolStock[id]={items:Object.fromEntries(Object.entries(SUPPLIES).map(([k,v])=>[k,v.initial])),allocationDay:s.day,week:Math.floor((s.day-1)/7)+1,counters:{},claimed:[],deposited:0,purchased:0};
 const v=s.schoolStock[id];
 if(!obj(v.items))v.items={};
 for(const [key,info] of Object.entries(SUPPLIES))v.items[key]=clamp(integer(v.items[key]),info.capacity);
 v.allocationDay=Math.min(s.day,Math.max(1,integer(v.allocationDay,s.day)));
 if(v.allocationDay<s.day){
  const days=Math.min(7,s.day-v.allocationDay);
  for(const [key,info] of Object.entries(SUPPLIES))v.items[key]=Math.min(info.capacity,v.items[key]+days*info.daily);
  v.allocationDay=s.day;
 }
 const week=Math.floor((s.day-1)/7)+1;
 if(v.week!==week){v.week=week;v.counters={};v.claimed=[]}
 if(!obj(v.counters))v.counters={};
 for(const p of PROJECTS)v.counters[p.id]=integer(v.counters[p.id]);
 v.claimed=Array.isArray(v.claimed)?[...new Set(v.claimed.filter(id=>PROJECTS.some(p=>p.id===id)))]:[];
 v.deposited=integer(v.deposited);v.purchased=integer(v.purchased);
 return v;
}
export const schoolStock=s=>campusStock(s);
export function supplyNetwork(s){for(const id of s.unlockedCampuses||[s.campus])campusStock(s,id)}
export function depositSupply(s,key,quantity=1){
 const spec=Object.hasOwn(SUPPLIES,key)?SUPPLIES[key]:null;if(!spec)return 0;
 const v=schoolStock(s),n=Math.min(integer(quantity),integer(s[key]),spec.capacity-v.items[key]);if(!n)return 0;
 s[key]-=n;v.items[key]+=n;v.deposited+=n;return n;
}
export function withdrawSupply(s,key,quantity=1){
 const spec=Object.hasOwn(SUPPLIES,key)?SUPPLIES[key]:null;if(!spec)return 0;
 const v=schoolStock(s),occupied=['paper','plastic','food','meal','book','wood','metal'].reduce((a,k)=>a+integer(s[k]),0);
 const n=Math.min(integer(quantity),v.items[key],Math.max(0,integer(s.capacity)-occupied));if(!n)return 0;
 v.items[key]-=n;s[key]=integer(s[key])+n;if(key==='food')missionEvent(s,'harvest',n);return n;
}
export function orderSupply(s,key){
 const spec=Object.hasOwn(SUPPLIES,key)?SUPPLIES[key]:null;if(!spec?.pack||s.cash<spec.price)return false;
 const v=schoolStock(s);if(v.items[key]+spec.pack>spec.capacity)return false;
 changeCash(s,-spec.price,"supplies");v.items[key]+=spec.pack;v.purchased+=spec.price;return true;
}
export function recordSchoolActivity(s,id,count=1){
 const v=schoolStock(s);if(PROJECTS.some(p=>p.id===id))v.counters[id]+=integer(count);
}
export function schoolProjects(s){
 const v=schoolStock(s);return PROJECTS.map(p=>({...p,progress:Math.min(p.goal,v.counters[p.id]),claimed:v.claimed.includes(p.id)}));
}
export function claimProject(s,id,campus=s.campus){
 if(!s.unlockedCampuses?.includes(campus))return false;
 const v=campusStock(s,campus),p=PROJECTS.find(p=>p.id===id);
 if(!p||v.claimed.includes(id)||v.counters[id]<p.goal)return false;
 v.claimed.push(id);changeCash(s,p.reward,"rewards");s.xp+=12;return true;
}
export function staffBlockReason(s,id){
 const v=schoolStock(s).items;
 if(id==='kitchen')return v.food<2?'Sem ingredientes':v.meal>=SUPPLIES.meal.capacity?'Despensa de refeições cheia':null;
 if(id==='intern')return s.built.includes('library')?(v.book<1?'Sem livros para organizar':null):(v.paper<1?'Sem material pedagógico':null);
 if(id==='teaching')return v.paper<1?'Sem material pedagógico':null;
 return null;
}
// Only completed, supplied work produces rewards; no withdrawal from the player's bag.
export function produceStaffOutput(s,id){
 if(staffBlockReason(s,id))return false;
 const v=schoolStock(s).items;
 if(id==='kitchen'){const count=Math.min(2,Math.floor(v.food/2),SUPPLIES.meal.capacity-v.meal);v.food-=count*2;v.meal+=count;missionEvent(s,'cook',count);recordSchoolActivity(s,'meals',count)}
 if(id==='intern'){if(s.built.includes('library')){v.book--;s.organized++;recordSchoolActivity(s,'books')}else{v.paper--;s.lessons++;recordSchoolActivity(s,'lessons')}}
 if(id==='teaching'){v.paper--;s.lessons++;recordSchoolActivity(s,'lessons')}
 if(id==='coordinator'){s.lessons++;recordSchoolActivity(s,'lessons')}
 if(['cleaning','inspector','deputy'].includes(id)){recordSchoolActivity(s,'care');missionEvent(s,id==='cleaning'?'clean':'care');}
 return true;
}
export function serveSchoolMeal(s,person,stats,student){
 const v=schoolStock(s).items;if(v.meal<1||person.hunger<15)return false;
 v.meal--;person.hunger=Math.max(0,person.hunger-65);stats.energy=Math.min(100,stats.energy+25);
 if(student){s.served++;changeCash(s,12,"meals");s.xp+=2}
 return true;
}
