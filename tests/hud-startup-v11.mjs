import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {patchHUD} from '../web/hud-layout.mjs';
// Execute the real refresh body rather than merely checking its source/syntax.
// The browser exposed a TDZ collision with the imported progress function.
const source=readFileSync(new URL('../web/main3.mjs',import.meta.url),'utf8');
const refresh=source.slice(source.indexOf('function refresh(){'),source.indexOf('\nlet clockKey'));
const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,{textContent:'',title:'',style:{}});return elements.get(id)};
let calls=0;
const ctx=vm.createContext({$:get,s:{level:1,cash:75,capacity:12,quest:0,achievements:[]},lastLevel:1,dirty:true,area:'campus',syncCompactHUD(){},progress(){calls++;return []},syncMissions(){},BADGES:[],money:String,total:()=>2,QUESTS:[{title:'Reciclagem',desc:'Recicle materiais',goal:8,value:()=>3,reward:35}],missionGuide:()=>({label:'Ir',detail:'Local'}),isCityScene:a=>a==='city',cityState:()=>({balance:20}),missionState:()=>({pinned:ctx.pinned?'yes':''}),pinnedMission:()=>ctx.pinned,personalMissionFocus:()=>ctx.pinned,patchHUD});
vm.runInContext(refresh+'\nrefresh()',ctx);assert.equal(calls,1);assert.equal(get('quest-title').textContent,'Reciclagem');assert.equal(get('quest-progress').style.width,'37.5%');
ctx.pinned={title:'Missão fixada',steps:[{label:'Tarefa',value:0,goal:1}],percent:0,reward:15,desc:'Descrição'};
vm.runInContext('refresh()',ctx);assert.equal(get('quest-title').textContent,'Missão fixada');
ctx.area='city';ctx.pinned=null;vm.runInContext('refresh()',ctx);assert.equal(get('quest-title').textContent,'Vida em TaquaCity');assert.equal(get('cash').textContent,'20');assert.equal(calls,3);
console.log('PASS: actual HUD refresh startup, campaign, pinned mission and city; progress import remains callable');
