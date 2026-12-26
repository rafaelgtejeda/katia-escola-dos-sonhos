// A single work cadence shared by rendered and offscreen staff.
// Slots use the school clock and survive reloads/room changes; no rewards for blocked work.
import {completeStaffTask} from './model.mjs';
import {isOnDuty,profile} from './life.mjs';
import {serveSchoolMeal} from './school-stock.mjs';
export const WORK_MINUTES=75;
const slot=s=>Math.floor((s.day*1440+s.minutes)/WORK_MINUTES);
function ledger(s,key){let v=s[key];if(!v||typeof v!=='object'||Array.isArray(v))v=s[key]={};return v}
const done=(s,key,id)=>ledger(s,key)[id]===slot(s);
export function workReady(s,id){return isOnDuty(s,id)&&!done(s,'workSlots',id)}
export function scheduledWork(s,id,resource='paper'){
 if(!s.staff.includes(id)||!workReady(s,id))return 0;
 const reward=completeStaffTask(s,id,resource);if(reward)ledger(s,'workSlots')[id]=slot(s);return reward;
}
// Low morale no longer leaves a person permanently stuck. A small self-care break is
// bounded by the same clock and will consume a real school meal if one is needed.
export function routineCare(s,id,stats,student=false){
 if(!isOnDuty(s,id)||stats.morale>=35||done(s,'careSlots',id))return false;
 const p=profile(s,id);
 if(p.hunger>=75&&!serveSchoolMeal(s,p,stats,student))return false;
 p.social=Math.min(100,p.social+15);stats.morale=Math.min(100,stats.morale+12);
 ledger(s,'careSlots')[id]=slot(s);return true;
}
