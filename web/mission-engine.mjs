import {cityState,personalMissionReward,personalClaimed} from './city.mjs';
import {changeCash} from './management.mjs';
import {relationshipStatus} from './romance.mjs';
// Mission Engine: deterministic, bounded, serializable, no DOM or frame-loop work.
// Existing quests, calendar and weekly challenges retain their original rewards.
import {isAbsent,isOnDuty} from './life.mjs';
import {weatherAt,personnel} from './school.mjs';
const n=v=>Number.isFinite(v)?Math.max(0,Math.floor(v)):0;
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const limit=(v,max)=>Math.min(max,n(v));
const roles={sold:['recycling'],collected:['recycling'],served:['kitchen'],cook:['kitchen'],harvest:[],organized:['intern'],lessons:['teaching','coordinator'],clean:['cleaning'],care:['inspector','deputy']};
const totalBuildings=s=>Object.keys(s.campusData||{}).filter(k=>k!==s.campus).reduce((a,k)=>a+(s.campusData[k]?.built?.length||0),s.built.length);
const hasBuilding=(s,id)=>s.built.includes(id)||Object.values(s.campusData||{}).some(c=>c?.built?.includes(id));
export const SEASONS=[
 ['O início de um sonho','Cada material coletado ajuda a escola a nascer.',[['collected',10,'Recolher materiais'],['sold',8,'Reciclar materiais']]],
 ['Uma escola em transformação','Abra espaços para aprender e crescer.',[['library',1,'Construir biblioteca'],['garden',1,'Construir horta'],['served',3,'Servir refeições']]],
 ['Crescendo juntos','Uma equipe unida faz a diferença.',[['staff',2,'Contratar funcionários'],['organized',5,'Organizar livros'],['lessons',5,'Realizar aulas']]],
 ['Desafios de DobraCity','Cuide do patrimônio e da comunidade.',[['buildings',3,'Construir espaços'],['care',3,'Acolher pessoas'],['maintenance',1,'Realizar manutenção']]],
 ['A melhor escola da cidade','Mais oportunidades para todos.',[['buildings',5,'Construir espaços'],['served',20,'Servir refeições'],['learning',65,'Aprendizagem da escola']]],
 ['Uma escola de referência','Expanda a rede e fortaleça o trabalho coletivo.',[['campuses',2,'Desbloquear campus'],['eventCount',2,'Concluir eventos do calendário'],['staff',4,'Contratar funcionários']]],
 ['O legado de Kátia','Deixe uma escola sustentável, acolhedora e feliz.',[['buildings',8,'Construir espaços na rede'],['lessons',35,'Realizar aulas'],['satisfaction',85,'Satisfação escolar'],['care',10,'Acolher pessoas']]]
];
const COUNTERS=['harvest','cook','care','maintenance','romance','clean','rainCare','community'];
export function missionState(s){
 const raw=obj(s.missions);if(raw.schema===1&&Array.isArray(raw.active)&&Array.isArray(raw.history)&&raw.counters&&Array.isArray(raw.seasons))return raw;
 return s.missions={schema:1,counters:{},active:[],history:[],seasons:[],day:0,bonus:0,boostUntil:0,pinned:'',generated:[],lastRomanceDay:0};
}
// On restore accept only data, discard malformed/untrusted mission definitions.
export function sanitizeMissions(s){
 let r=obj(s.missions),m={schema:1,counters:{},active:[],history:[],seasons:[],day:limit(r.day,n(s.day)),bonus:limit(r.bonus,1000000),boostUntil:limit(r.boostUntil,n(s.day)*1440+n(s.minutes)+120),lastRomanceDay:limit(r.lastRomanceDay,n(s.day)),pinned:typeof r.pinned==='string'?r.pinned.slice(0,100):'',generated:[]};
 for(const k of COUNTERS)m.counters[k]=limit(r.counters?.[k],10000000);
 m.seasons=[...new Set((Array.isArray(r.seasons)?r.seasons:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<SEASONS.length))].sort((a,b)=>a-b).filter((v,i)=>v===i);
 const validId=v=>typeof v==='string'&&/^[a-z0-9:-]{1,90}$/.test(v);
 m.generated=[...new Set((Array.isArray(r.generated)?r.generated:[]).filter(validId))].slice(-40);
 m.history=(Array.isArray(r.history)?r.history:[]).filter(h=>h&&validId(h.id)&&['claimed','expired'].includes(h.status)).slice(-80).map(h=>({id:h.id,status:h.status,day:limit(h.day,n(s.day)),season:Number.isInteger(h.season)?limit(h.season,6):null}));
 const defs=templates(s);for(const a of (Array.isArray(r.active)?r.active:[]).slice(0,16)){let d=defs.find(d=>d.id===a?.id);if(!d||d.personal&&personalClaimed(s,d.id)||m.active.some(x=>x.id===d.id)||m.history.some(h=>h.id===d.id&&h.status==='claimed'))continue;m.active.push({id:d.id,base:d.steps.map((_,i)=>limit(a.base?.[i],10000000)),goals:d.steps.map((x,i)=>Math.max(1,Math.min(x[1]*3,n(a.goals?.[i])||x[1]))),reward:Math.max(1,Math.min(d.reward*3,n(a.reward)||d.reward)),worker:d.steps.some(x=>roles[x[0]]?.includes(a.worker))&&s.staff.includes(a.worker)?a.worker:null,workerBase:limit(a.workerBase,10000000)})}
 s.missions=m;return m;
}
export function missionEvent(s,key,amount=1){if(!COUNTERS.includes(key))return;let m=missionState(s);m.counters[key]=n(m.counters[key])+n(amount)}
export function metric(s,key){
 const m=missionState(s);
 if(key==='romance')return Math.max(n(m.counters.romance),relationshipStatus(s).meetings);
 if(COUNTERS.includes(key))return n(m.counters[key]);
 if(key==='city:places')return cityState(s).places.length;
 if(key.startsWith('city:'))return n(cityState(s)[key.slice(5)]);
 if(['library','garden'].includes(key))return +hasBuilding(s,key);
 if(key==='buildings')return totalBuildings(s);
 if(key==='staff')return s.staff.length;
 if(key==='campuses')return s.unlockedCampuses.length;
 if(key==='eventCount')return n(s.life?.eventCount);
 if(key==='learning'||key==='satisfaction'||key==='cleanliness'||key==='condition')return n(s.operations?.[key]??({learning:55,satisfaction:80,cleanliness:90,condition:90}[key]));
 if(key.startsWith('cover:'))return +!isAbsent(s,key.slice(6));
 return n(s[key]);
}
const step=(key,goal,label,absolute=false)=>[key,goal,label,absolute];
function templates(s){
 let day=s.day,level=s.level,scale=Math.min(3,1+Math.floor(level/6)),d=(key,title,desc,steps,reward,category='Diária',target='map',priority=1)=>({id:key+':'+day,title,desc,steps,reward,category,target,priority});
 const defs=[
 d('recycle','Pátio sustentável','Recolha materiais e leve-os à cooperativa.',[step('collected',4*scale,'Recolher materiais'),step('sold',4*scale,'Reciclar materiais')],25*scale,'Diária','gotoRecycle'),
 d('lesson','Uma aula que transforma','Faça atividades pedagógicas nas salas.',[step('lessons',2*scale,'Realizar atividades')],30*scale,'Diária','gotoClass'),
 d('meal','Merenda para todos','Use a horta ou a despensa, prepare e sirva a merenda.',[step('harvest',2*scale,'Obter ingredientes'),step('cook',scale,'Preparar refeições'),step('served',scale,'Servir refeições')],35*scale,'Diária','gotoKitchen'),
 d('library','Leitura que aproxima','Organize os livros recebidos na biblioteca.',[step('organized',2*scale,'Organizar livros')],28*scale,'Diária','gotoLibrary'),
 d('rain','Pátio protegido','A chuva pede cuidado: faça manutenção preventiva ou uma ronda pelo pátio.',[step('rainCare',1,'Realizar ronda ou manutenção')],25,'Emergencial','school',4),
 d('repair','Cuidar do que é nosso','Recupere a conservação com manutenção preventiva.',[step('condition',80,'Conservação de pelo menos 80%',true)],30,'Emergencial','school',5),
 d('supply','Despensa vazia','Reponha ingredientes para a merenda.',[step('harvest',4,'Coletar ingredientes')],20,'Emergencial','gotoKitchen',4),
 d('welcome','Ninguém fica para trás','Escute, alimente ou conceda descanso a alguém.',[step('care',2,'Acolher pessoas')],28,'Comunidade','staff',3),
 d('community','Um dia em comunidade','Organize atividades com os alunos no campus ou nas salas.',[step('lessons',3,'Realizar atividades')],38,'Comunidade','gotoClass',2),
 {...d('special','Dia de celebração','Ajude a comunidade: escolha entre atividades pedagógicas ou acolhimento.',[step('lessons',3,'Realizar atividades'),step('care',2,'Acolher pessoas')],40,'Especial','gotoClass',3),any:true},
 {...d('secret','Laços que inspiram','Três encontros de carinho revelam esta conquista.',[step('romance',3,'Momentos juntos',true)],75,'Secreta','gotoRomance',2),id:'secret:heart'},
 d('romance','Um momento para nós','Visite Rafael no banco do casal e recupere o ritmo da Kátia.',[step('romance',1,'Encontrar Rafael')],15,'Afetiva','gotoRomance',2),
 {...d('city','Um passeio em TaquaCity','Conheça a nova praça e o comércio da cidade.',[step('city:visits',1,'Visitar TaquaCity',true)],25,'Vida pessoal','gotoCity',3),id:'city:first-visit',personal:true},
 {...d('style','Um vestido dos sonhos','Escolha e compre um vestido com o dinheiro da Kátia.',[step('city:purchases',1,'Comprar um vestido',true)],20,'Vida pessoal','gotoBoutique',2),id:'style:first-outfit',personal:true},
 {...d('fitness','Um momento para si','Faça uma sessão na academia de TaquaCity.',[step('city:training',1,'Concluir um treino',true)],20,'Vida pessoal','gotoGym',2),id:'fitness:first-training',personal:true},
 {...d('city','Conhecendo a cidade por dentro','Explore a boutique, academia e casa da Kátia.',[step('city:places',3,'Entrar nos três ambientes',true)],30,'Vida pessoal','cityGuide',3),id:'city:interiors',personal:true},
 ...s.staff.map(id=>d('absence:'+id,'Equipe em ação','Cubra a falta do funcionário no painel Pessoas.',[step('cover:'+id,1,'Cobrir falta',true)],15,'Emergencial','staff',6))
 ];
 return defs;
}
function eligible(s,d){let key=d.id.split(':')[0];switch(key){
 case 'recycle':return true;case 'lesson':return s.level>=2;case 'meal':case 'supply':return s.level>=3&&(key!=='supply'||s.food<2);
 case 'library':return s.built.includes('library');case 'rain':return weatherAt(s.day).id==='rain';case 'repair':return metric(s,'condition')<65;case 'welcome':return s.level>=2&&(s.staff.some(id=>s.staffStats[id]?.morale<55)||Object.values(s.life?.profiles||{}).some(p=>p.hunger>60||p.social<25)||s.day%3===0);case 'community':return s.level>=2&&s.day%4===0;case 'special':return s.level>=2&&[2,3,4].includes((s.day-1)%7+1);case 'secret':return metric(s,'romance')>=3&&!s.achievements.includes('mission-heart');case 'romance':return true;case 'city':return d.id!=='city:interiors'||cityState(s).visits>0;case 'style':case 'fitness':return cityState(s).visits>0;case 'absence':return isAbsent(s,d.id.split(':')[1]);default:return false}}
