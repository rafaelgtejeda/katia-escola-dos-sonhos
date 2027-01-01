// Shared normal-clock and sleep rollover. The caller owns notifications/saves,
// so a night skip can commit its complete state without intermediate saves.
import {settlePersonalSalary} from './city.mjs';
import {settleExpiringRewards,dailyStatus} from './missions.mjs';
import {journal,claimMission} from './mission-engine.mjs';
import {closeReport,startReport} from './management.mjs';
import {supplyNetwork} from './school-stock.mjs';
import {weekly} from './school.mjs';
import {calendar,eventProgress,settleDay} from './life.mjs';
export function advanceClockMinute(s){
 s.minutes++;
 const earned=settlePersonalSalary(s);
 if(s.minutes<1440)return {earned,rollover:null};
 const expiring=settleExpiringRewards(s);
 for(const v of journal(s))if(v.ready&&!v.personal&&v.season===undefined&&v.id!=='secret:heart'){
  const result=claimMission(s,v.id);if(result){expiring.claims++;expiring.amount+=result.cash}
 }
 closeReport(s);s.minutes=0;s.day++;startReport(s);supplyNetwork(s);dailyStatus(s);weekly(s);eventProgress(s);
 return {earned,rollover:{expiring,pay:settleDay(s),event:calendar(s)}}
}
