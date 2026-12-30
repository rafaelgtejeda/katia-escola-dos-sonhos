import {missionEvent} from './mission-engine.mjs';
import {hasExpansionRoom} from './expansion.mjs';
import {changeCash} from './management.mjs';
import {recordSchoolActivity} from './school-stock.mjs';
// School operations are stored separately from presentation, preserving old saves.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const num=(v,f)=>Number.isFinite(v)?v:f;
export const PERIODS=[
 {id:'arrival',start:360,end:420,label:'Chegada à escola',icon:'🚪'},
 {id:'class',start:420,end:540,label:'Aulas da manhã',icon:'📚'},
 {id:'break',start:540,end:575,label:'Recreio',icon:'🛝'},
 {id:'class',start:575,end:720,label:'Atividades escolares',icon:'✏️'},
 {id:'lunch',start:720,end:780,label:'Merenda e almoço',icon:'🍲'},
 {id:'class',start:780,end:960,label:'Aulas da tarde',icon:'📚'},
 {id:'break',start:960,end:990,label:'Recreio da tarde',icon:'⚽'},
 {id:'class',start:990,end:1050,label:'Últimas atividades',icon:'🎨'},
 {id:'departure',start:1050,end:1110,label:'Saída dos alunos',icon:'🚪'}
];
export function periodAt(minutes){let m=((minutes%1440)+1440)%1440;return PERIODS.find(p=>m>=p.start&&m<p.end)||{id:'closed',label:'Escola fechada',icon:'🌙'}}
export function weatherAt(day){return day%5===0?{id:'rain',label:'Chuva leve',icon:'🌧️'}:day%3===0?{id:'cloud',label:'Nublado',icon:'☁️'}:{id:'sun',label:'Ensolarado',icon:'☀️'}}
export const PRIORITIES=['auto','support','care'];
export const PRIORITY_NAMES={auto:'Rotina normal',support:'Apoio pedagógico',care:'Apoio à convivência'};
export const ROOM_NAMES={admin:'Secretaria',classroom:'Sala de aula',kitchen:'Cozinha',library:'Biblioteca',lab:'Laboratório',canteen:'Refeitório',campus:'Pátio',arts:'Sala de artes',music:'Sala de música'};
export function operations(s){
 let o=s.operations;if(!o||typeof o!=='object'||Array.isArray(o))o=s.operations={};
 o.cleanliness=clamp(num(o.cleanliness,90),0,100);o.learning=clamp(num(o.learning,55),0,100);o.condition=clamp(num(o.condition,90),0,100);
 o.satisfaction=clamp(num(o.satisfaction,80),0,100);o.spent=Math.max(0,num(o.spent,0));o.earned=Math.max(0,num(o.earned,0));
 o.people=o.people&&!Array.isArray(o.people)&&typeof o.people==='object'?o.people:{};
 o.rooms=o.rooms&&!Array.isArray(o.rooms)&&typeof o.rooms==='object'?o.rooms:{};
 o.lastTick=num(o.lastTick,-1);o.weekly=o.weekly&&typeof o.weekly==='object'?o.weekly:null;
 return o
}
export function personnel(s,id){let o=operations(s),p=o.people[id];if(!p||typeof p!=='object')p=o.people[id]={};p.training=clamp(Math.floor(num(p.training,0)),0,3);p.priority=PRIORITIES.includes(p.priority)?p.priority:'auto';return p}
export function setPriority(s,id){if(!s.staff.includes(id))return false;let p=personnel(s,id);p.priority=PRIORITIES[(PRIORITIES.indexOf(p.priority)+1)%PRIORITIES.length];return true}
export function train(s,id){if(!s.staff.includes(id))return false;let p=personnel(s,id),cost=60+40*p.training;if(p.training>=3||s.cash<cost)return false;changeCash(s,-cost,"improvements");operations(s).spent+=cost;p.training++;return true}
export function maintain(s){let o=operations(s);if(s.cash<40||(o.condition>=98&&o.cleanliness>=98))return false;changeCash(s,-40,"improvements");o.spent+=40;o.condition=Math.min(100,o.condition+25);o.cleanliness=Math.min(100,o.cleanliness+18);recordSchoolActivity(s,'care');missionEvent(s,'maintenance');missionEvent(s,'rainCare');return true}
export function roomRank(s,area){return clamp(Math.floor(num(operations(s).rooms[s.campus+':'+area],0)),0,3)}
export function upgradeRoom(s,area){if(!Object.hasOwn(ROOM_NAMES,area)||(!['classroom','kitchen','campus'].includes(area)&&!(area==='admin'&&s.campus==='municipal'&&s.level>=4)&&!s.built.includes(area)&&!hasExpansionRoom(s,area)))return false;let o=operations(s),level=roomRank(s,area),cost=90+60*level;if(level>=3||s.cash<cost)return false;changeCash(s,-cost,"improvements");o.spent+=cost;o.rooms[s.campus+':'+area]=level+1;o.condition=Math.min(100,o.condition+8);o.satisfaction=Math.min(100,o.satisfaction+5);return true}
export function recordAction(s,id){let o=operations(s);if(id==='cleaning')o.cleanliness=Math.min(100,o.cleanliness+5);if(['teaching','coordinator','lesson','student'].includes(id))o.learning=Math.min(100,o.learning+(id==='student'?1:3));if(['kitchen','serve','studentRest','inspector'].includes(id))o.satisfaction=Math.min(100,o.satisfaction+2);if(id==='deputy')o.condition=Math.min(100,o.condition+2)}
export function tickOperations(s){let o=operations(s),time=s.day*1440+s.minutes,slot=Math.floor(time/30);if(o.lastTick===slot)return false;o.lastTick=slot;if(periodAt(s.minutes).id!=='closed'){o.cleanliness=Math.max(0,o.cleanliness-.65);o.condition=Math.max(0,o.condition-.28);o.satisfaction=Math.max(0,o.satisfaction-(o.cleanliness<40?.9:.15))}return true}
export function weekly(s){
 let o=operations(s),week=Math.floor((s.day-1)/7)+1;
 if(o.weekly?.week!==week)o.weekly={week,metric:'recycling',base:s.sold,carry:0,claimed:false};
 let w=o.weekly;
 // Preserve progress and claimed rewards when upgrading the old meals/lessons challenge.
 if(w.metric!=='recycling'){w.carry=clamp(s.lessons+s.served-num(w.base,s.lessons+s.served),0,20);w.base=s.sold;w.metric='recycling'}
 return {...w,goal:20,progress:Math.max(0,s.sold-num(w.base,s.sold))+clamp(num(w.carry,0),0,20)}
}
export function claimWeekly(s){let w=weekly(s);if(w.claimed||w.progress<w.goal)return false;operations(s).weekly.claimed=true;changeCash(s,120,"rewards");s.xp+=15;operations(s).earned+=120;return true}

// Background activity for people assigned to other rooms. Time is in-game,
// and an active worker never earns the background reward on the same interval.
export function remoteSlot(s,id,active){let p=personnel(s,id),slot=Math.floor((s.day*1440+s.minutes)/75);if(active||!Number.isFinite(p.remoteSlot)){p.remoteSlot=slot;return false}if(p.remoteSlot>=slot)return false;p.remoteSlot=slot;return true}
export function canUseUniform(level,index){return Number.isInteger(index)&&index>=0&&index<5&&level>=[1,3,5,7,9][index]}
export const UNIFORM_LEVELS=[1,3,5,7,9];
export function nightFactor(minutes){let m=((minutes%1440)+1440)%1440;return m<300||m>=1140?1:m<360?Math.round((360-m)/60*8)/8:m>=1080?Math.round((m-1080)/60*8)/8:0}
