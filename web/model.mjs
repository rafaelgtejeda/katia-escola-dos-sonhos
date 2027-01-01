import {sanitizeInteriors} from './interior-engine.mjs';
import {sanitizeNight} from './night-routine.mjs';
import {newCity,sanitizeCity,cityScene,cityState,isCityScene} from './city.mjs';
import {missionEvent,missionState,sanitizeMissions} from './mission-engine.mjs';
import {sanitizeRelationship} from './romance.mjs';
import {campusBounds,hasExpansionRoom,sanitizeExpansion} from './expansion.mjs';
import {changeCash,startReport} from './management.mjs';
import {supplyNetwork,produceStaffOutput,recordSchoolActivity} from './school-stock.mjs';
export const UPGRADES=[
{id:'library',name:'Biblioteca',icon:'📚',cost:85,desc:'Organize livros e receba verba por atendimentos.',x:3.55,z:4.65,w:3.5,d:3.35,color:'#e3aa68'},
{id:'garden',name:'Horta escolar',icon:'🌱',cost:140,desc:'Cultive legumes e produza ingredientes.',x:15.9,z:4.7,w:3.6,d:3.5,color:'#9bc67c'},
{id:'court',name:'Quadra esportiva',icon:'🏀',cost:220,desc:'Atividades esportivas e mais reputação.',x:15.5,z:15.7,w:5,d:4.2,color:'#74bbab'},
{id:'lab',name:'Laboratório',icon:'💻',cost:320,desc:'Oficinas de tecnologia com os alunos.',x:23.3,z:18.3,w:4,d:3.5,color:'#90b8d0'},
{id:'canteen',name:'Refeitório',icon:'🍽️',cost:465,desc:'Transfira a distribuição da merenda para um espaço próprio e ganhe mais verba.',x:4.2,z:19.5,w:4,d:2.6,color:'#e4c086'}];
export const ITEMS={paper:{name:'Papel',icon:'📦',price:5},plastic:{name:'Plástico',icon:'♻️',price:8},food:{name:'Ingredientes',icon:'🥕',price:0},meal:{name:'Refeições',icon:'🍲',price:12},book:{name:'Livros',icon:'📚',price:10},wood:{name:'Madeira reutilizável',icon:'🪵',price:14},metal:{name:'Metal reutilizável',icon:'🔩',price:20}};
export const OUTFITS=['#4b9f9a','#b84951','#d8955a','#8b8ed9','#6fba79'];
export const OUTFIT_NAMES=['Turquesa','Vermelho','Dourado','Lavanda','Verde'];
export const CAMPUSES=[{id:'municipal',name:'Escola de DobraCity',subtitle:'Campus fictício inspirado em DobraCity, SP',icon:'🏫',cost:0},{id:'jardim',name:'Escola Jardim das Flores',subtitle:'Um campus ampliado com novos espaços',icon:'🌻',cost:180,minLevel:5,minBuilt:2}];
export const RESOURCES={paper:{level:1},plastic:{level:2},food:{level:3},book:{level:3},wood:{level:5},metal:{level:8}};
export const resourceLevel=k=>RESOURCES[k]?.level||1;
export const resourceAvailable=(s,k)=>s.level>=resourceLevel(k);
export const STAFF=[
{id:'recycling',name:'Júlia',role:'Auxiliar de reciclagem',icon:'♻️',cost:80,minLevel:2,color:'#419f83',desc:'Busca papel e plástico e leva à cooperativa.'},
{id:'cleaning',name:'Marisa',role:'Auxiliar de limpeza',icon:'🧹',cost:105,minLevel:3,color:'#6e9ed1',desc:'Cuida do pátio e dos corredores.'},
{id:'kitchen',name:'Dona Rosa',role:'Merendeira',icon:'🍳',cost:135,minLevel:4,color:'#e1a775',desc:'Busca ingredientes, prepara e serve a merenda.'},
{id:'intern',name:'Lucas',role:'Estagiário',icon:'🎒',cost:160,minLevel:5,color:'#a390d1',desc:'Transporta materiais para a biblioteca e auxilia as turmas.'},
{id:'teaching',name:'Mariana',role:'Professora',icon:'📖',cost:220,minLevel:7,color:'#d68da4',desc:'Prepara atividades e ministra aulas.'},
{id:'secretary',name:'Ana',role:'Secretária',icon:'📋',cost:250,minLevel:9,color:'#dbb063',desc:'Organiza os documentos e atende a comunidade.'},
{id:'inspector',name:'Paulo',role:'Inspetor',icon:'🛡️',cost:290,minLevel:11,color:'#7fa7b9',desc:'Acompanha os alunos no recreio e na quadra.'},
{id:'coordinator',name:'Cláudia',role:'Coordenadora pedagógica',icon:'🏫',cost:360,minLevel:14,color:'#a985b9',desc:'Acompanha a aprendizagem e a equipe pedagógica.'},
{id:'deputy',name:'Helena',role:'Vice-diretora',icon:'⭐',cost:450,minLevel:18,color:'#b48775',desc:'Supervisiona os setores da escola.'}];
export function canHire(s,id){let a=STAFF.find(v=>v.id===id);return !!a&&!s.staff.includes(id)&&s.level>=a.minLevel&&s.cash>=a.cost}
export const EVENTS=[{name:'Dia de aulas',icon:'☀️'},{name:'Feira de ciências',icon:'🔬'},{name:'Festa junina',icon:'🎊'},{name:'Dia de esporte',icon:'🏀'},{name:'Semana da leitura',icon:'📚'}];
export const MAX_BAG=200;
export const DEFAULT=()=>({cash:50,paper:0,plastic:0,food:0,meal:0,book:0,level:1,xp:0,collected:0,sold:0,quest:0,built:[],capacity:12,helpers:0,served:0,mealCare:0,organized:0,lessons:0,day:1,minutes:420,outfit:0,sound:true,autoCollect:true,graphics:'auto',frameRate:0,showFps:false,visited:[],daily:null,lastSaved:Date.now(),gardenTime:0,achievements:[],campus:'municipal',campusData:{municipal:{built:[]}},unlockedCampuses:['municipal'],staff:[],wood:0,metal:0,staffStats:{},city:newCity(),version:5});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const nonnegative=n=>Number.isFinite(+n)?Math.max(0,Math.floor(+n)):0;
// Validate before migration so corrupt primary data cannot silently replace a good backup.
export function validSave(v){
 if(!v||typeof v!=='object'||Array.isArray(v)||!Number.isFinite(v.cash)||v.cash<0)return false;
 if(v.version!==undefined&&(!Number.isInteger(v.version)||v.version<1||v.version>5))return false;
 const numbers=['cash','xp','paper','plastic','food','meal','book','wood','metal','collected','sold','quest','capacity','helpers','served','mealCare','organized','lessons','day','minutes','outfit','gardenTime','lastSaved'];
 if(numbers.some(k=>v[k]!==undefined&&(!Number.isFinite(v[k])||v[k]<0)))return false;
 if(v.version>=5&&(!Number.isFinite(v.xp)||!Number.isInteger(v.day)||v.day<1||!Array.isArray(v.staff)||!Array.isArray(v.built)))return false;
 return ['built','staff','unlockedCampuses','visited','achievements'].every(k=>v[k]===undefined||Array.isArray(v[k]));
}
export const hasGarden=s=>(s.unlockedCampuses||['municipal']).some(id=>(id===s.campus?s.built:s.campusData?.[id]?.built||[]).includes('garden'));
export function gardenIncome(s,elapsedMs){
 if(!hasGarden(s)){s.gardenTime=0;return 0}
 const elapsed=Math.min(7200000,Math.max(0,Number.isFinite(elapsedMs)?elapsedMs:0));
 const total=Math.min(19999,Math.max(0,s.gardenTime||0))+elapsed;
 s.gardenTime=total%20000;
 const income=Math.floor(total/20000)*5;changeCash(s,income,"garden");return income;
}
export function resumeLocation(s){
 if(cityState(s).location==='city')return {area:cityScene(s),...cityState(s).position};
 const fallback={area:'campus',x:s.campus==='jardim'?12.2:9.6,z:s.campus==='jardim'?14.3:12.3};
 const l=s.location;
 if(!l||l.campus!==s.campus||!['campus','classroom','kitchen','admin','library','lab','canteen','arts','music'].includes(l.area)||!Number.isFinite(l.x)||!Number.isFinite(l.z)||l.x<0||l.z<0)return fallback;
 if(['library','lab','canteen'].includes(l.area)&&!s.built.includes(l.area))return fallback;
 if(l.area==='admin'&&(s.campus!=='municipal'||s.level<4))return fallback;
 if(['arts','music'].includes(l.area)&&!hasExpansionRoom(s,l.area))return fallback;
 if(l.area==='campus'){const b=campusBounds(s);if(l.x>b.w||l.z>b.d)return fallback}
 if(l.area!=='campus'&&(l.x>10||l.z>8))return fallback;
 return {area:l.area,x:l.x,z:l.z};
}
function readSave(storage){for(const key of ['katia-school-v3','katia-school-backup','katia-school-v1']){try{let v=JSON.parse(storage.getItem(key)||'null');if(validSave(v))return v}catch{}}return null}
export function loadGame(storage=globalThis.localStorage,now=Date.now()){let s=DEFAULT();try{let old=readSave(storage);if(old&&typeof old==='object'){s={...s,...old};if(!old.city)delete s.city;for(let k of ['cash','paper','plastic','food','meal','book','xp','collected','sold','quest','capacity','helpers','served','mealCare','organized','lessons','day','minutes','outfit','gardenTime','wood','metal'])s[k]=nonnegative(s[k]);s.capacity=clamp(s.capacity,12,10000);s.quest=clamp(s.quest,0,QUESTS.length);s.day=Math.max(1,s.day);s.outfit=clamp(s.outfit,0,OUTFITS.length-1);s.built=Array.isArray(s.built)?[...new Set(s.built.filter(id=>UPGRADES.some(u=>u.id===id)))]:[];s.visited=Array.isArray(s.visited)?s.visited:[];s.achievements=Array.isArray(s.achievements)?s.achievements:[];s.level=1+Math.floor(s.xp/45);if((old.version||1)<3&&s.quest>4)s.quest=4;
if(!Array.isArray(s.unlockedCampuses))s.unlockedCampuses=['municipal'];s.unlockedCampuses=['municipal',...new Set(s.unlockedCampuses.filter(i=>i==='jardim'))];if(!s.unlockedCampuses.includes(s.campus))s.campus='municipal';
if(!s.campusData||typeof s.campusData!=='object')s.campusData={};
for(let id of s.unlockedCampuses){let b=s.campusData[id]?.built;s.campusData[id]={built:Array.isArray(b)?[...new Set(b.filter(i=>UPGRADES.some(u=>u.id===i)))]:[]}}
s.campusData[s.campus]={built:[...s.built]};
s.minutes=Math.min(1439,s.minutes);startReport(s);s.offline=old.version>=3?gardenIncome(s,now-(old.lastSaved??now)):0;
s.staff=Array.isArray(s.staff)?[...new Set(s.staff.filter(i=>STAFF.some(v=>v.id===i)))]:[];
if(s.helpers&&!s.staff.includes('recycling'))s.staff.push('recycling');s.helpers=+s.staff.includes('recycling');s.graphics=['light','cpu'].includes(s.graphics)?s.graphics:'auto';s.frameRate=[0,30,60,120].includes(s.frameRate)?s.frameRate:0;s.showFps=s.showFps===true;s.staffStats=s.staffStats&&typeof s.staffStats==='object'&&!Array.isArray(s.staffStats)?s.staffStats:{};for(let id of s.staff){let st=s.staffStats[id];s.staffStats[id]={tasks:nonnegative(st?.tasks),earned:nonnegative(st?.earned),morale:clamp(Number.isFinite(st?.morale)?st.morale:100,0,100),energy:clamp(Number.isFinite(st?.energy)?st.energy:100,0,100)}}s.version=5}}catch{}supplyNetwork(s);sanitizeExpansion(s);sanitizeRelationship(s);sanitizeCity(s);sanitizeNight(s);sanitizeMissions(s);sanitizeInteriors(s);s.focusLabels=s.focusLabels===true;startReport(s);return s}
export function saveGame(s,storage=globalThis.localStorage){try{s.campusData[s.campus]={built:[...s.built]};let snapshot={...s,lastSaved:Date.now(),version:5};delete snapshot.offline;if(!validSave(snapshot))return false;let before=storage.getItem('katia-school-v3');if(before){try{if(validSave(JSON.parse(before)))storage.setItem('katia-school-backup',before)}catch{}}storage.setItem('katia-school-v3',JSON.stringify(snapshot));return true}catch{return false}}
export const total=s=>Object.keys(ITEMS).reduce((n,k)=>n+s[k],0);
export const money=n=>Math.floor(n).toLocaleString('pt-BR');
export const recyclingValue=s=>s.paper*5+s.plastic*8+s.wood*14+s.metal*20;
export function addItem(s,k,n=1){if(!Object.hasOwn(ITEMS,k)||!Number.isFinite(n)||n<=0||total(s)>=s.capacity)return 0;n=Math.min(s.capacity-total(s),Math.max(0,Math.floor(n)));s[k]+=n;if(k==='food')missionEvent(s,'harvest',n);s.collected+=n;s.xp+=n*2;return n}
export function upgradeBag(s){if(s.cash<90||s.capacity>=MAX_BAG)return false;changeCash(s,-90,"bag");s.capacity=Math.min(MAX_BAG,s.capacity+8);return true}
export function discardItem(s,key){if(!Object.hasOwn(ITEMS,key)||!Number.isFinite(s[key])||s[key]<1)return false;s[key]--;return true}
export function recycle(s){let n=s.paper+s.plastic+s.wood+s.metal,amount=recyclingValue(s);changeCash(s,amount,"recycling");s.sold+=n;s.xp+=n;s.paper=0;s.plastic=0;s.wood=0;s.metal=0;return amount}
export const ingredientSource=s=>s.built.includes('garden')?'garden':'supplies';
export const mealServiceArea=s=>s.built.includes('canteen')?'canteen':'kitchen';
export function cook(s){if(s.food<2)return 0;s.food-=2;s.meal++;missionEvent(s,'cook');s.xp+=3;recordSchoolActivity(s,'meals');return 1}
export function serve(s,area=mealServiceArea(s)){if(area!==mealServiceArea(s)||!s.meal)return 0;s.meal--;s.served++;let n=s.built.includes('canteen')?18:12;changeCash(s,n,"meals");s.xp+=4;return n}
export function organize(s){if(!s.book)return 0;s.book--;s.organized++;recordSchoolActivity(s,'books');changeCash(s,10,"books");s.xp+=4;return 10}
export function buy(s,id){let u=UPGRADES.find(u=>u.id===id);if(!u||s.built.includes(id)||s.cash<u.cost)return false;changeCash(s,-u.cost,"construction");s.built.push(id);s.xp+=25;return true}
export const QUESTS=[
{title:'Primeira coleta',desc:'Recolha 5 materiais.',goal:5,reward:25,value:s=>s.collected},
{title:'Reciclagem solidária',desc:'Recicle 8 materiais na cooperativa.',goal:8,reward:35,value:s=>s.sold},
{title:'Um espaço de leitura',desc:'Construa a biblioteca.',goal:1,reward:50,value:s=>+s.unlockedCampuses.some(id=>(id===s.campus?s.built:s.campusData[id]?.built||[]).includes('library'))},
{title:'Escola mais verde',desc:'Construa a horta escolar.',goal:1,reward:60,value:s=>+hasGarden(s)},
{title:'Alimentação escolar',desc:'Distribua 3 refeições no local de atendimento.',goal:3,reward:60,value:s=>s.served},
{title:'Biblioteca viva',desc:'Organize 5 livros na biblioteca.',goal:5,reward:75,value:s=>s.organized},
{title:'Mais oportunidades',desc:'Construa os cinco espaços na mesma escola.',goal:5,reward:100,value:s=>Math.max(0,...s.unlockedCampuses.map(id=>(id===s.campus?s.built:s.campusData[id]?.built||[]).length))},
{title:'Escola em movimento',desc:'Conclua 5 atividades escolares.',goal:5,reward:100,value:s=>s.lessons}];
export function progress(s){let rewards=[];while(QUESTS[s.quest]&&QUESTS[s.quest].value(s)>=QUESTS[s.quest].goal){let q=QUESTS[s.quest++];changeCash(s,q.reward,"rewards");s.xp+=20;rewards.push(q)}s.level=1+Math.floor(s.xp/45);return rewards}
export const BADGES=[{id:'first',name:'Primeiros passos',icon:'🌟',desc:'Colete 10 recursos',done:s=>s.collected>=10},{id:'green',name:'Escola sustentável',icon:'🌿',desc:'Recicle 50 materiais',done:s=>s.sold>=50},{id:'cook',name:'Merenda com carinho',icon:'🍲',desc:'Ofereça 5 refeições pessoalmente a quem precisa',done:s=>s.mealCare>=5},{id:'read',name:'Amor pelos livros',icon:'📚',desc:'Organize 10 livros',done:s=>s.organized>=10},{id:'builder',name:'Arquiteta dos sonhos',icon:'🏫',desc:'Construa 5 espaços',done:s=>s.unlockedCampuses.some(id=>(id===s.campus?s.built:s.campusData[id]?.built||[]).length===5)},{id:'eventmaster',name:'Comunidade unida',icon:'🎊',desc:'Conclua 3 eventos escolares',done:s=>(s.life?.eventCount||0)>=3},{id:'caring',name:'Gestão com carinho',icon:'💚',desc:'Crie um vínculo de 60% com alguém',done:s=>Object.values(s.life?.profiles||{}).some(p=>p.bond>=60)},{id:'interior',name:'Um lugar acolhedor',icon:'🪴',desc:'Instale 5 decorações',done:s=>Object.values(s.life?.decor||{}).filter(Array.isArray).flat().filter(Boolean).length>=5}];

