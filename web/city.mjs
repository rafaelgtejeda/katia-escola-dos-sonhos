// TaquaCity's personal economy: deliberately independent of school cash/payroll.
// All amounts are fictional in-game coins. Ledger is bounded for cloud saves.
export const CITY_RULES=Object.freeze({initialSavings:150,salary:65,workGoal:3,shiftStart:360,shiftEnd:1110,gymCost:18,gymDuration:120,fitnessBoost:1.10});
export const CITY_SPAWN=Object.freeze({x:3.1,z:15.1});
export const CITY_BOUNDS=Object.freeze({w:26,d:22});
// The house entrance, landing and interaction marker share one authored
// footprint; the return point is on the same landing, away from the marker.
export const HOME_ENTRANCE=Object.freeze({
 building:Object.freeze({x:22.3,z:18.1,w:4.55,d:3.25}),
 landing:Object.freeze({x:22.3,z:20.72,w:2.65,d:1.94}),
 marker:Object.freeze({x:22.3,z:21.02}),
 returnPoint:Object.freeze({x:21.66,z:21.02})
});
// Every room has a fixed, validated entrance and exterior return point.
export const CITY_ROOMS=Object.freeze({
 'city-boutique':Object.freeze({title:'Boutique dos Vestidos',node:'boutique',bounds:{w:12,d:10},spawn:{x:6,z:8.25},exit:{x:5.1,z:7.65}}),
 'city-gym':Object.freeze({title:'Academia Movimento',node:'gym',bounds:{w:12,d:10},spawn:{x:6,z:8.25},exit:{x:13,z:7.7}}),
 'city-home':Object.freeze({title:'Casa da Kátia',node:'home',bounds:{w:12,d:10},spawn:{x:6,z:8.25},exit:HOME_ENTRANCE.returnPoint})
});
export const isCityScene=area=>area==='city'||Object.hasOwn(CITY_ROOMS,area);
export const cityScene=s=>cityState(s).location==='city'?(cityState(s).room||'city'):'campus';
export const DRESSES=Object.freeze([
 {id:'teal',name:'Vestido Jardim',desc:'Midi floral turquesa',price:58,color:'#248b8e',tint:null},
 {id:'rose',name:'Vestido Rosa Romântico',desc:'Midi floral rosa antigo',price:72,color:'#c97593',tint:'#d187a3'},
 {id:'lavender',name:'Vestido Lavanda',desc:'Midi floral lilás suave',price:78,color:'#a48ac7',tint:'#a994dc'},
 {id:'emerald',name:'Vestido Esmeralda',desc:'Midi floral verde',price:86,color:'#45986d',tint:'#65b57e'},
 {id:'wrap-rose',name:'Vestido Rosé Transpassado',desc:'Modelo transpassado com laço lateral',price:96,color:'#ce8799',atlas:'wrap'},
 {id:'summer-gingham',name:'Vestido Sol de Verão',desc:'Vestido longo amarelo xadrez em camadas',price:112,color:'#d7ad58',atlas:'summer'}
]);
const n=(v,cap=10000000)=>Number.isFinite(v)?Math.min(cap,Math.max(0,Math.floor(v))):0;
const dById=id=>DRESSES.find(d=>d.id===id);
const PERSONAL_MISSIONS=['city:first-visit','style:first-outfit','fitness:first-training','city:interiors'];
const TYPES={initial:'Economias iniciais',salary:'Salário da Kátia',dress:'Compra de vestido',gym:'Academia',mission:'Missão pessoal'};
export function newCity(day=1){return {schema:1,balance:CITY_RULES.initialSavings,earned:0,spent:0,owned:[],outfit:null,location:'school',room:null,places:[],personalClaims:[],position:{...CITY_SPAWN},visits:0,purchases:0,training:0,lastTrainingDay:0,fitUntil:0,workDay:day,workActions:0,lastSalaryDay:0,lastVisitDay:0,ledger:[{day,kind:'initial',amount:CITY_RULES.initialSavings}]}}
export function sanitizeCity(s){
 const r=s.city;if(!r||r.schema!==1||typeof r!=='object'){s.city=newCity(s.day);return s.city}
 const day=Math.max(1,n(s.day)),c=newCity(day);c.balance=n(r.balance);c.earned=n(r.earned);c.spent=n(r.spent);
 c.owned=[...new Set((Array.isArray(r.owned)?r.owned:[]).filter(id=>!!dById(id)))];
 c.outfit=c.owned.includes(r.outfit)?r.outfit:null;
 c.location=r.location==='city'?'city':'school';
 c.room=c.location==='city'&&typeof r.room==='string'&&Object.hasOwn(CITY_ROOMS,r.room)?r.room:null;
 c.places=[...new Set((Array.isArray(r.places)?r.places:[]).filter(v=>typeof v==='string'&&Object.hasOwn(CITY_ROOMS,v)))];
 if(c.room&&!c.places.includes(c.room))c.places.push(c.room);
 // One-time rewards survive rotation of the general mission journal. Migrate known claims from older saves.
 c.personalClaims=[...new Set([...(Array.isArray(r.personalClaims)?r.personalClaims:[]),...(Array.isArray(s.missions?.history)?s.missions.history.filter(h=>h?.status==='claimed').map(h=>h.id):[])].filter(id=>PERSONAL_MISSIONS.includes(id)))];
 const bounds=c.room?CITY_ROOMS[c.room].bounds:CITY_BOUNDS;
 if(c.room)c.position={...CITY_ROOMS[c.room].spawn};
 const p=r.position;if(Number.isFinite(p?.x)&&Number.isFinite(p?.z))c.position={x:Math.max(.7,Math.min(bounds.w-.7,p.x)),z:Math.max(.7,Math.min(bounds.d-.7,p.z))};
 c.visits=n(r.visits);c.purchases=Math.max(c.owned.length,n(r.purchases,DRESSES.length));c.training=n(r.training);
 c.lastTrainingDay=n(r.lastTrainingDay,day);c.fitUntil=n(r.fitUntil,day*1440+n(s.minutes)+CITY_RULES.gymDuration);
 c.workDay=Math.max(1,n(r.workDay,day));c.workActions=c.workDay===day?n(r.workActions,CITY_RULES.workGoal):0;
 c.lastSalaryDay=n(r.lastSalaryDay,day);c.lastVisitDay=n(r.lastVisitDay,day);
 c.ledger=(Array.isArray(r.ledger)?r.ledger:[]).filter(v=>v&&Object.hasOwn(TYPES,v.kind)&&Number.isInteger(v.amount)&&Math.abs(v.amount)<=1000000&&Number.isInteger(v.day)&&v.day>=1&&v.day<=day).slice(-45).map(v=>({day:v.day,kind:v.kind,amount:v.amount,...(dById(v.item)?{item:v.item}:{})}));
 s.city=c;return c
}
export function cityState(s){return s.city?.schema===1?s.city:sanitizeCity(s)}
function post(s,kind,amount,item=null){const c=cityState(s);if(!Number.isInteger(amount)||c.balance+amount<0)return false;c.balance+=amount;if(amount<0)c.spent-=amount;else if(kind!=='initial')c.earned+=amount;c.ledger.push({day:s.day,kind,amount,...(item?{item}:{})});c.ledger=c.ledger.slice(-45);return true}
export function personalLedgerLabel(record){return TYPES[record.kind]+(record.item?' · '+dById(record.item)?.name:'')}
export function visitCity(s){const c=cityState(s);if(c.location==='city')return false;c.location='city';c.room=null;c.position={...CITY_SPAWN};c.visits++;c.lastVisitDay=s.day;return true}
export function leaveCity(s){const c=cityState(s);c.location='school';c.room=null;c.position={...CITY_SPAWN}}
export function enterCityRoom(s,room){const c=cityState(s),r=Object.hasOwn(CITY_ROOMS,room)?CITY_ROOMS[room]:null;if(c.location!=='city'||c.room||!r)return false;c.room=room;c.position={...r.spawn};if(!c.places.includes(room))c.places.push(room);return true}
export function exitCityRoom(s){const c=cityState(s),r=c.room&&CITY_ROOMS[c.room];if(c.location!=='city'||!r)return false;c.room=null;c.position={...r.exit};return true}
export function rememberCityPosition(s,p){const c=cityState(s);if(c.location==='city'&&Number.isFinite(p?.x)&&Number.isFinite(p?.z))c.position={x:p.x,z:p.z}}
export function workCredit(s){
 const c=cityState(s);if(c.location==='city'||s.minutes<CITY_RULES.shiftStart||s.minutes>=CITY_RULES.shiftEnd||c.lastSalaryDay>=s.day)return false;
 if(c.workDay!==s.day){c.workDay=s.day;c.workActions=0}
 if(c.workActions>=CITY_RULES.workGoal)return false;c.workActions++;return true
}
export function settlePersonalSalary(s){
 const c=cityState(s);if(s.minutes<CITY_RULES.shiftEnd||c.workDay!==s.day||c.lastSalaryDay>=s.day||c.workActions<CITY_RULES.workGoal)return 0;
 c.lastSalaryDay=s.day;post(s,'salary',CITY_RULES.salary);return CITY_RULES.salary
}
export function purchaseDress(s,id){
 const c=cityState(s),dress=dById(id);if(c.location!=='city'||c.room!=='city-boutique'||!dress||c.owned.includes(id)||!post(s,'dress',-dress.price,id))return false;
 c.owned.push(id);c.purchases++;c.outfit=id;return true
}
export function equipDress(s,id){const c=cityState(s);if(id!==null&&!c.owned.includes(id))return false;c.outfit=id;return true}
export function activeDress(s){const c=cityState(s);return c.location==='city'?dById(c.outfit)||null:null}
export function cityTrain(s){
 const c=cityState(s);if(c.location!=='city'||c.room!=='city-gym'||c.lastTrainingDay===s.day||!post(s,'gym',-CITY_RULES.gymCost))return false;
 c.lastTrainingDay=s.day;c.training++;c.fitUntil=s.day*1440+s.minutes+CITY_RULES.gymDuration;return true
}
export const fitnessActive=s=>cityState(s).fitUntil>s.day*1440+s.minutes;
export const personalClaimed=(s,id)=>cityState(s).personalClaims.includes(id);
export function personalMissionReward(s,amount,id){const c=cityState(s);if(!PERSONAL_MISSIONS.includes(id)||personalClaimed(s,id)||!Number.isInteger(amount)||amount<=0||amount>10000||!post(s,'mission',amount))return false;c.personalClaims.push(id);return true}

// Read-only status for the wallet; no fabricated salary or changed payout policy.
export function salaryStatus(s){
 const c=cityState(s),work=c.workDay===s.day?c.workActions:0,total=CITY_RULES.workGoal;
 let phase,label;
 if(c.lastSalaryDay===s.day){phase='paid';label='Recebido hoje.'}
 else if(s.minutes<CITY_RULES.shiftStart){phase='before';label='Expediente começa às 06:00 · '+work+'/'+total+' atividades.'}
 else if(work>=total){phase='earned';label=s.minutes>=CITY_RULES.shiftEnd?'Pagamento disponível.':'Meta atingida · pagamento às 18:30.'}
 else if(s.minutes>=CITY_RULES.shiftEnd){phase='closed';label='Expediente encerrado · '+work+'/'+total+' atividades. Nova oportunidade amanhã.'}
 else {phase='working';label=work+'/'+total+' atividades úteis · pagamento às 18:30.'}
 return {phase,work,label}
}
