// Wall-clock deadlines survive reloads and expire while the game is closed.
export const LOVE=Object.freeze({duration:60000,cooldown:180000,encounter:5,multiplier:1.5});
export const LOVE_BENCH=Object.freeze({x:15.2,z:27.5,width:2.35,rafael:Object.freeze({x:14.62,z:27.70}),katia:Object.freeze({x:15.78,z:27.70})});
function remaining(value,now,limit){return Number.isFinite(value)?Math.max(0,Math.min(limit,value-now)):0}
export function loveStatus(state,now=Date.now()){
 const active=remaining(state.love?.until,now,LOVE.duration),cooldown=remaining(state.love?.readyAt,now,LOVE.cooldown);
 return {active,cooldown:Math.max(active,cooldown),multiplier:active?LOVE.multiplier:1};
}
export function activateLove(state,now=Date.now()){
 if(loveStatus(state,now).cooldown)return false;
 state.love={until:now+LOVE.duration,readyAt:now+LOVE.cooldown};return true;
}
export function seatedFrame(yaw){const a=Math.atan2(Math.sin(yaw),Math.cos(yaw));return Math.abs(a)<.4?{col:0,row:0}:Math.abs(a)>2.25?{col:1,row:1}:a>0?{col:1,row:0}:{col:0,row:1}}
export function timeLabel(ms){const seconds=Math.ceil(ms/1000);return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')}