export function campusBuildings(s){let n=0;for(let id of s.unlockedCampuses||['municipal'])n+=(id===s.campus?s.built:s.campusData[id]?.built||[]).length;return n}
export function reputation(s){return Math.floor(s.sold/8)+s.served*2+s.organized+s.lessons*2+campusBuildings(s)*12+missionState(s).bonus}
export function unlockCampus(s,id){let c=CAMPUSES.find(x=>x.id===id);if(!c||s.unlockedCampuses.includes(id)||s.cash<c.cost||s.level<c.minLevel||campusBuildings(s)<c.minBuilt)return false;changeCash(s,-c.cost,"construction");s.unlockedCampuses.push(id);s.campusData[id]={built:[]};return true}
export function changeCampus(s,id){if(!s.unlockedCampuses.includes(id))return false;s.campusData[s.campus]={built:[...s.built]};s.campus=id;s.built=[...(s.campusData[id]?.built||[])];return true}
export function hireStaff(s,id){let a=STAFF.find(x=>x.id===id);if(!canHire(s,id))return false;changeCash(s,-a.cost,"hiring");s.staff.push(id);s.staffStats[id]={tasks:0,earned:0,morale:100,energy:100};s.helpers=+s.staff.includes('recycling');return true}
export function staffWork(s,id){if(!s.staff.includes(id))return 0;if(id==='recycling')return addItem(s,'paper');if(id==='kitchen'&&s.food>=2){s.food-=2;s.served++;s.xp+=5;changeCash(s,12,"meals");return 12}if(id==='teaching'){s.lessons++;s.xp+=4;changeCash(s,8,"lessons");return 8}return 0}

export function completeStaffTask(s,id,resource='paper'){
 if(!s.staff.includes(id)||!STAFF.some(a=>a.id===id))return 0;
 if(id==='recycling'&&!['paper','plastic','wood','metal'].includes(resource))resource='paper';
 const rewards={recycling:ITEMS[resource]?.price||5,cleaning:6,kitchen:6,intern:9,teaching:12,secretary:15,inspector:12,coordinator:18,deputy:22};
 const amount=rewards[id]||0;if(!amount)return 0;
 if(!produceStaffOutput(s,id))return 0;
 if(id==='recycling'){s.collected++;s.sold++;}
 changeCash(s,amount,"staff");s.xp+=id==='teaching'?5:3;s.staffStats[id]??={tasks:0,earned:0,morale:100,energy:100};s.staffStats[id].tasks++;s.staffStats[id].earned+=amount;s.staffStats[id].morale=Math.max(0,s.staffStats[id].morale-8);s.staffStats[id].energy=Math.max(0,s.staffStats[id].energy-17);return amount;
}

export function encourage(s,id){let st=s.staffStats[id];if(!s.staff.includes(id)||!st||st.morale>=95)return false;st.morale=Math.min(100,st.morale+45);s.xp+=2;return true}
