// Wall-clock deadlines survive reloads and expire while the game is closed.
export const LOVE=Object.freeze({duration:60000,cooldown:180000,encounter:5,multiplier:1.5});
export const LOVE_BENCH=Object.freeze({x:15.2,z:27.5,width:2.35,rafael:Object.freeze({x:14.62,z:27.50}),katia:Object.freeze({x:15.78,z:27.50})});
function remaining(value,now,limit){return Number.isFinite(value)?Math.max(0,Math.min(limit,value-now)):0}
export function loveStatus(state,now=Date.now()){
 const active=remaining(state.love?.until,now,LOVE.duration),cooldown=remaining(state.love?.readyAt,now,LOVE.cooldown);
 return {active,cooldown:Math.max(active,cooldown),multiplier:active?LOVE.multiplier:1};
}
export function activateLove(state,now=Date.now()){
 if(loveStatus(state,now).cooldown)return false;
 state.love={until:now+LOVE.duration,readyAt:now+LOVE.cooldown};return true;
}
export function seatedFrame(yaw){const a=Math.atan2(Math.sin(yaw),Math.cos(yaw));return Math.abs(a)<.4?{col:0,row:0}:Math.abs(a)>2.25?{col:1,row:1}:a>0?{col:0,row:1}:{col:1,row:0}}
export function timeLabel(ms){const seconds=Math.ceil(ms/1000);return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')}

// A seated sprite is anchored by its hips on the bench, not by its feet underneath it.
export function seatedActor(person,position,image,yaw,outfit=null){
 const frame=seatedFrame(yaw),front=frame.row===0&&frame.col===0,back=frame.row===1&&frame.col===1;
 const anchorX=front?(person==='rafael'?.48:.49):back?.5:frame.col===0?.54:.43;
 return {...position,...frame,image,cols:2,rows:2,height:person==='rafael'?1.95:1.85,outfit,seat:{anchorX,anchorY:front?.68:back?.72:.71,height:.65,forward:.48,depthBias:.38}};
}

export function seatedLabelPoint(rect,x,height){return {x,y:rect.top-height/2-12}}
export function seatedHit(rect,x,y){const w=rect.right-rect.left;return x>=rect.left+w*.20&&x<=rect.right-w*.20&&y>=rect.top&&y<=rect.bottom}

// Relationship progression is independent of the school economy. Old saves retain
// the original boost; only encounters completed from this release are counted.
export const LOVE_MILESTONES=Object.freeze([
 {count:1,id:'first',title:'Nosso primeiro momento',bond:'Carinho'},
 {count:3,id:'partnership',title:'Uma parceria especial',bond:'Companheirismo'},
 {count:7,id:'dream',title:'Sonhos compartilhados',bond:'Cumplicidade'},
 {count:12,id:'forever',title:'Amor de uma vida',bond:'Amor eterno'}
]);
const moment=(id,title,lines)=>Object.freeze({id,title,lines:Object.freeze(lines)});
export const LOVE_MOMENTS=Object.freeze([
 moment('first','Nosso primeiro momento',['Rafael: Que bom ter você aqui!','Kátia: Com você, tudo fica mais leve.','Um carinho para seguir em frente.']),
 moment('partnership','Uma parceria especial',['Rafael: Tenho orgulho de você.','Kátia: Obrigada por estar ao meu lado.','Juntos, os sonhos crescem.']),
 moment('dream','Sonhos compartilhados',['Kátia: Olha como nossa escola cresceu!','Rafael: Cada conquista é nossa também.','Que venham muitos sonhos juntos.']),
 moment('forever','Amor de uma vida',['Rafael: Escolheria você outra vez.','Kátia: Meu lugar favorito é ao seu lado.','Um amor que renova as forças.']),
 moment('morning','Bom dia, meu amor',['Rafael: Que seu dia seja lindo!','Kátia: Seu sorriso já fez meu dia.','Um novo dia cheio de carinho.']),
 moment('rain','Carinho na chuva',['Kátia: Até a chuva fica bonita com você.','Rafael: Vamos aproveitar esse instante.','O carinho aquece o coração.']),
 moment('sunset','Encontro ao pôr do sol',['Rafael: Olha que fim de tarde bonito.','Kátia: Melhor ainda ao seu lado.','Mais uma lembrança para guardar.']),
 moment('stars','Sob as estrelas',['Kátia: Que noite tranquila!','Rafael: O melhor momento é estar aqui.','O amor ilumina nossos sonhos.']),
 moment('pause','Pausa para nós dois',['Rafael: Respire um pouquinho, meu amor.','Kátia: Você é minha força.','De mãos dadas, tudo fica mais fácil.']),
 moment('gratitude','Um coração agradecido',['Kátia: Obrigada por cuidar de mim.','Rafael: Estarei sempre torcendo por você.','Um encontro cheio de gratidão.'])
]);
const byId=id=>LOVE_MOMENTS.find(m=>m.id===id);
const boundedInt=(v,max=1000000)=>Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):0;
const dayOf=s=>Math.max(1,boundedInt(s.day)),minuteOf=s=>boundedInt(s.minutes,1439);
export function relationshipStatus(s){
 const raw=s.relationship&&typeof s.relationship==='object'&&!Array.isArray(s.relationship)?s.relationship:{};
 const day=dayOf(s),meetings=boundedInt(raw.meetings);
 const history=(Array.isArray(raw.history)?raw.history:[]).filter(m=>m&&byId(m.id)&&Number.isInteger(m.day)&&m.day>=1&&m.day<=day&&Number.isInteger(m.minutes)&&m.minutes>=0&&m.minutes<1440).slice(-Math.min(12,meetings||1)).map(m=>({id:m.id,day:m.day,minutes:m.minutes}));
 const seen=[...new Set([...(Array.isArray(raw.seen)?raw.seen:[]),...history.map(m=>m.id)].filter(id=>byId(id)))];
 const lastDay=Math.min(day,boundedInt(raw.lastDay)),days=Math.min(meetings,day,boundedInt(raw.days));
 return {meetings,days,lastDay,seen:meetings?seen:[],history:meetings?history:[]};
}
export function sanitizeRelationship(s){s.relationship=relationshipStatus(s);return s.relationship}
export function bondStatus(s){
 const r=relationshipStatus(s),milestone=LOVE_MILESTONES.filter(m=>r.meetings>=m.count).at(-1),next=LOVE_MILESTONES.find(m=>r.meetings<m.count);
 return {...r,bond:milestone?.bond||'Um amor que cresce',next:next||null,milestones:LOVE_MILESTONES.map(m=>({...m,unlocked:r.meetings>=m.count}))};
}
export function chooseLoveMoment(s,weather='sun'){
 const r=relationshipStatus(s),special=LOVE_MILESTONES.find(m=>m.count===r.meetings+1),minute=minuteOf(s);
 if(special)return byId(special.id);
 const contextual=weather==='rain'?'rain':minute>=1050&&minute<1170?'sunset':minute>=1170||minute<360?'stars':minute<540?'morning':null;
 if(contextual&&r.history.at(-1)?.id!==contextual)return byId(contextual);
 return byId(r.history.at(-1)?.id==='pause'?'gratitude':'pause');
}
export function loveCaption(moment,remainingSeconds){
 const m=byId(moment?.id)||byId('pause');
 return m.lines[remainingSeconds>3.5?0:remainingSeconds>1.5?1:2];
}
// Atomic completion: the existing real-time cooldown prevents duplicate memories.
export function completeLoveEncounter(s,moment,now=Date.now()){
 if(!Number.isFinite(now)||!moment||!byId(moment.id)||!activateLove(s,now))return false;
 const r=relationshipStatus(s),day=dayOf(s),minutes=minuteOf(s);
 r.meetings=boundedInt(r.meetings+1);
 if(r.lastDay!==day){r.days=boundedInt(r.days+1);r.lastDay=day}
 if(!r.seen.includes(moment.id))r.seen.push(moment.id);
 r.history=[...r.history,{id:moment.id,day,minutes}].slice(-12);
 s.relationship=r;
 return {moment:byId(moment.id),milestone:LOVE_MILESTONES.find(m=>m.count===r.meetings)||null};
}
