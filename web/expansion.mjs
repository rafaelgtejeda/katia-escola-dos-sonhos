// Optional campus expansion, independent of the five original campaign buildings.
import {TRANSIT_APRON_DEPTH} from './transit.mjs';
import {changeCash} from './management.mjs';
export const EXPANSION=Object.freeze({cost:360,minLevel:8,minBuilt:3,width:14,reward:180,activityGoal:3});
export const EXPANSION_ROOMS=Object.freeze([
 {id:'arts',name:'Sala de artes',icon:'🎨',cost:300,minLevel:9,desc:'Pintura, desenho e atividades criativas.',color:'#d69a9b',station:'artwork',bonus:18},
 {id:'music',name:'Sala de música',icon:'🎵',cost:380,minLevel:11,desc:'Educação musical e prática em conjunto.',color:'#91b6b6',station:'musicwork',bonus:20}
]);
const spec=id=>EXPANSION_ROOMS.find(r=>r.id===id);
const validCampus=id=>id==='municipal'||id==='jardim';
const record=raw=>{
 const opened=raw?.opened===true,rooms=opened?EXPANSION_ROOMS.filter(r=>Array.isArray(raw.rooms)&&raw.rooms.includes(r.id)).map(r=>r.id):[];
 const activities=Object.fromEntries(EXPANSION_ROOMS.map(r=>[r.id,rooms.includes(r.id)&&Number.isFinite(raw?.activities?.[r.id])?Math.min(EXPANSION.activityGoal,Math.max(0,Math.floor(raw.activities[r.id]))):0]));
 return {opened,rooms,activities,claimed:opened&&rooms.length===EXPANSION_ROOMS.length&&Object.values(activities).every(n=>n>=EXPANSION.activityGoal)&&raw?.claimed===true};
};
// Read-only queries never mutate render/simulation state.
export function expansionStatus(s,campus=s.campus){return record(validCampus(campus)?s.expansion?.[campus]:null)}
function write(s,value){if(!validCampus(s.campus))return false;if(!s.expansion||typeof s.expansion!=='object'||Array.isArray(s.expansion))s.expansion={};s.expansion[s.campus]=value;return true}
export function sanitizeExpansion(s){s.expansion=Object.fromEntries((s.unlockedCampuses||['municipal']).filter(validCampus).map(id=>[id,expansionStatus(s,id)]));}
export const hasExpansionRoom=(s,id,campus=s.campus)=>!!spec(id)&&expansionStatus(s,campus).rooms.includes(id);
export function campusBounds(s,campus=s.campus){const jardim=campus==='jardim';return {w:(jardim?25:36)+(expansionStatus(s,campus).opened?EXPANSION.width:0),d:(jardim?24:32)+TRANSIT_APRON_DEPTH}}
export function canExpand(s){return validCampus(s.campus)&&!expansionStatus(s).opened&&s.level>=EXPANSION.minLevel&&s.built.length>=EXPANSION.minBuilt&&s.cash>=EXPANSION.cost}
export function expandCampus(s){if(!canExpand(s))return false;changeCash(s,-EXPANSION.cost,'construction');write(s,{...expansionStatus(s),opened:true});s.xp+=25;return true}
export function canBuildExpansion(s,id){const r=spec(id),e=expansionStatus(s);return !!r&&e.opened&&!e.rooms.includes(id)&&s.level>=r.minLevel&&s.cash>=r.cost}
export function buildExpansionRoom(s,id){if(!canBuildExpansion(s,id))return false;const e=expansionStatus(s);changeCash(s,-spec(id).cost,'construction');e.rooms.push(id);write(s,e);s.xp+=25;return true}
export function recordExpansionActivity(s,id){if(!hasExpansionRoom(s,id))return false;const e=expansionStatus(s);if(e.activities[id]>=EXPANSION.activityGoal)return false;e.activities[id]++;write(s,e);return true}
export function expansionComplete(s){const e=expansionStatus(s);return e.rooms.length===EXPANSION_ROOMS.length&&Object.values(e.activities).every(n=>n>=EXPANSION.activityGoal)}
export function claimExpansion(s){const e=expansionStatus(s);if(e.claimed||!expansionComplete(s))return false;e.claimed=true;write(s,e);changeCash(s,EXPANSION.reward,'rewards');s.xp+=20;return true}
export function expansionPlots(s){const base=s.campus==='jardim'?25:36;return EXPANSION_ROOMS.map((r,i)=>({...r,x:base+8.4,z:i===0?4.5:15.2,w:5.4,d:4.0}))}