export function syncMissions(s){
 const m=missionState(s),defs=templates(s);
 if(m.day!==s.day){for(const a of m.active)if(a.id!=='secret:heart'&&!m.history.some(h=>h.id===a.id))remember(m,a.id,'expired',s.day);m.active=[];m.generated=[];m.day=s.day}
 // Retain a given mission's goals throughout the day even when the character levels up.
 for(const d of defs.sort((a,b)=>b.priority-a.priority||(a.category==='Diária'&&b.category==='Diária'?((['recycle','lesson','meal','library'].indexOf(a.id.split(':')[0])+s.day)%4)-((['recycle','lesson','meal','library'].indexOf(b.id.split(':')[0])+s.day)%4):0))){
  if(m.active.length>=10||d.personal&&personalClaimed(s,d.id)||m.generated.includes(d.id)||m.history.some(h=>h.id===d.id&&h.status==='claimed')||!eligible(s,d))continue;
  if(d.category==='Diária'&&m.active.filter(a=>defs.find(x=>x.id===a.id)?.category==='Diária').length>=2)continue;
  m.active.push({id:d.id,base:d.steps.map(([k])=>metric(s,k)),goals:d.steps.map(x=>x[1]),reward:d.reward,worker:null,workerBase:0});m.generated.push(d.id);
 }
 return m;
}
function remember(m,id,status,day,season=null){m.history.push({id,status,day,season});m.history=m.history.slice(-80)}
const stepsView=(s,steps,base=[],goals=[])=>steps.map(([key,goal,label,absolute],i)=>{let g=goals[i]||goal,v=Math.max(0,metric(s,key)-(absolute?0:n(base[i])));return {key,label,goal:g,value:Math.min(g,v)}});
const finish=v=>({...v,ready:v.any?v.steps.some(x=>x.value>=x.goal):v.steps.every(x=>x.value>=x.goal),percent:Math.floor((v.any?Math.max(...v.steps.map(x=>x.value/x.goal)):v.steps.reduce((a,x)=>a+x.value/x.goal,0)/v.steps.length)*100)});
export function journal(s){let m=syncMissions(s),defs=templates(s),list=m.active.map(a=>{let d=defs.find(d=>d.id===a.id);if(!d)return null;return finish({...d,reward:a.reward||d.reward,steps:stepsView(s,d.steps,a.base,a.goals),worker:a.worker,workerTasks:a.worker?Math.max(0,n(s.staffStats[a.worker]?.tasks)-a.workerBase):0})}).filter(Boolean);
 let i=m.seasons.length;if(i<SEASONS.length){let [title,desc,steps]=SEASONS[i];list.push(finish({id:'season:'+i,title,desc,category:'Temporada '+(i+1),steps:stepsView(s,steps.map(x=>[...x,true])),reward:90+i*35,priority:2,target:'school',season:i}))}
 return list.sort((a,b)=>b.priority-a.priority);
}
export function claimMission(s,id){let m=missionState(s),v=journal(s).find(x=>x.id===id);if(!v?.ready||m.history.some(h=>h.id===id&&h.status==='claimed'))return null;
 if(id==='secret:heart'&&!s.achievements.includes('mission-heart'))s.achievements.push('mission-heart');if(v.season!==undefined)m.seasons.push(v.season);else m.active=m.active.filter(a=>a.id!==id);
 if(v.personal){if(!personalMissionReward(s,v.reward,id))return null;remember(m,id,'claimed',s.day,null);if(m.pinned===id)m.pinned='';return {cash:0,personalCash:v.reward,xp:0,rep:0}}
 let xp=v.season!==undefined?25:10,rep=v.season!==undefined?8:2;changeCash(s,v.reward,'rewards');s.xp+=xp;m.bonus+=rep;remember(m,id,'claimed',s.day,v.season??null);if(m.pinned===id)m.pinned='';return {cash:v.reward,xp,rep};
}
export function eligibleWorkers(s,v){let keys=v.steps.filter(x=>x.value<x.goal).flatMap(x=>roles[x.key]||[]);return s.staff.filter(id=>keys.includes(id)&&!isAbsent(s,id))}
export function delegateMission(s,id,worker){let m=missionState(s),v=journal(s).find(x=>x.id===id),a=m.active.find(x=>x.id===id);if(!a||!v)return false;if(worker===null){a.worker=null;return true}if(!eligibleWorkers(s,v).includes(worker)||m.active.some(x=>x!==a&&x.worker===worker))return false;a.worker=worker;a.workerBase=n(s.staffStats[worker]?.tasks);personnel(s,worker).priority=['cleaning','inspector','deputy'].includes(worker)?'care':'auto';return true}
export function pinnedMission(s){let list=journal(s),m=missionState(s);return list.find(x=>x.id===m.pinned)||list.find(x=>x.category==='Emergencial')||list.find(x=>x.ready)||list.find(x=>x.season!==undefined)||list[0]}
export function pinMission(s,id){if(!journal(s).some(x=>x.id===id))return false;missionState(s).pinned=id;return true}
export function romance(s){let m=missionState(s);if(boosted(s))return false;if(m.lastRomanceDay!==s.day){m.lastRomanceDay=s.day;missionEvent(s,'romance')}m.boostUntil=s.day*1440+s.minutes+120;return true}
export const boosted=s=>missionState(s).boostUntil>s.day*1440+s.minutes;
export function missionTitle(id){if(id==='city:interiors')return 'Conhecendo a cidade por dentro';if(id==='city:first-visit')return 'Um passeio em TaquaCity';if(id==='style:first-outfit')return 'Um vestido dos sonhos';if(id==='fitness:first-training')return 'Um momento para si';if(id.startsWith('season:'))return SEASONS[+id.split(':')[1]]?.[0]||'Temporada';return ({recycle:'Pátio sustentável',lesson:'Uma aula que transforma',meal:'Merenda para todos',library:'Leitura que aproxima',rain:'Pátio protegido',repair:'Cuidar do que é nosso',supply:'Despensa vazia',welcome:'Ninguém fica para trás',community:'Um dia em comunidade',romance:'Um momento para nós',absence:'Equipe em ação',special:'Dia de celebração',secret:'Laços que inspiram'})[id.split(':')[0]]||'Missão'}

// City HUD follows the explicitly pinned personal mission, then a payable reward,
// then the next personal objective, without erasing a pinned school mission.
export function personalMissionFocus(s){
 const list=journal(s).filter(v=>v.personal),pin=missionState(s).pinned;
 return list.find(v=>v.id===pin)||list.find(v=>v.ready)||list[0]||null
}
