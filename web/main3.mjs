import {keepScreenAwake} from './wake-lock.mjs';
import {NPC_ATLASES,npcArt,npcArtKeys,npcFrame,drawNPCActivity} from './npc-art.mjs';
import {pupilScene,pupilSceneLabel} from './npc-activities.mjs';
import {interiorState,interiorLights,interiorNight,useInterior,drawInteriorActivity,freeSpawn} from './interior-engine.mjs';
import {advanceClockMinute} from './game-clock.mjs';
import {NIGHT,BED,rafaelRoutine,onBench,atHome,sampleRafaelRoute,rafaelWalkFrame,canSleep,wakeTarget,minutesUntilDawn,settleRest,sanitizeNight,rested,restFrame,REST_DURATION} from './night-routine.mjs';
import {APPAREL_ATLASES,SPORTSWEAR,apparelFrame} from './apparel.mjs';
import {WORKOUTS,startWorkout,advanceWorkout,workoutFrame,cancelWorkout,workoutStatus,settleWorkout} from './workout.mjs';
import {startBusTrip,advanceBusTrip,setBusDestination,busFrame,busStatus,busPhase,TRANSIT_APRON_DEPTH} from './transit.mjs';
import {drawBus} from './bus-art.mjs';
import {CITY_RULES,CITY_SPAWN,CITY_ROOMS,DRESSES,cityState,cityScene,isCityScene,enterCityRoom,exitCityRoom,visitCity,leaveCity,rememberCityPosition,workCredit,settlePersonalSalary,purchaseDress,equipDress,activeDress,cityTrain,fitnessActive,personalLedgerLabel,salaryStatus} from './city.mjs';
import {collectionReady,stationaryTime,collectionMovement,collectionBlocked,collectionContext} from './collection.mjs';
import {GAME_VERSION,RELEASE_DESCRIPTION,isNewerVersion,updateKind,queryWorkerVersion} from './version.mjs';
import {journal,missionState,syncMissions,pinnedMission,personalMissionFocus,pinMission,claimMission,delegateMission,eligibleWorkers,missionTitle,SEASONS,missionEvent} from './mission-engine.mjs';
import {beginEncounter,stepEncounter,encounterFrame,encounterVisualFrame,ENCOUNTER_DURATION,encounterApproach,advanceBenchGaze} from './couple-animation.mjs';
import {EXPANSION,EXPANSION_ROOMS,expansionStatus,campusBounds,hasExpansionRoom,canExpand,expandCampus,canBuildExpansion,buildExpansionRoom,expansionComplete,claimExpansion} from './expansion.mjs';
import {careNeed,actionableNeed,completeNeed,finishPupilActivity,routineLocation} from './routines.mjs';
import {startReport,currentReport,closeReport,CASH_CATEGORIES} from './management.mjs';
import {journeyGoal,journeyStep} from './journey.mjs';
import {careerStatus,claimCareer} from './career.mjs';
import {scheduledWork,routineCare} from './work-cycle.mjs';
import {dailyStatus,claimDaily,settleExpiringRewards,recordLesson,missionGuide,eventGoal} from './missions.mjs';
import {LOVE,loveStatus,chooseLoveMoment,completeLoveEncounter,bondStatus,LOVE_MOMENTS,loveCaption,seatedActor,seatedLabelPoint,seatedHit,timeLabel} from './romance.mjs';
import {labelPosition,showWorldLabel,stableLabelPosition,placeWorldLabel,patchHUD} from './hud-layout.mjs';
import {SUPPLIES,schoolStock,supplyNetwork,depositSupply,withdrawSupply,orderSupply,schoolProjects,claimProject,recordSchoolActivity,staffBlockReason,serveSchoolMeal} from './school-stock.mjs';
import {canInteract,markerHeight,planWalk,MARKER_RADIUS,segmentFree,groundOffset} from './navigation.mjs';
import {mapHTML} from './local-map.mjs';
import {GameAudio,audioSettings} from './audio.mjs';
import {spatialCollision,makeQuality,adaptQuality,FramePacer,FixedStepper,PoseCache,GameLoop,FrameStats,CallbackDiagnostics,RATE_OPTIONS,cameraFollow,smoothValue,MotionTrack,npcVisualPosition,npcMotionSample,sceneLights} from './performance.mjs';
import {life,profile,SHIFTS,salary,changeShift,isAbsent,isOnDuty,cover,settleDay,payDebt,needsTick,meetNeed,calendar,eventProgress,claimEvent,decorFor,decorate,DECOR} from './life.mjs';
import {validateSnapshot,downloadSnapshot} from './save-tools.mjs';
import {createSaveRepository} from './save-repository.mjs';
const saveRepository=createSaveRepository();
import {operations,periodAt,weatherAt,PERIODS,personnel,PRIORITY_NAMES,setPriority,train,maintain,roomRank,upgradeRoom,ROOM_NAMES,recordAction,tickOperations,weekly,claimWeekly,remoteSlot,canUseUniform,UNIFORM_LEVELS,nightFactor} from './school.mjs';
import {Renderer,SoftwareRenderer,Mesh,route,lerp,rgb,uniformTint,spriteProjection} from './engine.mjs';
import {makeWorld,character,crown,wavingFlag} from './world.mjs';
import {SLEEP_ATLAS,COUPLE_ATLAS,COUPLE_MOTION,coupleMotionFrame,restBreath,advanceRestVisual,sleepingSprite,coupleBedSprite,restCamera,snapBedYaw} from './bed-sprites.mjs';
import {advanceGait,gaitFrame,facingEight,panoramaHalf,sampleActorPose} from './animation.mjs';
import {bindFloatingJoystick} from './joystick.mjs';
import {createNPCs,tickNPCGroup,npcStats,motivateNPC,STUDENTS,npcVisible,npcPresent} from './npc.mjs';
import {UPGRADES,ITEMS,OUTFITS,OUTFIT_NAMES,CAMPUSES,STAFF,EVENTS,QUESTS,BADGES,DEFAULT,total,money,recyclingValue,addItem,recycle,cook,serve,organize,buy,progress,campusBuildings,reputation,unlockCampus,changeCampus,hireStaff,staffWork,canHire,resourceAvailable,resourceLevel,completeStaffTask,gardenIncome,resumeLocation,ingredientSource,mealServiceArea,MAX_BAG,upgradeBag,discardItem} from './model.mjs';
const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const screenAwake=keepScreenAwake();
function showLoading(){screenAwake.stop();document.documentElement.classList.add('booting');$('game').inert=true;$('game').setAttribute('aria-hidden','true');$('loading').hidden=false}
function revealGame(){screenAwake.start();document.documentElement.classList.remove('booting');$('game').inert=false;$('game').removeAttribute('aria-hidden');$('loading').hidden=true}
function loadingStep(value,message){$('loading-stage').textContent=message;$('loading-percent').textContent=value+'%';$('loading-fill').style.width=value+'%';$('loading-track').setAttribute('aria-valuenow',value)}
function loadingFailure(message){showLoading();loadingStep(0,message);$('loading-tip').textContent='Seu progresso está salvo neste navegador. Tente o modo de compatibilidade.';$('legacy').hidden=false;$('legacy').onclick=()=>location.href='legacy.html'}
let s=saveRepository.load(),renderer,canvas=$('scene');{let mode=new URLSearchParams(location.search).get('modo');if(mode==='leve'||mode==='cpu'){s.graphics=mode==='cpu'?'cpu':'light';saveRepository.save(s);let url=new URL(location.href);url.searchParams.delete('modo');history.replaceState(null,'',url)}}
function freshCanvas(){let c=canvas.cloneNode(false);canvas.replaceWith(c);canvas=c;return c}
const initialLocation=resumeLocation(s);
let world=null,area=initialLocation.area,p={x:initialLocation.x,z:initialLocation.z},velocity={x:0,z:0},path=[],targetNode=null,near=null,joy={x:0,z:0},keys={},angle=.65,walking=false,t=0,last=performance.now(),lastSave=Date.now(),lastAuto=0,lastGarden=Date.now(),clockCarry=0,zoom=1,follow=true,spin=.78,cam={x:10,z:10},modal='',toastTimer,hold=false,labels=new Map(),avatarLabel,npcState=[],moveTarget=null,dirty=true,paused=false,saveError=false,routeStall=0,lastP={...p};
let loveScene=0,loveEncounter=null,lovePhase=-1,journey=null,coupleEncounter=null,coupleArt=false,coupleFacing=0;
let busTrip=null,busVisual=null,busSafe=null;
let restScene=null,rafaelRouteCache=null,rafaelWalkFacing=0;
let stationary=0,benchGaze={looking:false,elapsed:0},gymSession=null,gymVisual=null,gymView=null,gymWorkout='cardio';
const outside=()=>area==='campus'||area==='city';
const mobile=()=>innerWidth<700||matchMedia('(pointer:coarse)').matches;
let quality=makeQuality(mobile(),false,s.graphics==='light'?'eco':s.quality||'auto',s.frameRate||0),realFps=0,collision=null,sceneRevision=0,nearId=null,lightFocus=null,aiCarry=0;
const pacer=new FramePacer(),stepper=new FixedStepper(),poses=new PoseCache(),frameStats=new FrameStats(),callbackStats=new CallbackDiagnostics();
const motion=new MotionTrack(p);let renderP={...p},previousPose={angle,gait:0};
function snapMotion(){motion.snap(p);renderP={...p};previousPose={angle,gait}}
const gameLoop=new GameLoop(frame);
function syncLoop(){gameLoop.setMode(!started||paused||document.hidden?'off':modal?'menu':'play')}
let profileRenderer=null,profileAngle=0,npcLabels=new Map(),lastLevel=s.level,gait=0;
function currentEvent(){return calendar(s)}
function ensureDaily(){return dailyStatus(s)}
ensureDaily();operations(s);weekly(s);life(s);eventProgress(s);supplyNetwork(s);startReport(s);
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2600)}
function gain(msg,kind='activity'){if(kind==='collection'&&collectionBlocked(collectionState()))return;let el=$('gain');el.dataset.kind=kind;el.textContent=msg;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')}
function clearCollectionFeedback(){let el=$('gain');if(el.dataset.kind==='collection'){el.classList.remove('pop');el.textContent='';delete el.dataset.kind}}
function movementIntent(){return collectionMovement({pathLength:path.length,keys,joy,velocity,pointerActive:floating?.isActive()})}
function collectionState(){return {walking,moving:movementIntent(),encounter:!!loveScene||!!busTrip||!!gymSession||!!restScene,modal:!!modal,paused,stationary}}
function activeNear(){return busTrip||gymSession||restScene?null:collectionContext(near,collectionState())}
function interruptCollection(){stationary=0;hold=false;clearCollectionFeedback();if(world&&near?.kind==='collect'&&nearId===near.id)nearest()}
function mayCollect(n,manual=false){return collectionReady({...collectionState(),near:n,automatic:s.autoCollect,holdNode:hold,manual})}
audioSettings(s);
const gameAudio=new GameAudio(()=>s,()=>({hidden:document.hidden,outdoor:outside(),night:nightFactor(s.minutes)>=.5}));
// The foreground mixer deliberately creates no HTML audio elements in normal mode.
const syncAmbience=()=>gameAudio.sync(),sfx=(type='collect')=>gameAudio.effect(type);
document.addEventListener('pointerdown',()=>gameAudio.unlock(),{passive:true});document.addEventListener('keydown',()=>gameAudio.unlock());document.addEventListener('touchend',()=>gameAudio.unlock(),{passive:true});document.addEventListener('visibilitychange',syncAmbience);window.addEventListener('pagehide',()=>gameAudio.setPageActive(false));window.addEventListener('pageshow',()=>gameAudio.setPageActive(true));window.addEventListener('focus',syncAmbience);
document.addEventListener('click',e=>{gameAudio.unlock();if(e.target.closest('button')&&!e.target.closest('#labels'))sfx('click')});

function persist(){const saved=busSafe||gymSession?.spec.safe||p;if(isCityScene(area))rememberCityPosition(s,saved);syncMissions(s);let now=Date.now();if(world){gardenIncome(s,now-lastGarden);lastGarden=now;}if(world)s.location={campus:s.campus,area,x:saved.x,z:saved.z};if(!saveRepository.save(s)&&!saveError){saveError=true;toast('Não foi possível salvar neste navegador.')}lastSave=Date.now()}
function refresh(){syncCompactHUD();let awards=progress(s);syncMissions(s);if(s.level>lastLevel){let unlocked=STAFF.filter(a=>a.minLevel>lastLevel&&a.minLevel<=s.level).map(a=>a.role);if(unlocked.length)toast('Novo funcionário disponível: '+unlocked.at(-1));let fresh=STUDENTS.some(a=>a.level>lastLevel&&a.level<=s.level);if(fresh){let known=new Set(npcState.map(n=>n.id));for(let n of createNPCs(s,world,findFree,[...npcState,p]))if(!known.has(n.id))npcState.push(n);syncNPCArt();createNPCLabels()}lastLevel=s.level;updateLocks();}if(awards.length){let reward=awards.reduce((sum,a)=>sum+a.reward,0);toast((awards.length>1?awards.length+' missões concluídas':'Missão concluída')+'! +'+reward+' de verba 🎉');gain('+'+reward+' 🪙');sfx('reward');persist()}for(let b of BADGES)if(b.done(s)&&!s.achievements.includes(b.id)){s.achievements.push(b.id);toast('Conquista: '+b.name+' '+b.icon)}
 const city=isCityScene(area),q=QUESTS[s.quest],guide=missionGuide(s),pinned=city?personalMissionFocus(s):missionState(s).pinned&&pinnedMission(s);
 const values={cash:money(city?cityState(s).balance:s.cash),'cash-label':city?'Carteira':'Verba','cash-icon':city?'👛':'🪙',bag:total(s)+'/'+s.capacity,level:s.level};
 let title,description,percent,counter,reward,guideText,guideTitle;
 if(pinned){title=pinned.title;description=pinned.steps.filter(x=>x.value<x.goal).map(x=>x.label).join(' · ')||'Pronto para resgatar';percent=pinned.percent;counter=pinned.percent+'%';reward=(pinned.personal?'👛 ':'🪙 ')+pinned.reward;guideText=city?(pinned.ready?'Resgatar recompensa →':'Ir para atividade →'):'Diário de missões →';guideTitle=pinned.desc}
 else if(city){title='Vida em TaquaCity';description='Explore a cidade e cuide da Kátia.';percent=100;counter='Missões pessoais concluídas';reward='✓';guideText='Conhecer a cidade →';guideTitle='Locais de TaquaCity'}
 else{const value=q?q.value(s):0;title=q?q.title:'Escola dos sonhos';description=q?q.desc:'Continue a cuidar da comunidade escolar.';percent=q?Math.min(100,value/q.goal*100):100;counter=q?Math.min(q.goal,value)+' / '+q.goal:'Concluído';reward=q?'🪙 '+q.reward:'🏆';guideText=guide.label+' →';guideTitle=guide.detail}
 patchHUD($,{...values,'quest-title':title,'quest-text':description,'quest-counter':counter,'quest-reward':reward,'mission-guide':guideText},{'mission-guide':{title:guideTitle},'quest-progress':{width:percent+'%'}});dirty=false}

let clockKey='',periodKey='',lastNight=0;
function updateClock(){let min=s.minutes%1440,h=Math.floor(min/60),m=min%60,weather=weatherAt(s.day),period=periodAt(min),key=s.day+':'+min;if(key!==clockKey){clockKey=key;$('clock').textContent=(h<6||h>=19?'🌙 ':weather.icon+' ')+String(h).padStart(2,'0')+':'+String(Math.floor(m)).padStart(2,'0');$('day').textContent='Dia '+s.day;$('event-name').textContent=isCityScene(area)?'Vida na cidade':period.label;$('game').classList.toggle('rainy',outside()&&weather.id==='rain'&&h>=6&&h<19);$('game').classList.toggle('cloudy',weather.id==='cloud');$('game').classList.toggle('night',nightFactor(min)>.25);let k=s.day+':'+period.id;syncAmbience();if(!isCityScene(area)&&periodKey&&periodKey!==k){toast(period.icon+' '+period.label);if(period.id==='break'||period.id==='class'||period.id==='departure')sfx('bell')}periodKey=k}lastNight=nightFactor(min);return lastNight}
function isSolid(x,z,r=.28){return collision?collision(x,z,r):false}
function findFree(pos){if(!isSolid(pos.x,pos.z))return pos;let best=null;for(let z=.8;z<world.bounds.d-.5;z+=.35)for(let x=.8;x<world.bounds.w-.5;x+=.35)if(!isSolid(x,z)){let d=dist(pos,{x,z});if(!best||d<best.d)best={x,z,d}}return best||{x:world.bounds.w/2,z:world.bounds.d-.9}}
function clearMove(){path=[];targetNode=null;moveTarget=null;velocity={x:0,z:0};walking=false;routeStall=0;snapMotion()}
function resetNPC(preserve=false){let previous=new Map((preserve?npcState:[]).map(n=>[n.id,n]));poses.clear();npcState=createNPCs(s,world,findFree,[p]);syncNPCArt();aiCarry=0;let occupied=[p];for(let n of npcState){let old=previous.get(n.id);if(old){let pos=freeSpawn(world,findFree(old),[...occupied,...npcState.filter(o=>o!==n)],isSolid);if(pos){n.x=pos.x;n.z=pos.z;}n.angle=old.angle;n.gait=old.gait;n.wait=.2;n.status='Reorganizando a rotina'}occupied.push(n);n.prevX=n.x;n.prevZ=n.z;n.prevAngle=n.angle;n.prevGait=n.gait||0}}
function installStaticMesh(){if(!renderer.software){renderer.setStatic(world.mesh);return}let mesh=new Mesh(.52);mesh.append(world.mesh);for(let tree of world.mesh.animatedTrees||[])crown(mesh,tree.x,tree.z,tree.scale,0);for(let flag of world.mesh.flags||[])wavingFlag(mesh,flag.x,flag.z,0);renderer.setStatic(mesh)}
function rebuild(){rafaelRouteCache=null;stationary=0;benchGaze={looking:false,elapsed:0};clockKey='';clearCollectionFeedback();loveScene=0;loveEncounter=null;lovePhase=-1;let preserve=world?.area===area&&world?.campusId===s.campus;coupleEncounter=null;world=makeWorld(s,area,{coupleArt});world.campusId=s.campus;collision=spatialCollision(world.blocks,world.bounds);sceneRevision++;nearId=null;near=null;hold=false;lightFocus=null;installStaticMesh();renderer.lights=interiorLights(world,s);p=findFree(p);snapMotion();resetNPC(preserve);createLabels();nearest();$('world-title').textContent=world.title.toUpperCase();updateDock();dirty=true}
function createLabels(){let el=$('labels');el.replaceChildren();labels.clear();for(let n of world.nodes){let b=document.createElement('button');b.type='button';b.className='world-label'+(n.kind==='build'?' locked':'');b.textContent=n.icon+' '+n.label+(n.kind==='build'?' · '+n.cost:'');b.setAttribute('aria-label',n.kind==='build'?'Construir '+n.label:n.label);b.dataset.node=n.id;b.style.display='none';b.onclick=()=>{if(modal)return;navigate(n)};el.append(b);labels.set(n.id,b)}avatarLabel=document.createElement('div');avatarLabel.className='world-label avatar';avatarLabel.textContent='KÁTIA';avatarLabel.style.display='none';el.append(avatarLabel);createNPCLabels();updateLocks()}
function lockLevel(n){return Math.max(n.minLevel||1,n.kind==='collect'?resourceLevel(n.item):1)}
function updateLocks(){for(let n of world.nodes){let b=labels.get(n.id);if(!b)continue;let level=lockLevel(n);b.classList.toggle('locked',n.kind==='build'||s.level<level);b.textContent=(s.level<level?'🔒 ':n.kind==='collect'?'':n.icon+' ')+n.label+(s.level<level?' · Nv. '+level:n.kind==='build'?' · '+n.cost:'')}}
function createNPCLabels(){for(let b of npcLabels.values())b.remove();npcLabels.clear();for(let n of npcState){let b=document.createElement('button');b.className='world-label npc-label';b.type='button';b.style.display='none';b.onclick=()=>walkToNPC(n);$('labels').append(b);npcLabels.set(n.id,b)}}
function walkToNPC(n){if(n.cityActor&&npcPresent(s,n)){toast(n.name+' · '+n.status);return}if(modal)closePanel();if(!npcPresent(s,n)){toast('Pessoa fora do expediente.');return}let goal={x:n.x,z:n.z,id:'npc:'+n.id,kind:'encourage',icon:'💬',label:n.name,npcId:n.id};navigate(goal)}
let hudRects=[];
function measureHUD(){
 const game=$('game').getBoundingClientRect();
 hudRects=[...document.querySelectorAll('.top,.mission,.clock,.cam,.actions,.dock')].map(el=>{const r=el.getBoundingClientRect();return {x:r.left-game.left,y:r.top-game.top,w:r.width,h:r.height}}).filter(r=>r.w>0&&r.h>0);
}
if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(measureHUD);for(const el of document.querySelectorAll('#game,.top,.mission,.clock,.cam,.actions,.dock'))observer.observe(el)}
window.addEventListener('resize',measureHUD);window.visualViewport?.addEventListener('resize',measureHUD);
function drawNPCLabels(taken=[],small=mobile()){
 const candidates=[];
 for(const n of npcState){
  const b=npcLabels.get(n.id);if(!b)continue;
  if(!npcPresent(s,n)){b._layout=null;placeLabel(b,0,0,false);continue}
  const needs=!n.cityActor&&npcStats(s,n.id).morale<35;
  if(!needs&&dist(p,n)>=(b._layout?.slot!=null?2.7:2.5)){placeLabel(b,0,0,false);continue}
  candidates.push({n,b,needs});
 }
 candidates.sort((a,b)=>Number(b.needs)-Number(a.needs)||a.n.id.localeCompare(b.n.id));
 for(const {n,b,needs} of candidates){
  const visual=npcVisualPosition(n,aiCarry),q=renderer.project(visual.x,(npcArt(n).height+.10)+groundOffset(world,visual),visual.z),txt=(needs?'💬 ':n.student?'🎒 ':'')+n.name+(needs?' · Incentivar':'');
  const pos=settleLabel(b,q,txt.length*(small?8:8.5)+25,28,taken);
  b.classList.toggle('needs-incentive',needs);placeLabel(b,pos?.x||0,pos?.y||0,!!pos);
  if(pos){taken.push(pos.box);if(b.textContent!==txt)b.textContent=txt;const aria=n.cityActor?n.name+' · '+n.status:(needs?'Incentivar ':'Conversar com ')+n.name;if(b.getAttribute('aria-label')!==aria)b.setAttribute('aria-label',aria)}
 }
}
function enter(a){let old=area;area=a;syncAmbience();clearMove();if(a!=='campus'){p={x:5,z:6.85};if(!s.visited.includes(a))s.visited.push(a);cam={x:5,z:4.5};zoom=1;follow=false;toast('Você entrou em '+({admin:'Secretaria',classroom:'Sala de aula',kitchen:'Cozinha',library:'Biblioteca',lab:'Laboratório',canteen:'Refeitório',arts:'Sala de artes',music:'Sala de música'}[a]||a))}
 else{let campus=makeWorld(s,'campus'),n=campus.nodes.find(n=>n.kind==='enter'&&n.area===old);p=n?{x:n.x,z:n.z}:s.campus==='jardim'?{x:12.2,z:14.3}:{x:9.6,z:12.3};cam={x:p.x,z:p.z};follow=true;zoom=1;toast('De volta ao pátio')}rebuild();persist()}
function visitCampus(id){journey=null;if(!changeCampus(s,id))return;leaveCity(s);closePanel();area='campus';clearMove();p=id==='jardim'?{x:12.2,z:14.3}:{x:9.6,z:12.3};cam={x:p.x,z:p.z};follow=true;zoom=1;spin=.78;rebuild();persist();toast('Você chegou à '+CAMPUSES.find(c=>c.id===id).name)}

function syncBusHUD(){
 const phase=busTrip?busPhase(busTrip):'',game=$('game'),el=$('bus-travel');game.classList.toggle('in-transit',!!busTrip);
 if(phase)game.dataset.busPhase=phase;else delete game.dataset.busPhase;
 el.hidden=phase!=='travel';if(!el.hidden)$('bus-travel-title').textContent='A caminho de '+busTrip.destination;
 nearest();
}
function startTransit(n){
 if(busTrip||!world.busStop||n.id!==world.busStop.id)return false;
 floating?.cancel();keys={};joy={x:0,z:0};clearMove();interruptCollection();
 busSafe={...world.busStop.boarding};busTrip=startBusTrip(world.busStop,p,world.busStop.destination);busVisual=busFrame(busTrip);
 follow=true;zoom=1;toast('Ônibus a caminho. Aguarde na parada.');persist();syncBusHUD();return true;
}
function swapTransit(){
 if(!busTrip)return false;const outbound=area==='campus';
 if(outbound){if(!visitCity(s))return false;area='city';p={...CITY_SPAWN}}
 else if(area==='city'){leaveCity(s);area='campus';const gate=makeWorld(s,'campus',{coupleArt}).nodes.find(v=>v.id==='city-gate');p={x:gate.x,z:gate.z}}
 else return false;
 busSafe={...p};cam={...p};zoom=1;follow=true;lastP={...p};clearMove();rebuild();
 setBusDestination(busTrip,world.busStop);busVisual=busFrame(busTrip);busSafe={...world.busStop.boarding};p={...busSafe};snapMotion();syncAmbience();persist();return true;
}
function finishTransit(success=true){
 const destination=busTrip?.destination;p={...(busSafe||p)};busTrip=null;busVisual=null;busSafe=null;clearMove();stationary=0;syncBusHUD();persist();
 if(!success){journey=null;toast('Não foi possível concluir a viagem. Tente novamente.');return}
 toast(destination==='DobraCity'?'De volta à escola! Uniforme restaurado.':'Bem-vinda a TaquaCity! 🚌');
 if(journey)advanceJourney();
}
function tickTransit(dt){
 if(!busTrip)return;const events=advanceBusTrip(busTrip,dt);
 for(const event of events){if(event==='arriving'&&!swapTransit()){finishTransit(false);return}if(event==='opening'||event==='opening-destination')sfx('busHorn');if(event==='done'){finishTransit();return}}
 const old={...p};busVisual=busFrame(busTrip);p={...busVisual.player};walking=busVisual.walking;const length=dist(old,p);
 if(walking&&length>.0001){angle=Math.atan2(p.x-old.x,p.z-old.z);gait=advanceGait(gait,length)}
 if(events.length)syncBusHUD();
}
function enterCityInterior(room){
 if(area!=='city'||!enterCityRoom(s,room))return;clearMove();area=room;p={...cityState(s).position};cam={x:6,z:5};zoom=1;follow=false;spin=.78;lastP={...p};angle=Math.PI;rebuild();syncAmbience();persist();toast('Você entrou em '+CITY_ROOMS[room].title)
}
function leaveCityInterior(){
 if(!exitCityRoom(s))return;clearMove();area='city';p={...cityState(s).position};cam={...p};zoom=1;follow=true;spin=.78;lastP={...p};rebuild();syncAmbience();persist();toast('De volta às ruas de TaquaCity')
}
function goCityNode(id,station=null){
 if(loveScene||busTrip||gymSession||restScene)return;closePanel();if(isCityScene(area)&&id==='city-gate'){showPanel('cityGuide');return}
 const local=station||{boutique:'boutique-counter',gym:'gym-cardio',home:'home-wardrobe'}[id]||null;
 journey=journeyGoal(id,local,({boutique:'Boutique dos Vestidos',gym:'Academia Movimento',home:'Casa da Kátia','city-square':'Praça de TaquaCity','city-gate':'ponto de ônibus para TaquaCity','city-return':'ponto de ônibus para DobraCity','city-exit':'rua'})[id]||id);advanceJourney();nearest()
}
function nearbyCityNode(id){return isCityScene(area)&&world.nodes.some(n=>n.id===id&&canInteract(p,n)&&segmentFree(p,n,isSolid))}
function nearbyGymStation(){return area==='city-gym'&&world.nodes.some(n=>n.kind==='cityWorkout'&&n.workout===gymWorkout&&canInteract(p,n)&&segmentFree(p,n,isSolid))}
// The activity lives in the simulation rather than a menu timer. In-progress
// animations save the marker, and only a fully completed session posts a charge.
function beginGym(){
 const c=cityState(s);if(gymSession||!nearbyGymStation()||!dressArtReady(SPORTSWEAR)||c.balance<CITY_RULES.gymCost||c.lastTrainingDay===s.day)return false;
 const next=startWorkout(gymWorkout,p);if(!next)return false;closePanel();floating?.cancel();clearMove();keys={};joy={x:0,z:0};interruptCollection();
 gymView={follow,zoom};gymSession=next;gymVisual=workoutFrame(next);follow=true;zoom=1;
 $('game').classList.add('in-workout');persist();nearest();return true;
}
function finishGym(){
 const session=gymSession;if(!session)return;const ok=session.rewarded===true;
 p={...session.spec.safe};gymSession=null;gymVisual=null;follow=gymView?.follow??false;zoom=gymView?.zoom??1;gymView=null;
 $('game').classList.remove('in-workout');delete $('game').dataset.workoutPhase;clearMove();stationary=0;dirty=true;persist();nearest();
 if(ok){sfx('reward');toast('Treino concluído! +10% de ritmo por 2 horas do jogo.');gain('−'+CITY_RULES.gymCost+' 👛 · Academia')}
 else toast('Treino encerrado sem cobrança.');
}
function tickGym(dt){
 if(!gymSession)return;const done=advanceWorkout(gymSession,dt);
 // Persist at the exercise boundary, not after the cosmetic dismount.
 if(settleWorkout(gymSession,()=>cityTrain(s))){dirty=true;persist()}
 if(done){finishGym();return}
 const before=p;gymVisual=workoutFrame(gymSession);p={...gymVisual.player};walking=gymVisual.walking;angle=gymVisual.angle;
 if(walking)gait=advanceGait(gait,Math.max(dist(before,p),gymVisual.stride*dt));
 $('game').dataset.workoutPhase=gymVisual.phase;nearest();
}
function stopGym(){if(gymSession&&cancelWorkout(gymSession)){gymVisual=workoutFrame(gymSession);nearest()}}


function navigate(n,guided=false){if(loveScene||busTrip||gymSession||restScene)return;if(!guided)journey=null;if(n.kind==='encourage'?dist(p,n)<1.5:canInteract(p,n)&&segmentFree(p,n,isSolid)){clearMove();arriveNode(n);return}setTarget({x:n.x,z:n.z},n)}
function advanceJourney(){
 const step=journeyStep(journey,area,world.nodes);
 if(!step){journey=null;clearMove();toast('Destino indisponível neste campus.');nearest();return}
 if(s.level<lockLevel(step.node)){journey=null;clearMove();toast('Disponível no nível '+lockLevel(step.node));nearest();return}
 navigate(step.node,true);
}
function arriveNode(n){
 if(!journey){interact(n);return}
 const step=journeyStep(journey,area,world.nodes);
 if(!step||step.node.id!==n.id){journey=null;interact(n);return}
 if(step.final){journey=null;interact(n);nearest();return}
 const before=area;interact(n);if(busTrip)return;if(area===before){journey=null;nearest();return}
 advanceJourney();
}
function cancelJourney(){journey=null;clearMove();nearest()}

function setTarget(goal,n=null){if(busTrip||gymSession||restScene)return;if(!n||n.kind==='encourage')goal=findFree(goal);if(dist(p,goal)<.08){clearMove();if(n)arriveNode(n);return}path=planWalk(p,goal,isSolid,world.bounds);moveTarget=goal;targetNode=n;routeStall=0;interruptCollection();if(!path.length){journey=null;clearMove();toast('Não há caminho livre até esse local.');nearest()}}
function clickGround(e){if(modal||loveScene||busTrip||gymSession||restScene)return;journey=null;let r=canvas.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top;if(world.rafaelBenchOccupied&&rafaelSeated.complete&&rafaelSeated.naturalWidth&&seatedHit(spriteProjection(renderer,rafaelSprite()),sx,sy)){let n=world.nodes.find(n=>n.kind==='romance');if(n){navigate(n);return}}let goal=renderer.groundAt(sx,sy);if(goal.x<-.3||goal.z<-.3||goal.x>world.bounds.w+.3||goal.z>world.bounds.d+.3)return;let n=world.nodes.find(n=>dist(goal,n)<.6);if(n)navigate(n);else setTarget({x:clamp(goal.x,.7,world.bounds.w-.7),z:clamp(goal.z,.7,world.bounds.d-.7)})}

function feedback(msg,amount=null){if(msg)toast(msg);if(amount!==null)gain(amount);sfx();dirty=true}
function collectNode(n,automatic=false){if(!mayCollect(n,!automatic)||!canInteract(p,n)||!segmentFree(p,n,isSolid))return;if(s.level<lockLevel(n)){if(!automatic)toast('Disponível no nível '+lockLevel(n));return}if(total(s)>=s.capacity){if(!automatic)toast('Mochila cheia! Recicle ou use os materiais.');return}let count=addItem(s,n.item);if(count){workCredit(s);gain('+'+count+' '+ITEMS[n.item].icon,'collection');if(!automatic)sfx();dirty=true}}
function interact(n){if(!n||loveScene||busTrip||gymSession||restScene)return;if(n.kind!=='encourage'&&(!canInteract(p,n)||!segmentFree(p,n,isSolid))){toast('Aproxime-se do ponto indicado.');return}if(n.kind==='cityTravel'||n.kind==='cityReturn'){startTransit(n);return}
 if(n.kind==='cityShop'){enterCityInterior('city-boutique');return}if(n.kind==='cityGym'){enterCityInterior('city-gym');return}if(n.kind==='cityHome'){enterCityInterior('city-home');return}if(n.kind==='cityExit'){leaveCityInterior();return}if(n.kind==='cityCatalog'){showPanel('boutique');return}if(n.kind==='cityRest'){beginRest();return}if(n.kind==='cityWardrobe'){showPanel(n.id==='boutique-fitting'?'fittingCatalog':'wardrobe');return}if(n.kind==='cityWorkout'){gymWorkout=n.workout;showPanel('gym');return}if(n.kind==='citySquare'){showPanel('citySquare');return}
 if(n.kind==='encourage'){let person=npcState.find(v=>v.id===n.npcId);if(!person||dist(p,person)>1.8){toast('Aproxime-se para conversar.');return}if(!npcPresent(s,person)){toast('Pessoa fora do expediente.');return}showPanel('dialog',person.id);return}if(s.level<lockLevel(n)){toast('Disponível no nível '+lockLevel(n));return}if(n.kind==='romance'){startLove();return}if(n.kind==='collect'){collectNode(n);lastAuto=Date.now();return}if(n.kind==='enter'){enter(n.area);return}if(n.kind==='exit'){enter('campus');return}if(n.kind==='build'){showPanel(EXPANSION_ROOMS.some(r=>r.id===n.id)?'expansion':'build',n.id);return}if(n.kind==='recycle'){showPanel('recycle');return}
 if(n.kind==='interiorControl'){const value=useInterior(s,area,n.control);if(value===null)return;renderer.lights=interiorLights(world,s);feedback(n.control==='lights'?(value?'Luzes acesas.':'Luzes apagadas.'):(n.label+(value?' ligado.':' desligado.')));nearest();persist();return}
 if(n.kind==='cook'){if(!cook(s)){toast(ingredientSource(s)==='garden'?'Colha 2 ingredientes na horta.':'Receba 2 ingredientes no pátio.');return}workCredit(s);feedback('Merenda preparada!','+1 🍲')}
 if(n.kind==='serve'){let n=serve(s,area);if(!n){toast('Prepare refeições na cozinha primeiro.');return}workCredit(s);recordAction(s,'serve');feedback('Refeição entregue!','+'+n+' 🪙')}
 if(n.kind==='organize'){let n=organize(s);if(!n){toast('Retire livros na estante primeiro.');return}workCredit(s);feedback('Livro organizado!','+'+n+' 🪙')}
 if(n.kind==='lesson'){let reward=recordLesson(s,area,n);if(!reward){toast('Atividade em andamento, aguarde alguns segundos.');return}workCredit(s);feedback('Atividade concluída!','+'+reward+' 🪙')}
 persist()}
function startLove(){if(!world.rafaelBenchOccupied||loveScene||restScene||!onBench(s.minutes)){toast('Rafael está a caminho de casa.');return}const status=loveStatus(s);if(status.cooldown){toast('Próximo encontro em '+timeLabel(status.cooldown)+'.');return}clearMove();floating?.cancel();joy={x:0,z:0};keys={};hold=false;loveEncounter=chooseLoveMoment(s,weatherAt(s.day).id);lovePhase=0;loveScene=LOVE.encounter;interruptCollection();if(coupleArt){let seat=world.romanceBench.katia;coupleEncounter=beginEncounter(p,{x:seat.x,z:world.romanceBench.z+1.05})}nearest();}
function tickLove(dt){if(!loveScene)return;loveScene=Math.max(0,loveScene-dt);if(coupleEncounter){const wasAlign=encounterFrame(coupleEncounter).pose==='align';const f=stepEncounter(coupleEncounter,dt*ENCOUNTER_DURATION/LOVE.encounter);
 if(wasAlign||f.pose==='align'){const next=encounterApproach(coupleEncounter,p,(a,b)=>segmentFree(a,b,isSolid));p=next.position;walking=next.walking;gait=advanceGait(gait,next.distance);if(next.angle!==null)angle=next.angle;if(next.done){walking=false;angle=0}}
 else walking=false;}
 if(loveScene<.001){loveScene=0;coupleEncounter=null;const result=completeLoveEncounter(s,loveEncounter);loveEncounter=null;lovePhase=-1;if(result){missionEvent(s,'romance');dirty=true;sfx('reward');toast((result.milestone?result.milestone.bond+'! ':'')+'Força do Amor ativada! +50% por 1 minuto.');persist()}nearest();return}
 const phase=loveScene>3.5?0:loveScene>1.5?1:2;if(phase!==lovePhase){lovePhase=phase;nearest()}
}
function syncCompactHUD(){ $('game').classList.toggle('compact-hud',s.compactHUD===true) }
function syncLoveHUD(){const status=loveStatus(s),el=$('love-boost');el.hidden=!status.active&&!rested(s);const label=status.active?'Força do Amor · '+timeLabel(status.active):'☀️ Descansada · +10% de ritmo';if(el.textContent!==label)el.textContent=label}
function nearest(){near=null;let d=Infinity;for(let n of world.nodes){let distance=dist(p,n);if(canInteract(p,n)&&distance<d&&segmentFree(p,n,isSolid)){d=distance;near=n}}for(let npc of npcState){if(npc.cityActor||!npcPresent(s,npc))continue;let distance=dist(p,npc);if(distance<1.7&&distance<d&&(npcStats(s,npc.id).morale<35||profile(s,npc.id).hunger>=75)){d=distance;near={id:'npc:'+npc.id,x:npc.x,z:npc.z,kind:'encourage',npcId:npc.id,icon:'💬',label:npc.name}}}const actionable=activeNear();if(nearId!==actionable?.id){labels.get(nearId)?.classList.remove('near');labels.get(actionable?.id)?.classList.add('near');nearId=actionable?.id}let title=isCityScene(area)?'Explore TaquaCity':'Explore a escola',sub='Caminhe até um local',ico='👟';if(actionable){let a={interiorControl:[near.label,interiorState(s,area)?.[near.control]?'Ligado · toque para desligar':'Desligado · toque para ligar',near.icon],cityTravel:['Embarcar para TaquaCity','Ponto de ônibus · viagem gratuita','🚌'],cityReturn:['Embarcar para DobraCity','Ponto de ônibus · voltar à escola','🚌'],cityShop:['Entrar na boutique','Explore a loja de vestidos','👗'],cityGym:['Entrar na academia','Explore os equipamentos','🏋️'],cityHome:['Entrar em casa','Guarda-roupa e descanso do casal','🏡'],cityRest:['Dormir com Rafael',canSleep(s)?'Momento de carinho · avançar até 06:00':atHome(s.minutes)?'Já descansou nesta noite.':'Rafael chega às 19:55.','🌙'],cityExit:['Sair para TaquaCity','Voltar à rua','🚪'],cityCatalog:['Escolher vestidos','Comprar com dinheiro pessoal','👗'],cityWardrobe:['Trocar de roupa','Abrir seu guarda-roupa','🪞'],cityWorkout:[near.label,'Sessão de treino pessoal','🏋️'],citySquare:['Praça de TaquaCity','Conhecer a cidade','🌳'],romance:['Sentar com Rafael',loveStatus(s).cooldown?'Disponível em '+timeLabel(loveStatus(s).cooldown):'Força do Amor · +50% por 1 min','❤️'],encourage:['Incentivar '+near.label,'Converse para recuperar motivação','💚'],collect:['Coletar '+ITEMS[near.item]?.name.toLowerCase(),total(s)>=s.capacity?'Mochila cheia · abra a mochila':s.level<lockLevel(near)?'Desbloqueia no nível '+lockLevel(near):s.autoCollect?'Pare aqui para coletar':'Pare e segure para coletar',near.icon],recycle:['Reciclar materiais','Troque por verba','♻️'],enter:['Entrar em '+near.label,'Acessar ambiente',near.icon],exit:['Voltar ao pátio','Sair do ambiente','🚪'],build:['Construir '+near.label,'Ver melhorias','🔨'],cook:['Preparar merenda','2 ingredientes → 1 refeição','🍳'],serve:['Servir refeição','Ganhe verba e satisfaça alunos','🍲'],organize:['Organizar livro','Ganhe verba','📚'],lesson:['Realizar atividade','Ganhe experiência e verba',near.icon]}[near.kind];[title,sub,ico]=a}
 if(journey){title='Indo: '+journey.label;sub='Toque para cancelar a rota';ico='📍'}if(loveScene){title=loveEncounter?.title||'Momento com Rafael';sub=loveCaption(loveEncounter,loveScene);ico='❤️'}if(busTrip){[title,sub]=busStatus(busPhase(busTrip),busTrip.destination);ico='🚌'}if(gymSession){[title,sub]=workoutStatus(gymSession,gymVisual);ico='🏋️'}const disabled=busTrip?true:gymSession?gymSession.cancelled||gymSession.completed:journey?false:!actionable||!!loveScene||(near.kind==='romance'&&!!loveStatus(s).cooldown)||(near?.kind==='collect'&&!mayCollect(near,true))||(near?.kind==='cityRest'&&!canSleep(s));patchHUD($,{'action-title':title,'action-sub':sub,'action-icon':ico},{action:{disabled:!!disabled}}) }
$('action').onclick=()=>{if(busTrip)return;if(gymSession){stopGym();return}if(journey){cancelJourney();return}if(activeNear()&&!hold){if(near.kind==='collect'&&total(s)>=s.capacity)showPanel('bag');else interact(near)}};$('action').onpointerdown=e=>{if(!journey&&activeNear()?.kind==='collect'&&mayCollect(near,true)){hold=near.id;lastAuto=0;$('action').setPointerCapture(e.pointerId)}};$('action').onpointerup=$('action').onpointercancel=$('action').onlostpointercapture=()=>{hold=false};
let nextNear=0;
function move(dt){if(busTrip||gymSession||restScene)return;if(modal||loveScene){if(!loveScene)walking=false;stationary=0;hold=false;clearCollectionFeedback();return}if(targetNode?.kind==='encourage'){let person=npcState.find(n=>n.id===targetNode.npcId);if(person&&moveTarget&&dist(person,moveTarget)>1.15){let n={...targetNode,x:person.x,z:person.z};setTarget({x:n.x,z:n.z},n)}}let prev={...p};let sx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0)+joy.x,sz=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0)+joy.z;
 let dx=0,dz=0;if(sx||sz){journey=null;path=[];targetNode=null;moveTarget=null;let m=Math.max(1,Math.hypot(sx,sz));sx/=m;sz/=m;dx=(sx*Math.cos(renderer.yaw)+sz*Math.sin(renderer.yaw));dz=(-sx*Math.sin(renderer.yaw)+sz*Math.cos(renderer.yaw))}
 else if(path.length){let q=path[0],d=dist(p,q);if(d<.08){path.shift();if(!path.length){let n=targetNode;clearMove();if(n)arriveNode(n);return}}if(path.length){let q=path[0],d=dist(p,q);dx=(q.x-p.x)/Math.max(d,.01);dz=(q.z-p.z)/Math.max(d,.01)}}
 let boost=loveStatus(s).multiplier*(fitnessActive(s)?CITY_RULES.fitnessBoost:1),speed=3.6*boost*(rested(s)?NIGHT.boost:1);if(path.length===1)speed=Math.min(speed,Math.max(1,dist(p,path[0])*6)*boost);let acc=1-Math.exp(-dt*(dx||dz?15:19));velocity.x=lerp(velocity.x,dx*speed,acc);velocity.z=lerp(velocity.z,dz*speed,acc);if(path.length&&!(sx||sz)){let q=path[0],d=dist(p,q),step=Math.min(d,speed*dt);velocity.x=dx*step/dt;velocity.z=dz*step/dt}let nx=p.x+velocity.x*dt,nz=p.z+velocity.z*dt;if((dx||dz)&&!path.length)for(let n of npcState){if(!npcPresent(s,n))continue;let ax=nx-n.x,az=nz-n.z,d=Math.hypot(ax,az);if(d<.5&&d>.001){let k=Math.min(.5-d,dt*1.4);let x=nx+ax/d*k,z=nz+az/d*k;if(!isSolid(x,z)){nx=x;nz=z}}}if(!isSolid(nx,p.z))p.x=nx;else velocity.x=0;if(!isSolid(p.x,nz))p.z=nz;else velocity.z=0;let distance=dist(p,prev);walking=distance>dt*.18;if(walking){let old=gait;gait=advanceGait(gait,distance);if(gaitFrame(old)!==gaitFrame(gait)&&gaitFrame(gait)%2===0)sfx('step')}if(walking){let desired=Math.atan2(velocity.x,velocity.z),diff=Math.atan2(Math.sin(desired-angle),Math.cos(desired-angle));angle+=diff*Math.min(1,dt*15)}
 if(path.length){if(dist(p,lastP)<.005)routeStall+=dt;else routeStall=0;if(routeStall>1.0){let q=moveTarget,n=targetNode;clearMove();if(q)setTarget(q,n)}}lastP={...p};const moving=movementIntent();stationary=stationaryTime(stationary,dt,walking,moving);if(walking||moving){hold=false;clearCollectionFeedback()}let now=Date.now();if(now>=nextNear){nearest();nextNear=now+50;}if(hold&&hold!==near?.id)hold=false;if(!journey&&mayCollect(near)&&canInteract(p,near)&&segmentFree(p,near,isSolid)&&now-lastAuto>520/loveStatus(s,now).multiplier&&total(s)<s.capacity){lastAuto=now;collectNode(near,true)}}
function updateNPC(dt){if(modal)return;aiCarry+=dt;while(aiCarry>=.05){aiCarry-=.05;syncNPCArt();tickNPCGroup(npcState,s,world,.05,isSolid,(npc,value)=>{dirty=true;if(value)gain('+'+value+' 🪙 · '+npc.name,'income')},p)}}
let remoteMinute=-1;
function backgroundActivities(){let minute=s.day*1440+s.minutes;if(remoteMinute===minute)return;remoteMinute=minute;let active=new Set(npcState.filter(n=>!n.cityActor&&npcVisible(s,n)).map(n=>n.id));
 for(let id of [...s.staff,...STUDENTS.filter(a=>a.level<=s.level).map(a=>a.id)]){if(active.has(id)){remoteSlot(s,id,true);continue}let st=npcStats(s,id);if(needsTick(s,id,st))dirty=true;if(!isOnDuty(s,id))continue;
 const student=id.startsWith('student');if(routineCare(s,id,st,student))dirty=true;
 if(st.morale<35)continue;const need=actionableNeed(s,id,st);
 if(need){if(completeNeed(s,id,st,need).done)dirty=true;continue}
 if(student){if(finishPupilActivity(s,id,st).done)dirty=true;continue}
 if(!remoteSlot(s,id,false))continue;let value=scheduledWork(s,id);if(value){st.energy=Math.min(100,st.energy+personnel(s,id).training*3);recordAction(s,id);dirty=true}
 }}
function camera(dt){if(restScene){restCamera(renderer,world.rafaelBed);return}let aspect=renderer.width/Math.max(1,renderer.height),b=world.bounds,mx=b.w/2,mz=b.d/2;
 const weight=area==='city'?(mobile()?.82:.68):area==='campus'?.96:.65;let aim=follow?{x:lerp(mx,renderP.x,weight),z:lerp(mz,renderP.z,weight)}:{x:mx,z:mz};
 if(busTrip&&busVisual){const dock=busTrip.stop.dock,dx=clamp(busVisual.bus.x-dock.x,-3.4,3.4);aim={x:dock.x+dx*.42,z:lerp(busTrip.stop.boarding.z,dock.z,.50)}}
 if(gymSession)aim={x:lerp(mx,gymSession.spec.active.x,.75),z:lerp(mz,gymSession.spec.active.z,.75)};cam=cameraFollow(cam,aim,dt,follow&&area==='campus'?(renderer.software?.85:.40):0,6);
 let base=follow?(outside()?(mobile()?8.3:Math.min(12.6,10.5+aspect*.8)):(mobile()?5.4:5.8)):panoramaHalf(b.w,b.d,spin,renderer.pitch,aspect);
 if(busTrip)base=mobile()?8.1:6.7;if(gymSession)base=mobile()?4.4:4.8;renderer.half=smoothValue(renderer.half,base/(busTrip||gymSession?1:zoom),dt);renderer.target=[cam.x,.6,cam.z];let diff=Math.atan2(Math.sin(spin-renderer.yaw),Math.cos(spin-renderer.yaw));renderer.yaw=world.rafaelBed?snapBedYaw(spin):smoothValue(renderer.yaw,renderer.yaw+diff,dt,8);
 if(!lightFocus||dist(lightFocus,cam)>.7){lightFocus={...cam};renderer.lights=sceneLights(interiorLights(world,s),cam,renderer.software)}}
const placeLabel=placeWorldLabel;
function settleLabel(b,point,w,h,taken,steps=2){
 const result=stableLabelPosition(point,w,h,renderer,taken,performance.now(),b._layout,steps);
 b._layout=result.state;return result.pos
}
function drawLabels(){if(restScene)return;
 const r=renderer,seat=loveScene&&(!coupleArt||coupleCombined())&&world.romanceBench?.katia,rafaelRect=world.rafaelBenchOccupied?spriteProjection(r,rafaelSprite()):null,katiaRect=seat?spriteProjection(r,katiaSeatSprite()):null,q=katiaRect?{x:(katiaRect.left+katiaRect.right)/2,y:katiaRect.top-14}:r.project(renderP.x,2.65*(gymVisual?.scale||1)+groundOffset(world,renderP)+(gymVisual?.height||0),renderP.z),taken=[...hudRects];
 const hearts=$('love-hearts');hearts.hidden=!seat;if(seat){const point=r.project(world.romanceBench.x,2.1,seat.z);hearts.style.left=point.x+'px';hearts.style.top=point.y+'px';}
 const avatar=settleLabel(avatarLabel,{x:q.x,y:q.y-9},80,30,taken,0);
 placeLabel(avatarLabel,avatar?.x||0,avatar?.y||0,!!avatar&&(!busTrip||busVisual?.visible));if(avatar&&(!busTrip||busVisual?.visible))taken.push(avatar.box);
 if(rafaelRect) taken.push({x:rafaelRect.left+(rafaelRect.right-rafaelRect.left)*.25,y:rafaelRect.top,w:(rafaelRect.right-rafaelRect.left)*.5,h:(rafaelRect.bottom-rafaelRect.top)*.32});
 const small=mobile(),labelContext={focused:s.focusLabels,nearId:activeNear()?.id,targetId:targetNode?.id,journeyId:journey?.id};
 const order=[...world.nodes].sort((a,b)=>(a.id===near?.id?-3:0)-(b.id===near?.id?-3:0)||(a.kind==='build'?1:0)-(b.kind==='build'?1:0));
 for(const n of order){const b=labels.get(n.id);if(gymSession||(busTrip&&n.id!==world.busStop?.id)){b._layout=null;placeLabel(b,0,0,false);continue}if(!showWorldLabel(n,p,labelContext)){b._layout=null;placeLabel(b,0,0,false);continue}const w=b.textContent.length*(small?8:8.5)+26,h=small?28:32,point=n.kind==='romance'&&rafaelRect?seatedLabelPoint(rafaelRect,r.project(world.romanceBench.rafael.x,1.95,world.romanceBench.rafael.z).x,h):r.project(n.labelX||n.x,n.height,n.labelZ||n.z);const pos=settleLabel(b,point,w,h,taken);placeLabel(b,pos?.x||0,pos?.y||0,!!pos);if(pos)taken.push(pos.box)}
 drawNPCLabels(taken,small);
}
const environmentMesh=new Mesh(),actorMesh=new Mesh(),markerMesh=new Mesh();let environmentKey='',markerKey='';
function sceneryMesh(){let key=sceneRevision+':'+quality.detail.toFixed(2)+':'+Math.floor(t*(quality.software?7:12))+':'+s.day;if(key===environmentKey)return environmentMesh;environmentKey=key;let m=environmentMesh.clear(quality.detail);if(area==='campus'){let fx=s.campus==='jardim'?12.5:10,fz=s.campus==='jardim'?10:9.1;for(let i=0;i<(quality.software?3:6);i++){let a=i*Math.PI/3+t*.55,r=.38+Math.sin(t*2+i)*.17;m.sphere(fx+Math.cos(a)*r,.62+Math.abs(Math.sin(t*2+i))*.27,fz+Math.sin(a)*r,.055,.073,.055,'#bcf0e8',6,4)}}
 if(area==='campus'){
  let visible=(x,z,y)=>{let q=renderer.project(x,y,z);return q.x> -160&&q.x<renderer.width+160&&q.y> -180&&q.y<renderer.height+180};
  for(let tree of renderer.software?[]:world.mesh.animatedTrees||[])if(visible(tree.x,tree.z,2))crown(m,tree.x,tree.z,tree.scale,Math.sin(t*.82+tree.x)*.065);
  for(let f of renderer.software?[]:world.mesh.flags||[])if(visible(f.x,f.z,3.2))wavingFlag(m,f.x,f.z,t);
  if(currentEvent().name==='Festa junina'){let cx=s.campus==='jardim'?12.5:10,cz=s.campus==='jardim'?10:9.1;m.limb([cx-2.4,2.65,cz-1],[cx+2.4,2.65,cz-1],.018,'#8d7452',5);for(let i=0;i<8;i++){let x=cx-2.1+i*.6,y=2.5+Math.sin(t*1.8+i*.55)*.08;m.box(x,y,cz-1.0,.42,.21,.065,['#d87774','#edd07c','#75b3ae','#7d9acf'][i%4])}}
 }
 return m}
function nodeMarkers(){const actionable=activeNear(),key=sceneRevision+':'+(actionable?.id||'')+':'+(targetNode?.id||'');if(key===markerKey)return markerMesh;markerKey=key;const m=markerMesh.clear();
 for(const n of world.nodes){let y=markerHeight(world,n),active=actionable?.id===n.id,selected=targetNode?.id===n.id,r=MARKER_RADIUS+(active?.08:0);m.ellipse(n.x,y,n.z,r,r,selected?'#de9a45':active?'#2c8a72':'#759d86',16);m.ellipse(n.x,y+.008,n.z,r*.69,r*.69,selected?'#fff1af':active?'#e8ffe3':'#f6f1d5',16)}return m}
function dynamic(actors){let m=actorMesh.clear(quality.detail);if(restScene)return m;m.append(sceneryMesh());if(!restScene)m.append(nodeMarkers());drawInteriorActivity(m,world,s,t);if(busTrip)drawBus(m,busVisual,quality.detail);if(world.bedMesh&&!restScene)m.append(world.bedMesh);if(gymVisual?.belt){const z=2.85,x=gymSession.spec.active.x,offset=(gymVisual.belt*.82)%.195;for(let i=0;i<10;i++){const line=z-.97+i*.195+offset;if(line<z+.92&&line>z-.92)m.plane(x,.386,line,.94,.025,'#798688')}}
 if(moveTarget&&!world.nodes.some(n=>n.id===targetNode?.id)){let y=markerHeight(world,moveTarget);m.ellipse(moveTarget.x,y,moveTarget.z,.30,.30,'#fff1aa',16);m.ellipse(moveTarget.x,y+.008,moveTarget.z,.17,.17,'#6ab58b',16)}
 if(moveTarget){let from=renderP;for(const to of path){let d=dist(from,to);for(let i=.55;i<d-.25;i+=.75){let q={x:from.x+(to.x-from.x)*i/d,z:from.z+(to.z-from.z)*i/d};m.ellipse(q.x,markerHeight(world,q,.06),q.z,.055,.055,'#fff0ba',8)}from=to}}
 for(const {n,pos,elevation,sprite:art} of actors){const {x:nx,z:nz}=pos;
 if(art){m.ellipse(nx,.065+elevation,nz,n.student?.23:.30,n.student?.16:.20,'#788d72',10);drawNPCActivity(m,n,pos,elevation,t,reducedMotion.matches,pos)}
 else{
 let angleStep=Math.round(pos.angle*16/Math.PI)*Math.PI/16,phase=n.walking?pos.gait*1.55:t*.5+n.t,posePhase=Math.floor(phase*8)/8,morale=n.cityActor?100:npcStats(s,n.id).morale,mood=morale<35?0:morale>=70?100:50,detail=Math.round(quality.detail*20)/20,working=n.phase==='work',poseKey=[angleStep,posePhase,n.walking,working,mood,detail].join(':');let pose=poses.get(n.id,poseKey,()=>{let mesh=new Mesh(detail);character(mesh,0,0,angleStep,posePhase,n.walking,{scale:n.student?.73:.93,color:n.color,hair:n.hair,skin:n.student?'#d6a477':'#d9aa83',main:false,mood,working});return mesh});m.appendTranslated(pose,nx,nz,elevation);drawNPCActivity(m,n,pos,elevation,t,reducedMotion.matches,pos)
 }
 if(n.cargo)m.box(nx,.57+elevation,nz+.32,.28,.26,.26,'#dabb82');
 }if(!restScene&&(!busTrip||busVisual?.visible)&&(!loveScene||coupleArt&&!coupleCombined()))m.ellipse(renderP.x,.065+groundOffset(world,renderP),renderP.z,.38,.27,'#789d67',16);return m}
const spriteImage=new Image(),idleImage=new Image(),fallbackImage=new Image();let spriteReady=false,idleReady=false,diagonalReady=false,diagonalIdleReady=false;const diagonalImage=new Image(),diagonalIdle=new Image();diagonalImage.onload=()=>diagonalReady=true;diagonalIdle.onload=()=>diagonalIdleReady=true;diagonalImage.src='assets/katia-diagonal-walk.webp';diagonalIdle.src='assets/katia-diagonal-idle.webp';
spriteImage.onload=()=>spriteReady=true;idleImage.onload=()=>idleReady=true;
spriteImage.src='assets/katia-walk-v6.webp';idleImage.src='assets/katia-idle-v6.webp';fallbackImage.src='assets/katia.webp';
const dressImages=Object.fromEntries([['walk','katia-dress-walk-v10.webp'],['diagonal','katia-dress-diagonal-v10.webp'],['idle','katia-dress-idle-v10.webp']].map(([key,file])=>{const image=new Image();image.src='assets/'+file;return [key,image]}));
const apparelImages=Object.fromEntries(Object.entries(APPAREL_ATLASES).map(([key,atlas])=>{const image=new Image();image.src='assets/'+atlas.file;return [key,image]}));
const readyImage=i=>!!(i?.complete&&i.naturalWidth>0);
// NPC sheets are requested for visible actors only and released as rooms change.
const npcImages=new Map();let npcImageSignature='';
function syncNPCArt(visible=npcState.filter(n=>npcVisible(s,n))){
 const needed=new Set(visible.flatMap(npcArtKeys)),signature=[...needed].sort().join('|');
 if(signature===npcImageSignature)return;npcImageSignature=signature;
 for(const [key,img] of npcImages)if(!needed.has(key)){renderer?.releaseSpriteImage?.(img);npcImages.delete(key)}
 for(const key of needed)if(!npcImages.has(key)){const image=new Image();image.src='assets/'+NPC_ATLASES[key];npcImages.set(key,image)}
}
function actorSprite(n,pos,elevation){
 const base=npcArt(n),image=npcImages.get(base.key);if(!readyImage(image))return null;
 const frame=npcFrame(n,renderer.yaw,t,key=>readyImage(npcImages.get(key)),reducedMotion.matches,pos);
 return {x:pos.x,z:pos.z,height:frame.height,baseY:.07+elevation+frame.baseLift,image:npcImages.get(frame.key),cols:4,rows:4,col:frame.col,row:frame.row,flipX:frame.flipX};
}
function visibleNPCFrame(){
 if(restScene)return [];const actors=[];for(const n of npcState){if(!npcPresent(s,n))continue;const pos=npcMotionSample(n,aiCarry),elevation=groundOffset(world,pos),sprite=actorSprite(n,pos,elevation);
 // The complete projected silhouette (including tall sprites at high zoom)
 // must intersect the padded viewport. A center-point test clips heads/feet.
 const bounds=spriteProjection(renderer,sprite||{...pos,height:2.5,baseY:elevation+.07,cols:1,rows:1});
 if(bounds.right< -55||bounds.left>renderer.width+55||bounds.bottom< -80||bounds.top>renderer.height+80)continue;
 actors.push({n,pos,elevation,sprite})
 }return actors;
}

const dressArtReady=d=>d?.atlas?readyImage(apparelImages[d.atlas]):Object.values(dressImages).every(readyImage);
const fittingDress=id=>id===SPORTSWEAR.id?SPORTSWEAR:DRESSES.find(d=>d.id===id);
let fittingId='',fittingSource='boutique',fittingAngle=0,fittingWalking=false,fittingGait=0,fittingLast=0;
Promise.allSettled([...Object.values(dressImages),...Object.values(apparelImages)].map(i=>i.decode())).then(()=>{if(['boutique','wardrobe','fittingCatalog','fitting','gym'].includes(modal))showPanel(modal)});
function outfitArt(d,angle,pose='idle',step=0){
 if(!d||!dressArtReady(d))return null;
 if(d.atlas)return {image:apparelImages[d.atlas],...apparelFrame(d.atlas,angle,pose,step),outfit:null};
 const diag=angle%2,col=Math.floor(angle/2),outfit=d.tint?rgb(d.tint):null;
 return pose==='walk'?{image:diag?dressImages.diagonal:dressImages.walk,cols:4,rows:4,col,row:step,outfit}:{image:dressImages.idle,cols:4,rows:2,col:diag?[0,2,1,3][col]:col,row:diag?1:0,outfit};
}

const rafaelSeated=new Image(),katiaSeated=new Image();rafaelSeated.src='assets/rafael-seated.webp';katiaSeated.src='assets/katia-seated.webp';
let compass=0;function katiaSprite(){const pose=busTrip||gymSession?{angle,gait}:sampleActorPose(previousPose,{angle,gait},stepper.carry/stepper.step);compass=facingEight(pose.angle,renderer.yaw,compass);const walkCol=Math.floor(compass/2);let o=s.outfit?rgb(OUTFITS[s.outfit]||OUTFITS[0]):null,at={x:renderP.x,z:renderP.z,height:gymVisual?2.48*gymVisual.scale:busTrip&&busVisual?.elevation>0?2.48-busVisual.elevation*.40:2.48,baseY:.07+groundOffset(world,renderP)+(busVisual?.elevation||0)+(gymVisual?.height||0),outfit:o};
 const dress=activeDress(s);
 const art=gymVisual?outfitArt(SPORTSWEAR,compass,gymVisual.pose,gaitFrame(pose.gait)):outfitArt(dress,compass,walking?'walk':'idle',gaitFrame(pose.gait));
 if(art)return {...at,...art,height:gymVisual?2.48:at.height};
 if(compass%2&&diagonalReady){let d=Math.floor(compass/2);if(!walking&&diagonalIdleReady)return {...at,image:diagonalIdle,cols:2,rows:2,col:d%2,row:Math.floor(d/2)};return {...at,image:diagonalImage,cols:4,rows:4,col:d,row:walking?gaitFrame(pose.gait):1}}
 if(!walking&&idleReady)return {...at,image:idleImage,cols:4,rows:1,col:walkCol,row:0};
 if(spriteReady)return {...at,image:spriteImage,cols:4,rows:4,col:walkCol,row:walking?gaitFrame(pose.gait):1};
 return {...at,image:fallbackImage,cols:1,rows:1,col:0,row:0}}
const coupleImages=Object.fromEntries(['forward','waiting','lower','lean','sitting'].map(key=>{let img=new Image();img.src=key==='forward'?'assets/couple-forward-v10.webp':'assets/couple-'+key+'.webp';return [key,img]}));
function visualEncounterPose(){return encounterVisualFrame(coupleEncounter,stepper.carry/stepper.step).pose}
function coupleCombined(){return !!(coupleArt&&coupleEncounter&&['lower','lean','sitting'].includes(visualEncounterPose()))}
function coupleSprite(){let bench=world.romanceBench,pose=coupleCombined()?visualEncounterPose():loveScene||benchGaze.looking?'waiting':'forward';coupleFacing=facingEight(0,renderer.yaw,coupleFacing);return {x:bench.x,z:bench.z+.36,height:2.42,baseY:.07+groundOffset(world,bench),image:coupleImages[pose],cols:4,rows:2,col:coupleFacing%4,row:Math.floor(coupleFacing/4),outfit:coupleCombined()&&s.outfit?rgb(OUTFITS[s.outfit]||OUTFITS[0]):null}}
function rafaelSprite(){if(coupleArt)return coupleSprite();return seatedActor('rafael',world.romanceBench.rafael,rafaelSeated,renderer.yaw)}
function katiaSeatSprite(){if(coupleArt)return coupleCombined()?coupleSprite():katiaSprite();return seatedActor('katia',world.romanceBench.katia,katiaSeated,renderer.yaw,s.outfit?rgb(OUTFITS[s.outfit]||OUTFITS[0]):null)}
const rafaelWalking=new Image(),rafaelBedImage=new Image(),coupleBedImage=new Image();rafaelWalking.src='assets/rafael-walk-night-v10.webp';rafaelBedImage.src='assets/'+SLEEP_ATLAS.file;coupleBedImage.src='assets/'+COUPLE_ATLAS.file;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
// Large animation pages are never decoded in the school/city game loop.
// Prepare each page on idle before the encounter, and explicitly free it on exit.
let motionLoad=null;
const idleTask=fn=>typeof requestIdleCallback==='function'?requestIdleCallback(fn,{timeout:1200}):setTimeout(fn,50);
function syncBedroomMotion(){
 if(area!=='city-home'){
  if(motionLoad){for(const image of motionLoad.images)renderer.releaseSpriteImage?.(image);motionLoad=null;delete $('game').dataset.bedMotion}
  return;
 }
 if(reducedMotion.matches||motionLoad||restScene)return;
 const load={images:[],ready:false};motionLoad=load;$('game').dataset.bedMotion='loading';
 const next=()=>{
  if(motionLoad!==load||area!=='city-home')return;
  if(load.images.length===COUPLE_MOTION.files.length){load.ready=true;$('game').dataset.bedMotion='ready';return}
  const image=new Image();load.images.push(image);image.src='assets/'+COUPLE_MOTION.files[load.images.length-1];
  image.decode().then(()=>idleTask(()=>{
   if(motionLoad!==load||area!=='city-home')return;
   // Do not introduce texture upload spikes into an already-running romance.
   if(restScene){const wait=()=>{if(motionLoad!==load||area!=='city-home')return;if(restScene){setTimeout(wait,350);return}idleTask(prepare)};setTimeout(wait,350);return}
   prepare();
  })).catch(()=>{load.failed=true;if(motionLoad===load)$('game').dataset.bedMotion='fallback'});
  function prepare(){if(motionLoad!==load||area!=='city-home')return;if(!renderer.prepareSpriteImage?.(image)){setTimeout(()=>idleTask(prepare),250);return}next()}
 };
 idleTask(next);
}

function rafaelWalkSprite(){
 const phase=rafaelRoutine(s.minutes+clockCarry);if(phase.area!==area||!['schoolWalk','cityWalk'].includes(phase.id)||area==='campus'&&s.campus!=='municipal')return null;
 if(!rafaelWalking.complete||!rafaelWalking.naturalWidth)return null;
 if(!rafaelRouteCache||rafaelRouteCache.revision!==sceneRevision){
  const start=area==='campus'?{x:world.romanceBench.x,z:world.romanceBench.z+1.05}:world.nodes.find(n=>n.id==='home'),end=world.nodes.find(n=>n.id===(area==='campus'?'city-gate':'city-return'));
  const route=start&&end?planWalk(start,end,(x,z,r)=>isSolid(x,z,Math.max(r||.28,.36)),world.bounds):[];
  rafaelRouteCache={revision:sceneRevision,points:route.length?[start,...route]:[]};
 }
 // The city route starts at the house, so reverse its semantic direction.
 const pos=sampleRafaelRoute(rafaelRouteCache.points,phase.progress,area==='city'?!phase.reverse:phase.reverse);if(!pos)return null;
 rafaelWalkFacing=facingEight(pos.angle,renderer.yaw,rafaelWalkFacing);const col=Math.floor(rafaelWalkFacing/2);
 return {...pos,image:rafaelWalking,height:2.65,baseY:.07+groundOffset(world,pos),cols:4,rows:3,col,row:rafaelWalkFrame(pos.distance,phase.progress>.025&&phase.progress<.975)};
}
function sceneSprites(npcFrame){
 if(restScene){
  const breath=restBreath(restScene.elapsed,reducedMotion.matches);
  if(restScene.motionImages){const f=coupleMotionFrame(restScene.elapsed);return [coupleBedSprite(renderer,restScene.motionImages[f.page],f.cell,world.rafaelBed,COUPLE_MOTION,breath)]}
  return [coupleBedSprite(renderer,coupleBedImage,restFrame(restScene.elapsed).frame,world.rafaelBed,COUPLE_ATLAS,breath)]
 }
 const rafael=world.rafaelBed&&atHome(s.minutes)&&readyImage(rafaelBedImage)?sleepingSprite(renderer,rafaelBedImage,t,reducedMotion.matches,world.rafaelBed):world.rafaelBenchOccupied?rafaelSprite():rafaelWalkSprite();
 const actors=npcFrame.map(actor=>actor.sprite).filter(Boolean);
 if(busTrip&&!busVisual?.visible)return [...actors,rafael].filter(Boolean);
 if(coupleCombined()&&world.rafaelBenchOccupied)return [...actors,coupleSprite()];
 return [...actors,rafael,world.rafaelBenchOccupied&&loveScene&&!coupleArt?katiaSeatSprite():katiaSprite()].filter(Boolean)
}
let nextBookkeeping=0,renderAt=0,renderSamples=0,renderCost=0,renderWindow=0,lastModal='',renderedRevision=-1,screenW=0,screenH=0,nextHud=0,nextLabels=0,previousMinute=-1,meanFrameMs=0,nextPerf=0,lastCameraMotion=0;
const fpsMonitor=document.createElement('output');fpsMonitor.id='fps-monitor';fpsMonitor.hidden=!s.showFps;fpsMonitor.setAttribute('aria-hidden','true');$('game').append(fpsMonitor);
function diagnosticText(){const f=moving=>{const r=frameStats.report(moving);return r&&r.seconds>=2?r.fps.toFixed(1)+' FPS · P95 '+r.p95.toFixed(1)+' ms · '+r.stutters+' quadros > 50 ms · '+r.seconds.toFixed(1)+' s':'Amostra insuficiente'};const c=callbackStats.report(quality.fps),causes={cadence:'Entrega de quadros abaixo da meta com baixo custo JS; possível limitação do navegador/dispositivo.',work:'Picos de processamento excedem o orçamento do quadro.',normal:'Cadência próxima da meta.',mixed:'Causa mista ou inconclusiva.'};return 'Caminhando: '+f(true)+' | Parada: '+f(false)+(c?' | Chamadas da tela: '+c.callbackFps.toFixed(1)+'/s · intervalo P95 '+c.gapP95.toFixed(1)+' ms · trabalho JS P95 '+c.workP95.toFixed(1)+' ms · simulação '+c.simulationMs.toFixed(1)+' ms · render '+c.renderMs.toFixed(1)+' ms · rótulos '+c.labelsMs.toFixed(1)+' ms por chamada. Maior custo P95: '+c.heaviestPhase.label+' '+c.heaviestPhase.ms.toFixed(1)+' ms · salvamento máx. '+c.saveMaxMs.toFixed(1)+' ms. '+causes[c.cause]+(c.renderBreakdown?' | CPU P95: cenário '+c.renderBreakdown.staticMs.toFixed(1)+' ms · composição '+c.renderBreakdown.composeMs.toFixed(1)+' ms · geometria '+c.renderBreakdown.geometryMs.toFixed(1)+' ms · sprites '+c.renderBreakdown.spriteMs.toFixed(1)+' ms · envio Canvas '+c.renderBreakdown.uploadMs.toFixed(1)+' ms. Cenário integral '+c.renderBreakdown.full+'/'+c.renderBreakdown.count+' quadros.':''):'')}
function perfText(){return (renderer?.software?'CPU':'WebGL')+' · '+(realFps?realFps+' FPS':'Medindo FPS')+' / '+quality.fps+' · '+(renderer?.canvas?.width||0)+'×'+(renderer?.canvas?.height||0)+' · '+(meanFrameMs?meanFrameMs.toFixed(1)+' ms':'--')}
function syncGraphicsControl(){
 const mode=quality.mode,b=$('light-mode'),name={auto:'Automática',eco:'Economia',high:'Alta'}[mode];
 b.classList.toggle('active',mode==='eco');b.dataset.quality=mode;b.setAttribute('aria-label','Qualidade gráfica: '+name+'. Toque para alternar.');b.title='Qualidade gráfica: '+name;b.setAttribute('aria-pressed',String(mode==='eco'));
}
function nextQuality(){const modes=['auto','eco','high'];s.quality=modes[(modes.indexOf(quality.mode)+1)%modes.length];if(s.graphics==='light')s.graphics='auto';configureQuality();sceneRevision++;persist();toast('Qualidade: '+{auto:'Automática',eco:'Economia',high:'Alta'}[quality.mode]);}
function configureQuality(){quality=makeQuality(mobile(),!!renderer?.software,s.graphics==='light'?'eco':s.quality||'auto',s.frameRate||0);if(renderer){renderer.resolutionScale=quality.scale;renderer.qualityMode=quality.mode}renderSamples=0;renderCost=0;renderWindow=0;realFps=0;meanFrameMs=0;frameStats.reset();callbackStats.reset();pacer.reset();stepper.reset();snapMotion();environmentKey='';poses.clear();syncGraphicsControl()}
function advanceGameMinute(quiet=false){
 const {earned,rollover}=advanceClockMinute(s);
 if(earned){dirty=true;if(!quiet){persist();gain('+'+earned+' 👛 · Salário da Kátia','income');toast('Salário recebido na carteira pessoal!')}}
 if(rollover){dirty=true;const {event,pay,expiring}=rollover;if(!quiet){toast('Novo dia: '+event.name+' '+event.icon+(pay?.pay?' · Folha 🪙 '+pay.pay:'')+(expiring.amount?' · Recompensas +'+expiring.amount:''));if(expiring.claims)persist()}}
}
function beginRest(){
 if(restScene||!canSleep(s)||!nearbyCityNode('home-bed')){toast('Rafael descansa na casa entre 19:55 e 06:00.');return}
 clearMove();floating?.cancel();joy={x:0,z:0};keys={};journey=null;interruptCollection();
 if(!readyImage(coupleBedImage)){toast('Carregando a animação do casal. Tente novamente.');return}
 restScene={elapsed:0,lastVisualAt:null,index:-1,keyFrame:-1,motionFrame:-1,progress:-1,motionImages:motionLoad?.ready&&!reducedMotion.matches?motionLoad.images:null,target:wakeTarget(s),minutes:minutesUntilDawn(s),camera:{target:renderer.target.slice(),half:renderer.half,yaw:renderer.yaw}};
 const el=$('rest-scene');for(const child of $('game').children)if(child!==el)child.inert=true;el.hidden=false;$('game').classList.add('resting');el.dataset.frame='0';el.dataset.phase='0';el.dataset.motionMode=restScene.motionImages?'interpolated':'original';pacer.reset();$('rest-skip').focus();tickRest(0);nearest();
}
function finishRest(){
 if(!restScene)return;const event=restScene;restScene=null;
 // One atomic action: advance through the existing daily transition exactly once.
 for(let i=0;i<event.minutes;i++)advanceGameMinute(true);
 settleRest(s,event.target);clockCarry=0;previousMinute=-1;clockKey='';dirty=true;updateClock();syncLoveHUD();
 renderer.target=event.camera.target;renderer.half=event.camera.half;renderer.yaw=event.camera.yaw;pacer.reset();
 $('rest-scene').hidden=true;for(const child of $('game').children)child.inert=false;$('game').classList.remove('resting');snapMotion();nearest();persist();sfx('reward');toast('Bom dia! Kátia descansada: +10% de ritmo até 08:00.');canvas.focus();
}
function tickRest(dt){
 if(!restScene)return;restScene.elapsed=advanceRestVisual(restScene.elapsed,dt,reducedMotion.matches);const f=restFrame(restScene.elapsed);
 if(f.done){finishRest();return}
 if(restScene.index!==f.index){
  restScene.index=f.index;$('rest-caption').textContent=f.caption;$('rest-scene').dataset.phase=f.index;
 }
 if(restScene.keyFrame!==f.frame){restScene.keyFrame=f.frame;$('rest-scene').dataset.frame=f.frame}
 if(restScene.motionImages){const index=coupleMotionFrame(restScene.elapsed).index;if(restScene.motionFrame!==index){restScene.motionFrame=index;$('rest-scene').dataset.motionFrame=index}}
 // The progress indicator needs at most 30 DOM updates per second.
 const progress=Math.floor(restScene.elapsed*30);if(progress!==restScene.progress){restScene.progress=progress;$('rest-progress').value=Math.min(1,restScene.elapsed/REST_DURATION)}

}
$('rest-skip').onclick=finishRest;
function simulate(dt){
 motion.begin(p);previousPose={angle,gait};if(restScene)return
 if(busTrip)tickTransit(dt);else if(gymSession)tickGym(dt);else{tickLove(dt);move(dt)}
 updateNPC(dt);const bench=world.romanceBench,node=world.nodes.find(n=>n.kind==='romance');benchGaze=advanceBenchGaze(benchGaze,p,bench&&node?{...node,benchX:bench.x,benchZ:bench.z}:null,dt,!!loveScene);
 clockCarry+=dt*4;while(clockCarry>=1){clockCarry--;advanceGameMinute()}
 if(world.romanceBench&&world.rafaelBenchOccupied!==onBench(s.minutes)&&!loveScene&&!busTrip&&!gymSession){
  // Rebuild once at the seat transition, not each frame; the empty bench remains physical.
  if(targetNode?.id==='rafael'){clearMove();journey=null}
  rebuild();
 }
 let minute=s.day*1440+s.minutes;if(previousMinute!==minute){previousMinute=minute;backgroundActivities();if(tickOperations(s))dirty=true}
}
function frame(now){let startedAt=performance.now(),rendered=false,renderMs=0,labelMs=0,simulationMs=0,bookkeepingMs=0,hudMs=0,saveMs=0,elapsed=Math.max(0,(now-last)/1000),dt=Math.min(.20,elapsed);last=now;if(!paused){
 if(!modal){t+=dt;if(restScene){stepper.reset()}else stepper.advance(dt,simulate)}else{stepper.reset();snapMotion();if(modal==='fitting'&&fittingWalking&&now-fittingLast>=120){const steps=Math.floor((now-fittingLast)/120);fittingGait=(fittingGait+steps)%4;fittingLast+=steps*120;renderDressPreviews()}}
 simulationMs=performance.now()-startedAt;
 let ms=Date.now(),phaseStart=performance.now();if(now>=nextBookkeeping){nextBookkeeping=now+250;syncBedroomMotion();syncLoveHUD();let income=gardenIncome(s,ms-lastGarden);lastGarden=ms;if(income){dirty=true;gain('+'+income+' 🪙 · Verba escolar: horta','income')}}
 bookkeepingMs=performance.now()-phaseStart;phaseStart=performance.now();
 if(dirty&&now>=nextHud){refresh();nextHud=now+100}if(modal==='settings'&&now>=nextHud){let el=$('audio-status');if(el)el.textContent=gameAudio.status+' · '+gameAudio.buffers.size+'/6 efeitos carregados';nextHud=now+350}
 hudMs=performance.now()-phaseStart;phaseStart=performance.now();
 if(ms-lastSave>10000)persist();saveMs=performance.now()-phaseStart;
 let changed=screenW!==canvas.clientWidth||screenH!==canvas.clientHeight;if(changed){screenW=canvas.clientWidth;screenH=canvas.clientHeight;if(quality.mobile!==mobile())configureQuality()}
 if(lastModal!==modal){renderWindow=0;renderSamples=0;renderCost=0;frameStats.interrupt();callbackStats.interrupt();pacer.reset()}let force=changed||lastModal!==modal||sceneRevision!==renderedRevision;
 if((force||!modal)&&pacer.ready(now,quality.fps,force)){
  const renderStart=performance.now();rendered=true;
  if(restScene){const delta=restScene.lastVisualAt===null?0:(now-restScene.lastVisualAt)/1000;restScene.lastVisualAt=now;tickRest(delta)}
  renderP=busTrip||gymSession?{...p}:motion.sample(p,stepper.carry/stepper.step,isSolid);renderer.resize();let previousTarget=renderer.target.slice(),previousYaw=renderer.yaw,previousHalf=renderer.half;camera(Math.min(.22,Math.max(dt,(now-renderAt)/1000,.008)));let cameraMoving=walking||path.length>0||Math.hypot(renderer.target[0]-previousTarget[0],renderer.target[2]-previousTarget[2])>.005||Math.abs(renderer.yaw-previousYaw)>.001||Math.abs(renderer.half-previousHalf)>.005;if(cameraMoving)lastCameraMotion=now;renderer.basis();const actors=visibleNPCFrame();renderer.render(dynamic(actors),interiorNight(world,s,updateClock()),sceneSprites(actors),true);
  renderMs=performance.now()-renderStart;
  if(force||cameraMoving||now>=nextLabels){const labelStart=performance.now();drawLabels();labelMs=performance.now()-labelStart;nextLabels=now+(quality.software?66:45)}

  let cost=performance.now()-startedAt;if(!modal){frameStats.record(now,cost,walking||cameraMoving);if(!renderWindow)renderWindow=now;else{renderCost+=cost;renderSamples++}if(now-renderWindow>=1500&&renderSamples){realFps=Math.round(renderSamples*1000/Math.max(1,now-renderWindow));meanFrameMs=renderCost/renderSamples;adaptQuality(quality,meanFrameMs,realFps,!!restScene||cameraMoving||now-lastCameraMotion<1700);renderer.resolutionScale=quality.scale;renderSamples=0;renderCost=0;renderWindow=now}}
  renderAt=now;renderedRevision=sceneRevision;lastModal=modal
 }
 if(now>=nextPerf){const label=perfText();if(!fpsMonitor.hidden&&fpsMonitor.textContent!==label)fpsMonitor.textContent=label;patchHUD($,{'perf-status':label});nextPerf=now+300}
 if(!modal)callbackStats.record(now,performance.now()-startedAt,rendered,{simulation:simulationMs,render:renderMs,labels:labelMs,bookkeeping:bookkeepingMs,hud:hudMs,save:saveMs,renderBreakdown:rendered&&renderer.software?renderer.lastRenderMetrics:null});
 }}

const nav=document.querySelectorAll('[data-panel]');const schoolDock=[['bag','🎒','Mochila'],['map','🗺️','Locais'],['tasks','📋','Missões'],['build','🔨','Construir'],['staff','👥','Pessoas'],['school','🏆','Escola']],cityDock=[['wallet','👛','Carteira'],['map','🗺️','Locais'],['tasks','📋','Missões'],['wardrobe','👗','Roupas'],['cityGuide','🏙️','Cidade'],['cityReturnGuide','🚌','Escola']];
function updateDock(){(isCityScene(area)?cityDock:schoolDock).forEach(([mode,icon,label],i)=>{let b=nav[i];b.dataset.panel=mode;b.innerHTML='<span>'+icon+'</span>'+label})}

nav.forEach(b=>b.onclick=()=>showPanel(b.dataset.panel));$('mission-guide').onclick=()=>{if(gymSession||busTrip)return;if(isCityScene(area)){const goal=personalMissionFocus(s);if(goal?.ready)showPanel('tasks');else act(goal?.target||'cityGuide');return}if(missionState(s).pinned)showPanel('tasks');else act(missionGuide(s).action)};$('settings').onclick=()=>showPanel('settings');$('profile-btn').onclick=()=>showPanel('profile');$('light-mode').onclick=nextQuality;$('close').onclick=closePanel;$('modal').onclick=e=>{if(e.target===$('modal'))closePanel()};$('mission-toggle').onclick=()=>{let b=$('mission-body');b.hidden=!b.hidden;$('mission-toggle').textContent=b.hidden?'+':'−'};
function closePanel(){profileRenderer=null;$('modal').hidden=true;modal='';document.querySelectorAll('.dock button').forEach(b=>b.setAttribute('aria-expanded','false'));nearest();last=performance.now();frameStats.interrupt();callbackStats.interrupt();syncLoop()}
function item(icon,title,desc,btn='',act='',disabled=false){return '<div class="list-item"><div class="icon">'+icon+'</div><div class="body"><strong>'+title+'</strong><small>'+desc+'</small></div>'+(btn?'<button class="btn" data-act="'+act+'" '+(disabled?'disabled':'')+'>'+btn+'</button>':'')+'</div>'}
function personCard(a,active){if(!active){let level=s.level<a.minLevel,desc=a.role+' • Nível '+a.minLevel+(a.student?'':' • '+a.desc);return item(a.icon,a.name,desc,level?'🔒 Nv. '+a.minLevel:a.student?'Matriculado':'🪙 '+a.cost,a.student?'noop':'hire:'+a.id,level||a.student||!canHire(s,a.id))}let st=npcStats(s,a.id),n=npcState.find(n=>n.id===a.id&&npcPresent(s,n)),status=isAbsent(s,a.id)?'Ausente hoje':a.student&&!pupilScene(s,a.id)?'Fora do expediente':!a.student&&!isOnDuty(s,a.id)?'Fora do expediente':(!a.student&&staffBlockReason(s,a.id))||n?.status||'Em outro ambiente',pr=profile(s,a.id);return '<div class="person-card"><div class="person-head"><span class="person-icon">'+a.icon+'</span><div><strong>'+a.name+' · '+a.role+'</strong><small>'+status+' • '+st.tasks+' atividades • '+pr.personality+'</small><small>Rotina prevista: '+(a.student?pupilSceneLabel(s,a.id):isOnDuty(s,a.id)?routineLocation(s,a.id):'Fora do expediente')+'</small></div></div><div class="person-meter"><span>Motivação</span><div><i style="width:'+st.morale+'%;background:'+(st.morale<35?'#d78362':'#63ad83')+'"></i></div><b>'+Math.round(st.morale)+'%</b></div><div class="person-meter"><span>Energia</span><div><i style="width:'+st.energy+'%;background:#e1b558"></i></div><b>'+Math.round(st.energy)+'%</b></div><button class="btn" data-act="findnpc:'+a.id+'" '+((a.student?!pupilScene(s,a.id)||isAbsent(s,a.id):!isOnDuty(s,a.id))?'disabled':'')+'>'+(st.morale<95?(a.student?'💬 Ajudar aluno':'💬 Incentivar'):'Localizar')+'</button><small class="life-detail">Fome '+Math.round(pr.hunger)+'% · Vínculo '+Math.round(pr.bond)+'% · Convivência '+Math.round(pr.social)+'%</small>'+(!a.student?'<div class="staff-tools"><button class="btn" data-act="priority:'+a.id+'">'+PRIORITY_NAMES[personnel(s,a.id).priority]+'</button><button class="btn" data-act="train:'+a.id+'" '+(personnel(s,a.id).training>=3||s.cash<60+40*personnel(s,a.id).training?'disabled':'')+'>Capacitar '+personnel(s,a.id).training+'/3 · '+(personnel(s,a.id).training>=3?'✓':'🪙 '+(60+40*personnel(s,a.id).training))+'</button></div><div class="staff-tools"><button class="btn" data-act="shift:'+a.id+'">'+SHIFTS.find(x=>x.id===pr.shift).name+'</button>'+ (isAbsent(s,a.id)?'<button class="btn" data-act="cover:'+a.id+'">Cobrir falta · 🪙 '+(salary(a.id)*2)+'</button>':'<small>Diária fictícia: 🪙 '+salary(a.id)+'</small>')+'</div>':'<small>Aprendizagem individual: '+Math.round(st.learning)+'%</small>')+'</div>'}
function mapOverview(){
 const a=missionGuide(s).action,service=mealServiceArea(s);
 const goals={gotoCollect:['paper'],gotoRecycle:['recycle'],gotoIngredients:[ingredientSource(s)],gotoKitchen:['kitchen','cook'],gotoServe:[service,service==='canteen'?'servebig':'serve'],gotoClass:['classroom','lesson'],gotoBooks:['library','bookstock'],gotoLibrary:['library','organize']};
 const spec=goals[a],step=spec?journeyStep(journeyGoal(...spec),area,world.nodes):null;
 const target=step?.node&&s.level>=lockLevel(step.node)?step.node:null;
 const route=target?planWalk(p,target,isSolid,world.bounds):[];
 return mapHTML(world,p,s,lockLevel,angle,target?.id,route);
}
function decorMap(){let d=decorFor(s,area);return '<div class="mini-map" style="aspect-ratio:10/8">'+world.blocks.map(b=>'<i class="map-building" style="left:'+(b.x-b.w/2)*10+'%;top:'+(b.z-b.d/2)*12.5+'%;width:'+b.w*10+'%;height:'+b.d*12.5+'%"></i>').join('')+world.decorSlots.filter(v=>v.free).map(v=>'<span class="decor-slot" style="left:'+v.x*10+'%;top:'+v.z*12.5+'%">'+(d[v.i]?DECOR.find(o=>o.id===d[v.i]).icon:v.i+1)+'</span>').join('')+'</div>'}
function volumeRow(label,key,value){return '<label class="volume-row"><span>'+label+'</span><input type="range" min="0" max="100" value="'+Math.round(value*100)+'" data-volume="'+key+'" aria-label="Volume de '+label+'"><output>'+Math.round(value*100)+'%</output></label>'}
function primary(text,act,disabled=false){return '<button class="primary" data-act="'+act+'" '+(disabled?'disabled':'')+'>'+text+'</button>'}
let selectedPerson=null,installEvent=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e});
function missionCard(v){let workers=v.season===undefined?eligibleWorkers(s,v):[],assigned=STAFF.find(x=>x.id===v.worker);return '<article class="mission-card"><div class="mission-card-top"><small>'+v.category+'</small><b>'+v.percent+'%</b></div><h3>'+v.title+'</h3><p>'+v.desc+(v.any?' Complete uma das alternativas abaixo.':'')+'</p><div class="progress"><div style="width:'+v.percent+'%"></div></div><ul>'+v.steps.map(x=>'<li><span>'+(x.value>=x.goal?'✓':'○')+' '+x.label+'</span><strong>'+x.value+'/'+x.goal+'</strong></li>').join('')+'</ul><small>'+(v.personal?'👛 '+v.reward+' moedas pessoais':'🪙 '+v.reward+' · ⭐ '+(v.season===undefined?10:25)+' XP · 💚 reputação')+'</small>'+(assigned?'<p>Responsável: '+assigned.name+' · '+v.workerTasks+' tarefas reais desde atribuição. <button class="btn" data-act="missionCancel:'+v.id+'">Retirar</button></p>':'')+'<div class="mission-tools"><button class="btn" data-act="missionPin:'+v.id+'">'+(missionState(s).pinned===v.id?'📌 Fixada':'Fixar')+'</button><button class="btn" data-act="'+v.target+'">Ir ao local</button><button class="btn" data-act="missionClaim:'+v.id+'" '+(!v.ready?'disabled':'')+'>Resgatar</button></div>'+(!assigned&&workers.length?'<div class="mission-tools">'+workers.map(id=>'<button class="btn" data-act="missionDelegate:'+v.id+'|'+id+'">Delegar: '+STAFF.find(x=>x.id===id).name+'</button>').join('')+'</div>':'')+'</article>'}
function personalHeader(){return '<div class="city-wallet"><small>CARTEIRA PESSOAL</small><strong>👛 '+money(cityState(s).balance)+'</strong><small>Moedas fictícias · independente da verba escolar</small></div>'}
function dressCard(d,shop){const c=cityState(s),owned=c.owned.includes(d.id),selected=c.outfit===d.id;return '<article class="dress-card"><canvas width="150" height="150" data-dress-preview="'+d.id+'" aria-label="'+d.desc+'"></canvas><div><small><i class="dress-swatch" style="background:'+d.color+'"></i>'+d.desc+'</small><h3>'+d.name+'</h3><button class="btn" data-act="tryDress:'+d.id+'" '+(!dressArtReady(d)?'disabled':'')+'>Experimentar</button><button class="btn" data-act="'+(owned?'equipDress:'+d.id:'purchaseDress:'+d.id)+'" '+(selected||!owned&&(!shop||!dressArtReady(d)||!nearbyCityNode('boutique-counter')||c.balance<d.price)?'disabled':'')+'>'+(selected?'✓ Selecionado':owned?'Vestir':'👛 '+d.price)+'</button></div></article>'}
function renderDressPreviews(){for(const el of document.querySelectorAll('[data-dress-preview]')){
 const d=fittingDress(el.dataset.dressPreview),fit=el.hasAttribute('data-fitting-preview'),pose=fit&&fittingWalking?'walk':'idle',art=outfitArt(d,fit?fittingAngle:0,pose,fit?fittingGait:0),ctx=el.getContext('2d');ctx.clearRect(0,0,el.width,el.height);if(!art)continue;
 const w=art.image.naturalWidth/art.cols,h=art.image.naturalHeight/art.rows;ctx.drawImage(art.image,w*art.col,h*art.row,w,h,0,0,el.width,el.height);
 if(art.outfit){const pixels=ctx.getImageData(0,0,el.width,el.height);for(let i=0;i<pixels.data.length;i+=4){if(pixels.data[i+3]<10)continue;const v=uniformTint(pixels.data[i]/255,pixels.data[i+1]/255,pixels.data[i+2]/255,art.outfit);for(let j=0;j<3;j++)pixels.data[i+j]=Math.round(Math.max(0,Math.min(1,v[j]))*255)}ctx.putImageData(pixels,0,0)}
 el.dataset.angle=String(fit?fittingAngle:0);el.dataset.pose=pose;el.dataset.frame=String(art.row);
}}
const fittingDirections=['Frente','Frente esquerda','Esquerda','Costas esquerda','Costas','Costas direita','Direita','Frente direita'];
function fittingPanel(){const d=fittingDress(fittingId);if(!d)return primary('Voltar','fitBack');
 const c=cityState(s),sport=d.id===SPORTSWEAR.id,owned=c.owned.includes(d.id),selected=c.outfit===d.id,atCounter=nearbyCityNode('boutique-counter');
 const action=sport?'<p>Conjunto gratuito, usado automaticamente durante o treino. A roupa anterior retorna no fim.</p>':owned?primary(selected?'✓ Selecionado':'Vestir agora','equipDress:'+d.id,selected):atCounter?primary('Comprar · 👛 '+d.price,'purchaseDress:'+d.id,!dressArtReady(d)||c.balance<d.price):primary('Ir ao caixa · 👛 '+d.price,'gotoBoutique');

 return '<div class="fitting-stage"><canvas width="240" height="240" data-dress-preview="'+d.id+'" data-fitting-preview aria-label="'+d.name+'"></canvas><div class="fit-angle"><button class="btn" data-act="fitLeft" aria-label="Girar para esquerda">↶</button><span id="fit-direction" aria-live="polite">'+fittingDirections[fittingAngle]+'</span><button class="btn" data-act="fitRight" aria-label="Girar para direita">↷</button></div></div><h3>'+d.name+'</h3><p>'+d.desc+'</p>'+primary(fittingWalking?'Parar demonstração':'Ver caminhando','fitWalk')+action+primary('Voltar','fitBack');
}

function showPanel(mode,focus){if(busTrip||gymSession||restScene)return;journey=null;hold=false;stationary=0;clearCollectionFeedback();profileRenderer=null;floating?.cancel();clearMove();joy={x:0,z:0};keys={};let previous=modal;modal=mode;frameStats.interrupt();callbackStats.interrupt();syncLoop();updateClock();document.querySelectorAll('.dock button').forEach(b=>b.setAttribute('aria-expanded',String(b.dataset.panel===mode)));let title='',body='';
 if(mode==='wallet'){
  const c=cityState(s),status=salaryStatus(s),work=status.work;
  title='Carteira da Kátia';body=personalHeader()+'<div class="stats"><div><b>'+money(c.earned)+'</b><small>Recebido</small></div><div><b>'+money(c.spent)+'</b><small>Gasto</small></div></div>'+item('💼','Salário diário: '+CITY_RULES.salary+' moedas',status.label)+'<div class="progress"><div style="width:'+Math.min(100,work/CITY_RULES.workGoal*100)+'%"></div></div><div class="section-title">Extrato pessoal</div>'+c.ledger.slice().reverse().map(v=>item(v.amount<0?'🛍️':'👛',personalLedgerLabel(v),'Dia '+v.day+' · '+(v.amount>=0?'+':'−')+money(Math.abs(v.amount)))).join('')+primary('Conhecer TaquaCity','gotoCity')
 }
 if(mode==='cityGuide'){title='TaquaCity';body=personalHeader()+item('👗','Boutique dos Vestidos','Escolha roupas com dinheiro pessoal.','Ir','gotoBoutique')+item('🏋️','Academia Movimento','Treino diário e bônus de ritmo.','Ir','gotoGym')+item('🏡','Casa da Kátia','Guarda-roupa e roupas compradas.','Ir','gotoHome')+item('🌙','Descansar com Rafael','Dormir entre 19:55 e 06:00, avançar até o amanhecer.','Ir','gotoBed')+item('🌳','Praça de TaquaCity','Passeie pelo centro.','Ir','gotoSquare')+item('🚌','Ponto de ônibus para DobraCity','Embarque para voltar à escola.','Ir','gotoReturn')}
 if(mode==='cityReturnGuide'){title='Voltar para DobraCity';body='<p>Vá à parada coberta de TaquaCity e embarque para a escola. O uniforme é restaurado automaticamente.</p>'+primary('Ir à parada de ônibus','gotoReturn')}
 if(mode==='boutique'||mode==='fittingCatalog'){title=mode==='boutique'?'Boutique dos Vestidos':'Provador de vestidos';body=personalHeader()+'<p>Três modelos, seis vestidos. Experimente e gire a Kátia antes de comprar.</p>'+(!DRESSES.every(dressArtReady)?'<p>Carregando os sprites; aguarde para experimentar.</p>':'')+'<div class="dress-grid">'+DRESSES.map(d=>dressCard(d,mode==='boutique')).join('')+'</div>'+primary('Meu guarda-roupa','wardrobe')}
 if(mode==='fitting'){title='Provador';body=fittingPanel()}
 if(mode==='wardrobe'){const c=cityState(s);title='Guarda-roupa da Kátia';body='<p>Os vestidos são usados em TaquaCity; na escola Kátia volta ao uniforme escolhido.</p>'+item('👚','Roupa padrão',c.outfit?'Usar o uniforme também na cidade.':'Selecionada',c.outfit?'Vestir':'✓','equipDress:default',!c.outfit)+(c.owned.length?'<div class="dress-grid">'+DRESSES.filter(d=>c.owned.includes(d.id)).map(d=>dressCard(d,false)).join('')+'</div>':'<p>Você ainda não tem vestidos. Visite a boutique para escolher um.</p>')+item('🏋️',SPORTSWEAR.name,'Roupa gratuita para os treinos.','Experimentar','tryDress:gym',!dressArtReady(SPORTSWEAR))+primary('Ir à boutique','gotoBoutique')}
 if(mode==='gym'){const c=cityState(s),done=c.lastTrainingDay===s.day;title='Academia Movimento';body=personalHeader()+item('🏋️',gymWorkout==='strength'?'Treino funcional':'Treino de caminhada','Custo: '+CITY_RULES.gymCost+' moedas pessoais · uma por dia do jogo.')+item('⚡','Bônus de disposição',fitnessActive(s)?'Ativo: +10% de velocidade de caminhada por tempo limitado.':'+10% de velocidade de caminhada por 2 horas do relógio do jogo.')+item('⭐','Treinos concluídos',String(c.training))+item('👟',SPORTSWEAR.name,'Troca automática durante a sessão.','Ver roupa','tryDress:gym',!dressArtReady(SPORTSWEAR))+primary(done?'✓ Treino de hoje concluído':'Iniciar treino · 👛 '+CITY_RULES.gymCost,'startGym',done||c.balance<CITY_RULES.gymCost||!nearbyGymStation()||!dressArtReady(SPORTSWEAR))+'<small>Kátia treina no cenário. Toque no botão de ação para cancelar antes de concluir; a cobrança só ocorre após o treino completo.</small>'}
 if(mode==='citySquare'){title='Praça de TaquaCity';body='<p>Um espaço tranquilo para a Kátia passear e conhecer o centro.</p>'+primary('Ver locais da cidade','cityGuide')}


 if(mode==='welcome'){title='Bem-vindo à escola!';body='<div class="welcome-avatar"><img src="assets/katia.webp" alt="Kátia com uniforme escolar"><div><strong>Kátia</strong><small>A protagonista da nossa escola</small></div></div><p>Ajude Kátia a construir uma escola pública cada vez melhor. Comece sozinha em DobraCity. Colete recursos, desbloqueie pessoas e transforme a escola.</p>'+item('👟','Controles','Toque rapidamente para escolher um destino ou arraste o dedo em qualquer parte livre do cenário. No PC, use WASD ou as setas.')+item('📦','Coleta automática','Aproxime-se dos recursos ou segure o botão de ação.')+item('👥','Pessoas da escola','Funcionários e alunos chegam conforme você avança. Converse quando precisarem de incentivo.')+item('🔄','Câmera','Gire, aproxime e centralize usando os botões da direita.')+primary('Começar a jogar','start')}
 if(mode==='dialog'){selectedPerson=focus||selectedPerson;let a=[...STAFF,...STUDENTS].find(x=>x.id===selectedPerson),n=npcState.find(x=>x.id===selectedPerson);if(!a||!n){closePanel();return}let st=npcStats(s,a.id),pr=profile(s,a.id);title='Conversar com '+a.name;body='<div class="person-head"><span class="person-icon">💬</span><div><strong>'+a.name+'</strong><small>'+pr.personality+' · '+n.status+'</small></div></div><p>'+ (st.morale<35?'Estou precisando de incentivo hoje.':pr.hunger>60?'Estou com fome, preciso de uma pausa.':st.energy<40?'Estou cansado, posso descansar um pouco?':'Que bom conversar com você, Kátia!')+'</p>'+item('💚','Escutar e incentivar','Motivação e vínculo com Kátia.','Conversar','support:listen')+item('🍲','Oferecer merenda','Usa uma refeição da mochila.','Oferecer','support:meal',s.meal<1)+item('🪑','Conceder uma pausa','Recupera energia.','Descansar','support:rest')+primary('Voltar ao jogo','closeProfile')}
 if(mode==='calendar'){let e=eventProgress(s);title='Calendário escolar';body=item(e.icon,e.name,eventGoal(e)+' · '+Math.min(e.progress,e.goal)+'/'+e.goal+' · Dia '+s.day+' · Semana '+e.week,e.claimed?'✓ Resgatado':'🪙 '+e.reward,'claimEvent',e.claimed||e.progress<e.goal)+'<div class="section-title">Próximos dias</div>'+Array.from({length:7},(_,i)=>calendar(s,s.day+i+1)).map(e=>item(e.icon,e.name,'Dia '+e.day+' • '+eventGoal(e))).join('')+primary('Voltar à gestão','school')}
 if(mode==='payroll'){let l=life(s),due=s.staff.reduce((a,id)=>a+salary(id),0);title='Equipe e folha';body='<div class="stats"><div><b>🪙 '+money(due)+'</b><small>Folha diária</small></div><div><b>🪙 '+money(l.paid)+'</b><small>Pago</small></div><div><b>🪙 '+money(l.debt)+'</b><small>Pendente</small></div><div><b>'+l.absences+'</b><small>Faltas registradas</small></div></div>'+item('🪙','Quitar pendências','Verba e salários fictícios.','Pagar','payDebt',!l.debt||!s.cash)+s.staff.map(id=>{let a=STAFF.find(x=>x.id===id),pr=profile(s,id),sh=SHIFTS.find(x=>x.id===pr.shift);return item(a.icon,a.name,sh.name+' · 🪙 '+salary(id)+' / dia · '+(isAbsent(s,id)?'Falta':'Escala definida'),'Alterar turno','shiftPayroll:'+id)}).join('')+primary('Voltar à gestão','school')}
 if(mode==='decor'){title='Personalizar ambiente';if(area==='campus'){body='<p>Entre em uma sala para posicionar móveis e decorações.</p>'+primary('Locais da escola','map')}else{let d=decorFor(s,area);body='<p>'+world.title+' · Escolha um móvel para cada espaço livre.</p>'+decorMap()+world.decorSlots.filter(sl=>sl.free).map(sl=>'<div class="section-title">Espaço '+(sl.i+1)+(d[sl.i]?' · '+DECOR.find(v=>v.id===d[sl.i]).name:' · Vazio')+'</div>'+DECOR.map(v=>item(v.icon,v.name,'🪙 '+v.cost,d[sl.i]===v.id?'✓ Instalado':'Colocar','decor:'+sl.i+':'+v.id,d[sl.i]===v.id||s.cash<v.cost)).join('')+(d[sl.i]?item('↩️','Retirar objeto','Sem reembolso.','Retirar','decor:'+sl.i+':remove'):'')).join('')+primary('Voltar ao ambiente','closeProfile')}}
 if(mode==='backup'){title='Salvamento e backup';body=(saveRepository.cloud.available?item('☁️','Salvar na nuvem','Cópia vinculada à sua conta.','Salvar','cloudsave')+item('☁️','Restaurar da nuvem','Substitui o progresso local após confirmação.','Abrir','cloudload'):item('💾','Progresso local','Salvamento automático neste navegador. Use os arquivos JSON para transferir seu progresso.'))+item('📥','Exportar arquivo','Guarde uma cópia portátil do progresso.','Exportar','export')+item('📤','Importar arquivo','Restaure uma cópia JSON.','Importar','import')+'<input id="save-file" type="file" accept=".json,application/json" hidden>'+primary('Voltar','settings')}
 if(mode==='profile'){title='A nossa Kátia';body=item('👛','Carteira pessoal','Saldo: '+money(cityState(s).balance)+' moedas','Abrir','wallet')+item('👗','Guarda-roupa','Roupas e vestidos de TaquaCity','Abrir','wardrobe')+'<div class="profile-art portrait-v4"><img src="assets/katia.webp" alt="Kátia com uniforme escolar, cabelo loiro ondulado e rabo de cavalo"><div><h3>Kátia</h3><p>Uma protagonista feita especialmente para a escola dos sonhos.</p><small>Uniforme '+OUTFIT_NAMES[s.outfit].toLowerCase()+', calça azul e tênis branco.</small></div></div><div class="section-title">Personagem em movimento</div><div class="sprite-preview"><div id="sprite-demo"></div><div class="model-controls"><button class="square" data-act="rotate:-1" aria-label="Girar personagem para a esquerda">↶</button><button class="square" data-act="rotate:1" aria-label="Girar personagem para a direita">↷</button></div></div><p>A Kátia usa poses em oito direções, com passos sincronizados ao movimento.</p><div class="section-title">Uniformes</div>'+OUTFIT_NAMES.map((name,i)=>item('👕',name,'Nível '+UNIFORM_LEVELS[i],s.outfit===i?'✓ Em uso':canUseUniform(s.level,i)?'Vestir':'🔒 Nv. '+UNIFORM_LEVELS[i],'outfit:'+i,s.outfit===i||!canUseUniform(s.level,i))).join('')+primary('Voltar ao jogo','closeProfile')}
 if(mode==='network'){title='Rede de escolas';body='<div class="stats"><div><b>'+s.unlockedCampuses.length+' / '+CAMPUSES.length+'</b><small>Escolas da rede</small></div><div><b>'+reputation(s)+'</b><small>Reputação</small></div><div><b>'+campusBuildings(s)+'</b><small>Espaços construídos</small></div><div><b>🪙 '+money(s.cash)+'</b><small>Verba compartilhada</small></div></div><div class="section-title">Campus disponíveis</div>'+CAMPUSES.map(c=>{let open=s.unlockedCampuses.includes(c.id),active=s.campus===c.id;let desc=open?c.subtitle+' • '+(active?s.built:(s.campusData[c.id]?.built||[])).length+'/5 espaços · '+expansionStatus(s,c.id).rooms.length+'/2 culturais':c.subtitle+' • Nível '+c.minLevel+' (atual '+s.level+') e '+c.minBuilt+' espaços ('+campusBuildings(s)+' construídos)';return item(c.icon,c.name,desc,active?'✓ Atual':open?'Visitar':'🪙 '+c.cost,open?'campus:'+c.id:'unlock:'+c.id,active||(!open&&(s.cash<c.cost||s.level<c.minLevel||campusBuildings(s)<c.minBuilt)))}).join('')+'<p>As escolas compartilham a verba, equipe e mochila, mas têm construções independentes.</p>'}
 if(mode==='couple'){
  title='Diário de Kátia e Rafael';const r=bondStatus(s),status=loveStatus(s),next=r.next,preview=chooseLoveMoment(s,weatherAt(s.day).id);
  const date=m=>'Dia '+m.day+' · '+String(Math.floor(m.minutes/60)).padStart(2,'0')+':'+String(m.minutes%60).padStart(2,'0');
  body='<div class="couple-summary"><span class="couple-heart" aria-hidden="true">♥</span><div><strong>Kátia e Rafael</strong><small>'+r.bond+'</small></div></div><div class="stats"><div><b>'+r.meetings+'</b><small>Encontros</small></div><div><b>'+r.days+'</b><small>Dias juntos</small></div></div>'+
   '<div class="stock-card"><div class="stock-head"><strong>'+ (next?'Próximo marco: '+next.bond:'Todos os marcos alcançados')+'</strong><b>'+Math.min(r.meetings,next?.count||12)+'/'+(next?.count||12)+'</b></div><div class="stock-meter"><i style="width:'+Math.min(100,100*r.meetings/(next?.count||12))+'%"></i></div><small>Vínculo cresce a cada encontro concluído.</small></div>'+
   item('♥','Força do Amor',status.active?'Ativa · '+timeLabel(status.active):status.cooldown?'Próximo encontro em '+timeLabel(status.cooldown):'Disponível · +50% por 1 minuto')+
   item('🌷','Próximo momento',onBench(s.minutes)?preview.title:atHome(s.minutes)?'Rafael está em casa.':'Rafael está em deslocamento.',onBench(s.minutes)?'Encontrar Rafael':'Ir para casa','gotoRafael')+item('🌙','Noites juntos',String(sanitizeNight(s).nights)+' noites de descanso · disposição por 2 horas.')+
   '<div class="section-title">Marcos do casal</div>'+r.milestones.map(m=>item(m.unlocked?'♥':'🔒',m.title,m.bond+' · '+m.count+' encontros',m.unlocked?'✓':'','noop',true)).join('')+
   '<div class="section-title">Lembranças especiais ('+r.seen.length+'/'+LOVE_MOMENTS.length+')</div>'+LOVE_MOMENTS.filter(m=>r.seen.includes(m.id)).map(m=>item('♥',m.title,m.lines[2])).join('')+(r.seen.length?'':'<p>Os encontros que vocês viverem aparecerão aqui.</p>')+
   '<details><summary>Últimos encontros ('+r.history.length+')</summary>'+r.history.slice().reverse().map(m=>item('♥',LOVE_MOMENTS.find(v=>v.id===m.id).title,date(m))).join('')+'</details>'+primary('Voltar a Pessoas','staff');
 }
 if(mode==='staff'){title='Pessoas da escola';let roster=[...s.staff,...STUDENTS.filter(a=>s.level>=a.level).map(a=>a.id)],present=roster.filter(id=>isOnDuty(s,id)),needs=present.filter(id=>npcStats(s,id).morale<35||careNeed(s,id,npcStats(s,id)));body='<div class="stats"><div><b>'+s.staff.length+' / '+STAFF.length+'</b><small>Funcionários</small></div><div><b>'+STUDENTS.filter(a=>s.level>=a.level).length+'</b><small>Alunos matriculados</small></div></div><p>'+periodAt(s.minutes).label+' · '+present.length+' pessoas em atividade · '+needs.length+' precisam de atenção.</p>'+item('♥','Kátia e Rafael','Diário do casal, encontros e lembranças.','Abrir','couple')+'<div class="section-title">Equipe escolar</div>'+STAFF.map(a=>personCard(a,s.staff.includes(a.id))).join('')+'<div class="section-title">Alunos</div>'+STUDENTS.map(a=>personCard({...a,role:'Aluno',icon:'🎒',minLevel:a.level,student:true},s.level>=a.level)).join('')}
 if(mode==='bag'){let stock=schoolStock(s);title='Mochila da Kátia';body='<p>'+total(s)+' de '+s.capacity+' espaços ocupados'+(total(s)>=s.capacity?' · Mochila cheia':'')+'</p>'+Object.entries(ITEMS).map(([k,it])=>{let recycled=['paper','plastic','wood','metal'].includes(k),spec=Object.hasOwn(SUPPLIES,k)?SUPPLIES[k]:null,canStore=s[k]>0&&spec&&stock.items[k]<spec.capacity,canDiscard=s[k]>0&&!recycled&&!canStore;return item(it.icon,it.name+': '+s[k],recycled?it.price+' de verba por unidade • Nível '+resourceLevel(k):k==='food'?'Use na cozinha para preparar merenda.':k==='meal'?'Distribua '+(mealServiceArea(s)==='canteen'?'no refeitório.':'na cozinha.'):'Organize na biblioteca.',canStore?'Guardar 1':canDiscard?'Descartar 1':'',canStore?'store:'+k:'discard:'+k)}).join('')+item('🎒','Mochila maior',s.capacity>=MAX_BAG?'Limite atingido.':'Aumenta a capacidade em até 8.',s.capacity>=MAX_BAG?'✓ Máximo':'🪙 90','bagup',s.cash<90||s.capacity>=MAX_BAG)+primary('Ir para reciclagem','gotoRecycle')+primary('Estoque escolar','stock')}
 if(mode==='recycle'){title='Cooperativa de reciclagem';body='<p>Transforme papel, plástico, madeira e metal em verba para a escola.</p>'+item('📦','Papel: '+s.paper,'5 de verba por unidade')+item('♻️','Plástico: '+s.plastic,'8 de verba por unidade')+item('🪵','Madeira: '+s.wood,'14 de verba por unidade')+item('🔩','Metal: '+s.metal,'20 de verba por unidade')+'<div class="stats"><div><b>'+money(recyclingValue(s))+'</b><small>Verba a receber</small></div><div><b>'+money(s.cash)+'</b><small>Verba atual</small></div></div>'+primary('Trocar tudo • 🪙 '+money(recyclingValue(s)),'sell',!recyclingValue(s))}
 if(mode==='expansion'){
  title='Expansão do campus';const e=expansionStatus(s),b=campusBounds(s),base=s.campus==='jardim'?25:36;
  body='<div class="stats"><div><b>'+b.w+' × '+(b.d-TRANSIT_APRON_DEPTH)+'</b><small>Terreno escolar</small></div><div><b>'+e.rooms.length+'/'+EXPANSION_ROOMS.length+'</b><small>Novos ambientes</small></div><div><b>🪙 '+money(s.cash)+'</b><small>Verba disponível</small></div></div>'+
   item('🏞️','Terreno adicional',e.opened?'Setor conectado às avenidas do campus.':'Aumenta o terreno de '+base+' para '+(base+EXPANSION.width)+' unidades de largura · Nível '+EXPANSION.minLevel+' e '+EXPANSION.minBuilt+' construções originais.',e.opened?'✓ Liberado':'🪙 '+EXPANSION.cost,'expandLand',e.opened||!canExpand(s))+
   '<div class="section-title">Novos ambientes</div>'+EXPANSION_ROOMS.map(r=>{let built=e.rooms.includes(r.id);return item(r.icon,r.name+(focus===r.id?' · Selecionado':''),r.desc+' · '+(built?'Qualidade '+roomRank(s,r.id)+'/3':!e.opened?'Libere o terreno primeiro':'Nível '+r.minLevel),built?'Ir à atividade':'🪙 '+r.cost,built?'expVisit:'+r.id:'expBuild:'+r.id,!built&&!canBuildExpansion(s,r.id))+(built?item('🛠️','Melhorar '+r.name.toLowerCase(),'Qualidade '+roomRank(s,r.id)+'/3',roomRank(s,r.id)>=3?'✓ Máximo':'🪙 '+(90+60*roomRank(s,r.id)),'expRank:'+r.id,roomRank(s,r.id)>=3||s.cash<90+60*roomRank(s,r.id)):'')}).join('')+
   '<div class="section-title">Projeto de expansão</div>'+item('🏆','Cultura na escola','Realize '+EXPANSION.activityGoal+' atividades em cada nova sala. '+EXPANSION_ROOMS.map(r=>r.name+': '+e.activities[r.id]+'/'+EXPANSION.activityGoal).join(' · '),e.claimed?'✓ Resgatado':'🪙 '+EXPANSION.reward,'expClaim',e.claimed||!expansionComplete(s))+primary('Voltar para Construir','buildPanel');
 }
 if(mode==='build'){title='Construir e expandir';body='<p>Verba disponível: <strong>🪙 '+money(s.cash)+'</strong></p>'+UPGRADES.map(u=>item(u.icon,u.name+(focus===u.id?' • Selecionado':''),u.desc,s.built.includes(u.id)?'✓ Pronto':'🪙 '+u.cost,'build:'+u.id,s.built.includes(u.id)||s.cash<u.cost)).join('')+item('🏞️','Expansão do terreno','Novos espaços culturais, independentes da campanha.','Abrir','expansion')+item('🪴','Personalizar ambientes',area==='campus'?'Entre em uma sala para decorar.':'Posicione móveis e decorações neste ambiente.','Abrir','decor')+item('🤝','Equipe escolar','Desbloqueie funcionários e acompanhe a motivação.','Abrir','staff')+item('🏫','Rede de escolas','Desbloqueie um novo campus.','Abrir','network')}
 if(mode==='map'){title=area==='city'?'Mapa de TaquaCity':Object.hasOwn(CITY_ROOMS,area)?'Mapa · '+world.title:'Mapa da escola';body=mapOverview()+'<div class="section-title">Destinos neste local</div>'+world.nodes.map(n=>item(n.icon,n.label,s.level<lockLevel(n)?'Desbloqueia no nível '+lockLevel(n):n.kind==='enter'?'Entrar no ambiente':n.kind==='build'?'Ver construção':n.kind==='collect'?'Coletar recursos':n.kind==='cityTravel'||n.kind==='cityReturn'?'Embarcar no ônibus':'Realizar atividade','Ir','local:'+n.id)).join('')+(Object.hasOwn(CITY_ROOMS,area)?primary('Sair para TaquaCity','gotoCityExit')+primary('Outros locais da cidade','cityGuide'):area==='city'?primary('Voltar à escola','gotoReturn'):area!=='campus'?primary('Voltar ao campus','campus'):primary('Viajar a TaquaCity','gotoCity'))}
 if(mode==='stock'){let inventory=schoolStock(s),campus=CAMPUSES.find(c=>c.id===s.campus);title='Estoque escolar';body='<p>'+campus.name+' · Estoque independente da mochila. A escola recebe reposição diária de ingredientes, livros e papel.</p>'+Object.entries(SUPPLIES).map(([key,spec])=>{let qty=inventory.items[key],inBag=s[key]||0;return '<div class="stock-card"><div class="stock-head"><strong>'+spec.icon+' '+spec.name+'</strong><b>'+qty+' / '+spec.capacity+'</b></div><div class="stock-meter"><i style="width:'+qty/spec.capacity*100+'%"></i></div><small>Na mochila: '+inBag+(spec.daily?' · Reposição diária: +'+spec.daily:'')+'</small><div class="staff-tools"><button class="btn" data-act="deposit:'+key+'" '+(!inBag||qty>=spec.capacity?'disabled':'')+'>Guardar 1</button><button class="btn" data-act="depositAll:'+key+'" '+(!inBag||qty>=spec.capacity?'disabled':'')+'>Guardar tudo</button><button class="btn" data-act="withdraw:'+key+'" '+(!qty||total(s)>=s.capacity?'disabled':'')+'>Retirar 1</button><button class="btn" data-act="withdrawAll:'+key+'" '+(!qty||total(s)>=s.capacity?'disabled':'')+'>Retirar até 5</button>'+(spec.pack?'<button class="btn" data-act="order:'+key+'" '+(s.cash<spec.price||qty+spec.pack>spec.capacity?'disabled':'')+'>Comprar '+spec.pack+' · 🪙 '+spec.price+'</button>':'')+'</div></div>'}).join('')+'<div class="stats"><div><b>'+inventory.deposited+'</b><small>Itens guardados</small></div><div><b>🪙 '+money(inventory.purchased)+'</b><small>Investido em materiais</small></div></div>'+primary('Voltar à gestão','school')}
 if(mode==='projects'){let stock=schoolStock(s);title='Projetos da escola';body='<p>Semana '+stock.week+' · '+CAMPUSES.find(c=>c.id===s.campus).name+'. As tarefas da Kátia e da equipe contribuem para os objetivos desta unidade.</p>'+schoolProjects(s).map(project=>'<div class="stock-card"><div class="stock-head"><strong>'+project.icon+' '+project.name+'</strong><b>'+project.progress+'/'+project.goal+'</b></div><div class="stock-meter"><i style="width:'+project.progress/project.goal*100+'%"></i></div><small>'+project.description+'</small><div class="staff-tools"><button class="btn" data-act="project:'+project.id+'" '+(project.claimed||project.progress<project.goal?'disabled':'')+'>'+(project.claimed?'✓ Resgatado':'Resgatar 🪙 '+project.reward)+'</button></div></div>').join('')+primary('Voltar à gestão','school')}
 if(mode==='career'){title='Metas de evolução';body='<p>Objetivos permanentes da rede. O progresso anterior também conta; cada prêmio é recebido uma única vez.</p>'+careerStatus(s).map(g=>'<div class="stock-card"><div class="stock-head"><strong>'+g.icon+' '+g.title+'</strong><b>'+g.progress+'/'+g.goal+'</b></div><div class="stock-meter"><i style="width:'+g.progress/g.goal*100+'%"></i></div><small>'+g.unit+' · 🪙 '+g.reward+'</small><div class="staff-tools"><button class="btn" data-act="career:'+g.id+'" '+(g.claimed||g.progress<g.goal||s.quest<QUESTS.length?'disabled':'')+'>'+(g.claimed?'✓ Resgatado':'Resgatar')+'</button>'+(g.progress<g.goal&&s.quest>=QUESTS.length?'<button class="btn" data-act="'+g.action+'">Ir</button>':'')+'</div></div>').join('')+primary('Voltar às missões','tasks')}
 if(mode==='tasks'){
  title='Missões e atividades';const cityMode=isCityScene(area),missions=journal(s);let q=QUESTS[s.quest],guide=missionGuide(s),d=dailyStatus(s),w=weekly(s),e=eventProgress(s);
  body=q?item('📋',q.title,q.desc+' · '+Math.min(q.goal,q.value(s))+'/'+q.goal+' · 🪙 '+q.reward)+item('📍','Próximo passo',guide.detail,guide.label,guide.action):item('🎉','Campanha concluída',QUESTS.length+' de '+QUESTS.length+' missões concluídas.','Metas de evolução','career');
  const state=missionState(s);body+='<div class="mission-summary"><strong>Temporadas · '+state.seasons.length+' de '+SEASONS.length+' concluídas</strong><small>Missões dinâmicas e delegação · +'+state.bonus+' reputação</small></div>'+missions.filter(m=>!cityMode||!m.personal).map(missionCard).join('')+'<details><summary>Histórico de missões ('+state.history.length+')</summary>'+state.history.slice().reverse().map(h=>item(h.status==='claimed'?'✅':'⌛',missionTitle(h.id),'Dia '+h.day+' · '+(h.status==='claimed'?'Concluída':'Expirada'))).join('')+'</details>';
  body+='<details><summary>Campanha: '+Math.min(s.quest,QUESTS.length)+'/'+QUESTS.length+' concluídas</summary>'+QUESTS.map((quest,i)=>item(i<s.quest?'✅':i===s.quest?'📋':'🔒',quest.title,i<s.quest?'Concluída · recompensa recebida':i===s.quest?'Em andamento':quest.desc+' · 🪙 '+quest.reward)).join('')+'</details><div class="section-title">Desafios</div>'+item('☀️','Coletar '+d.goal+' materiais',d.progress+'/'+d.goal+' • 🪙 '+d.reward,d.claimed?'✓ Resgatado':'Resgatar','daily',d.claimed||d.progress<d.goal)+item('🏆','Reciclar '+w.goal+' materiais',Math.min(w.progress,w.goal)+'/'+w.goal+' • 🪙 120',w.claimed?'✓ Resgatado':'Resgatar','weekly',w.claimed||w.progress<w.goal)+item('🌱','Projetos da escola','Metas semanais da unidade atual.','Abrir','projects')+'<div class="section-title">Evento do dia</div>'+item(e.icon,e.name,eventGoal(e)+' · '+Math.min(e.progress,e.goal)+'/'+e.goal+' · 🪙 '+e.reward,e.claimed?'✓ Resgatado':'Abrir','calendar')+'<div class="section-title">Rotina escolar</div>'+item('🍳','Fluxo da merenda',(ingredientSource(s)==='garden'?'1. Colha na horta.':'1. Receba ingredientes no pátio.')+' 2. Prepare na cozinha. 3. Distribua '+(mealServiceArea(s)==='canteen'?'no refeitório.':'na cozinha.'),guide.action==='gotoKitchen'?'':'Ir à cozinha','gotoKitchen')+(guide.action==='gotoIngredients'?'':item('🥕',ingredientSource(s)==='garden'?'Horta escolar':'Recebimento de ingredientes','Único ponto de coleta de alimentos.','Ir','gotoIngredients'))+(mealServiceArea(s)==='canteen'&&guide.action!=='gotoServe'?item('🍽️','Refeitório','Distribuição de refeições prontas.','Ir','gotoCanteen'):'')+(guide.action==='gotoClass'?'':item('✏️','Organizar aula','Acesse a sala de aula e realize atividades.','Ir','gotoClass'))+(guide.action==='gotoLibrary'?'':item('📚','Organizar livros','Desbloqueie a biblioteca e organize livros.','Ir','gotoLibrary',!s.built.includes('library')));
  if(cityMode){const personal=missions.filter(m=>m.personal);title='Missões da Kátia';body='<div class="section-title">Vida pessoal</div>'+(personal.length?personal.map(missionCard).join(''):'<p>Todas as missões pessoais atuais foram concluídas.</p>')+'<details><summary>Missões e atividades escolares</summary>'+body+'</details>'}
 }
 if(mode==='report'){
  title='Relatório diário';const current=currentReport(s),history=s.management.history.slice().reverse();
  const report=r=>'<div class="stats"><div><b>'+money(r.income)+'</b><small>Receitas</small></div><div><b>'+money(r.expenses)+'</b><small>Despesas</small></div><div><b>'+money(r.opening)+'</b><small>Saldo inicial</small></div><div><b>'+money(r.closing)+'</b><small>Saldo final</small></div></div>'+item('📋','Atividades','Reciclados: '+(r.activity?.sold||0)+' · Refeições: '+(r.activity?.served||0)+' · Livros: '+(r.activity?.organized||0)+' · Aulas: '+(r.activity?.lessons||0))+Object.entries(CASH_CATEGORIES).filter(([k])=>r.categories[k]?.in||r.categories[k]?.out).map(([k,name])=>item('🪙',name,'+'+money(r.categories[k].in)+' / −'+money(r.categories[k].out))).join('');
  body='<p>Rede escolar · dados registrados desde a versão 8.6. O primeiro dia pode ser parcial.</p><div class="section-title">Dia '+current.day+' · Em andamento</div>'+report(current)+history.map(r=>'<details><summary>Dia '+r.day+' · Saldo '+money(r.closing)+'</summary>'+report(r)+'</details>').join('')+primary('Voltar à gestão','school');
 }
 if(mode==='school'){let o=operations(s),w=weekly(s),period=periodAt(s.minutes),weather=weatherAt(s.day);title='Gestão escolar';body='<div class="stats"><div><b>⭐ '+s.level+'</b><small>Nível da escola</small></div><div><b>🪙 '+money(s.cash)+'</b><small>Verba disponível</small></div><div><b>'+Math.round(o.learning)+'%</b><small>Aprendizagem</small></div><div><b>'+Math.round(o.cleanliness)+'%</b><small>Limpeza</small></div><div><b>'+Math.round(o.condition)+'%</b><small>Conservação</small></div><div><b>'+Math.round(o.satisfaction)+'%</b><small>Satisfação</small></div></div>'+item('📊','Relatório diário','Receitas, despesas e atividades dos últimos dias.','Abrir','report')+item('🛠️','Manutenção preventiva','Recupere conservação e limpeza.','🪙 40','maintain',s.cash<40||(o.condition>=98&&o.cleanliness>=98))+item('📅','Calendário escolar',currentEvent().name,'Abrir','calendar')+item('💼','Folha de pagamento','Escalas, diárias e faltas.','Abrir','payroll')+item('📒','Investimento em melhorias','🪙 '+money(o.spent)+' investidos em manutenção, capacitação e melhorias.')+'<div class="section-title">Operação da escola</div>'+item('📦','Estoque escolar','Ingredientes, refeições, livros e materiais pedagógicos.','Abrir','stock')+item('🌱','Projetos da escola','Objetivos semanais e recompensas por unidade.','Abrir','projects')+'<div class="section-title">Rotina e clima</div>'+item(period.icon,period.label,weather.icon+' '+weather.label+' • '+currentEvent().name,'Horários','schedule')+'<div class="section-title">Ambientes</div>'+Object.entries(ROOM_NAMES).filter(([id])=>['campus','classroom','kitchen'].includes(id)||(id==='admin'&&s.campus==='municipal'&&s.level>=4)||s.built.includes(id)||hasExpansionRoom(s,id)).map(([id,name])=>{let r=roomRank(s,id);return item('🏫',name,'Qualidade '+r+'/3',r>=3?'✓ Máximo':'🪙 '+(90+60*r),'room:'+id,r>=3||s.cash<90+60*r)}).join('') +item('📋','Missões e desafios','Campanha, desafios diários e semanais.','Abrir','tasks')+'<div class="section-title">Conquistas</div>'+BADGES.map(b=>item(b.icon,b.name,b.desc,s.achievements.includes(b.id)?'✓':'🔒','noop',true)).join('')+'<div class="section-title">Gestão da rede</div>'+item('🏫','Rede de escolas',s.unlockedCampuses.length+' campus • '+reputation(s)+' de reputação','Abrir','network')+item('🤝','Equipe escolar',s.staff.length+' funcionários • '+STUDENTS.filter(a=>s.level>=a.level).length+' alunos','Abrir','staff')+item('👩🏼','Perfil da Kátia','Conheça a personagem personalizada.','Abrir','profile')+'<p>Seu progresso é salvo neste dispositivo; exporte uma cópia do progresso em Configurações.</p>'}
 if(mode==='schedule'){title='Horários da escola';let f=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');body=PERIODS.map(p=>item(p.icon,p.label,f(p.start)+' – '+f(p.end))).join('')+item('🌙','Escola fechada','18:30 – 06:00 • descanso da equipe')+primary('Voltar à gestão','school')}
 if(mode==='settings'){title='Configurações · '+GAME_VERSION;body=(pendingUpdate?item('↻','Nova versão disponível','Seu progresso será salvo antes da atualização.','Atualizar','update'):'' )+item('↻','Versão '+GAME_VERSION,'Verifique se existe uma versão mais recente.','Verificar','checkUpdate')+item('🎚️','Qualidade gráfica',quality.mode==='auto'?'Nitidez estável e ajuste adaptativo':quality.mode==='eco'?'Economia de energia':'Alta fidelidade',quality.mode==='auto'?'Automática':quality.mode==='eco'?'Economia':'Alta','quality')+item('🪟','Interface compacta','Reduz o espaço ocupado pelos cartões e controles.',s.compactHUD?'Ligada':'Desligada','compactHUD')+item('◉','Cenário limpo','Exibe nomes próximos e destinos ativos. Todos os locais continuam no mapa.',s.focusLabels?'Ligado':'Desligado','focusLabels')+item('📊','Desempenho','<span id="perf-status">'+perfText()+'</span>')+item('📋','Diagnóstico de fluidez','Ande por alguns segundos e depois fique parada. Reabra este menu para comparar os últimos 60 s. '+diagnosticText(),'Zerar','resetPerf')+item('🎞️','Limite de FPS','O desempenho depende da tela e do aparelho. CPU: até 30 FPS; resolução real no monitor.',s.frameRate?s.frameRate+' FPS':'Automático','frameRate')+item('📈','Monitor de FPS','Mostra renderizador, taxa real, resolução e tempo de quadro.',s.showFps?'Ligado':'Desligado','showFps')+item('🛡️','Compatibilidade sem WebGL',renderer.software?'CPU em uso. Tente WebGL para maior desempenho.':'Renderização por CPU, para aparelhos sem suporte gráfico.',renderer.software?'Tentar WebGL':'Ativar','cpu')+item('🎵','Música','Trilha original, pausada ao sair do jogo.',s.music?'Ligada':'Desligada','music')+volumeRow('Música','musicVolume',s.musicVolume)+item('🔊','Efeitos sonoros','Coleta, moedas, passos e sino.',s.sound?'Ligado':'Desligado','sound')+volumeRow('Efeitos','effectsVolume',s.effectsVolume)+item('🌿','Som ambiente','Pássaros e vida no pátio.',s.ambience?'Ligado':'Desligado','ambience')+volumeRow('Ambiente','ambienceVolume',s.ambienceVolume)+item('🎧','Testar áudio','<span id="audio-status">'+gameAudio.status+'</span>','Ouvir','testAudio')+item('↻','Reativar áudio','Recupera o som após pausas do Android ou troca de aplicativo.','Reativar','resumeAudio')+item('📲','Instalar jogo','Adicione à tela inicial ou ao desktop.','Instalar','install')+item('⚡','Coleta por proximidade','Coleta recursos somente quando Kátia está parada junto ao local.',s.autoCollect?'Ligada':'Desligada','auto')+item('🎮','Como jogar','Controles e atividades do campus.','Abrir','tutorial')+item('💾','Salvamentos',saveRepository.cloud.available?'Local, nuvem e arquivos de backup.':'Local e arquivos de backup.','Abrir','backup')+'<p>Versão '+GAME_VERSION+' • '+RELEASE_DESCRIPTION+'</p><button class="danger" data-act="reset">Recomeçar o jogo</button>'}
 if(mode==='school'&&weatherAt(s.day).id==='rain'&&area==='campus')body+=item('🌧️','Ronda de chuva','Inspecione o pátio durante a chuva.','Registrar ronda','rainRonda');
 $('panel-title').textContent=title;$('panel-body').innerHTML=body;$('modal').hidden=false;if(previous!==mode)document.querySelector('.panel').scrollTop=0;document.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>act(b.dataset.act));if(mode==='profile')renderProfile();if(['boutique','wardrobe','fittingCatalog','fitting'].includes(mode))renderDressPreviews();$('panel-eyebrow').textContent=isCityScene(area)||['wallet','boutique','wardrobe','fittingCatalog','fitting','gym','cityGuide','citySquare'].includes(mode)?'VIDA PESSOAL':'ESCOLA DOS SONHOS';document.querySelectorAll('[data-volume]').forEach(input=>{input.oninput=()=>{s[input.dataset.volume]=Number(input.value)/100;input.nextElementSibling.textContent=input.value+'%';syncAmbience()};input.onchange=persist})}
function renderProfile(){let c=$('sprite-demo');if(!c)return;let k=((Math.round(profileAngle/(Math.PI/4))%8)+8)%8;let diag=k%2===1,col=Math.floor(k/2);c.style.setProperty('--sprite-col',[0,33.333,66.666,100][col]+'%');c.classList.toggle('atlas',spriteReady);c.classList.toggle('diagonal',diag&&diagonalReady)}
function goCampusNode(id,station=null){
 if(loveScene)return;
 closePanel();
 if(area===id&&station){journey=journeyGoal(id,station,world.nodes.find(n=>n.id===station)?.label||station);advanceJourney();nearest();return}
 const exterior=area==='campus'?world:makeWorld(s,'campus'),destination=exterior.nodes.find(n=>n.id===id);
 if(!destination||(station&&destination.kind!=='enter')){toast('Local indisponível neste campus.');return}
 const names={cook:'preparar merenda',serve:'distribuir refeição',servebig:'distribuir refeição',bookstock:'recolher livros',organize:'organizar livro',lesson:'atividade escolar'};
 journey=journeyGoal(id,station,names[station]||destination.label);advanceJourney();nearest();
}
function restoreSnapshot(value){journey=null;s=validateSnapshot(value);supplyNetwork(s);audioSettings(s);syncAmbience();configureQuality();life(s);operations(s);ensureDaily();weekly(s);eventProgress(s);lastLevel=s.level;npcState=[];let loc=resumeLocation(s);area=loc.area;p={x:loc.x,z:loc.z};cam={...p};follow=outside();settlePersonalSalary(s);lastGarden=Date.now();clearMove();rebuild();refresh();persist();closePanel();toast('Progresso restaurado!')}
async function manageCloud(action){try{if(action==='cloudsave'){let existing=await saveRepository.cloud.read();if(existing&&!confirm('Substituir a cópia da nuvem de '+new Date(existing.updatedAt).toLocaleString('pt-BR')+' pelo progresso atual?'))return;persist();await saveRepository.cloud.write(s,existing?.updatedAt||null);toast('Progresso salvo na nuvem!')}else{let data=await saveRepository.cloud.read();if(!data){toast('Nenhum progresso na nuvem ainda.');return}if(confirm('Restaurar a cópia da nuvem de '+new Date(data.updatedAt).toLocaleString('pt-BR')+'? O progresso local será substituído.'))restoreSnapshot(data.snapshot)}}catch(e){toast(e.message||'Falha ao acessar a nuvem.')}}
function act(a){
 if(busTrip||gymSession||restScene)return;
 if(['wallet','wardrobe','cityGuide','cityReturnGuide'].includes(a)){showPanel(a);return}
 if(a==='gotoCity'){goCityNode('city-gate');return}
 if(a==='gotoBoutique'){goCityNode('boutique');return}
 if(a==='gotoGym'){goCityNode('gym');return}
 if(a==='gotoHome'){goCityNode('home');return}
 if(a==='gotoBed'){goCityNode('home','home-bed');return}
 if(a==='gotoSquare'){goCityNode('city-square');return}
 if(a==='gotoReturn'){if(isCityScene(area))goCityNode('city-return');return}
 if(a==='gotoCityExit'){if(Object.hasOwn(CITY_ROOMS,area))goCityNode('city-exit');return}
 if(a.startsWith('tryDress:')){const d=fittingDress(a.slice(9));if(d&&dressArtReady(d)){fittingId=d.id;fittingSource=['boutique','wardrobe','fittingCatalog','gym'].includes(modal)?modal:'boutique';fittingAngle=0;fittingWalking=false;fittingGait=0;showPanel('fitting')}return}
 if(modal==='fitting'&&['fitLeft','fitRight','fitWalk','fitBack'].includes(a)){if(a==='fitBack'){showPanel(fittingSource);return}if(a==='fitLeft')fittingAngle=(fittingAngle+7)%8;if(a==='fitRight')fittingAngle=(fittingAngle+1)%8;if(a==='fitWalk'){fittingWalking=!fittingWalking;fittingGait=0;fittingLast=performance.now()}$('fit-direction').textContent=fittingDirections[fittingAngle];document.querySelector('[data-act="fitWalk"]').textContent=fittingWalking?'Parar demonstração':'Ver caminhando';renderDressPreviews();return}
 if(a.startsWith('purchaseDress:')){const d=DRESSES.find(v=>v.id===a.slice(14));if(d&&nearbyCityNode('boutique-counter')&&dressArtReady(d)&&purchaseDress(s,d.id)){dirty=true;persist();showPanel(modal==='fitting'?'fitting':'boutique');sfx('reward');toast('Vestido comprado e selecionado! 👗')}else toast('Aproxime-se do balcão ou confira o saldo.');return}
 if(a.startsWith('equipDress:')){const id=a.slice(11);if(equipDress(s,id==='default'?null:id)){dirty=true;persist();showPanel(['boutique','fitting','fittingCatalog'].includes(modal)?modal:'wardrobe');toast('Roupa selecionada!')}return}
 if(a==='startGym'){beginGym();return}

 if(a.startsWith('missionPin:')){let id=a.slice(11);if(missionState(s).pinned===id)missionState(s).pinned='';else pinMission(s,id);dirty=true;refresh();persist();showPanel('tasks');return}
 if(a.startsWith('missionClaim:')){let r=claimMission(s,a.slice(13));if(r){dirty=true;refresh();persist();showPanel('tasks');toast(r.personalCash?'Missão pessoal concluída! +'+r.personalCash+' na carteira':'Missão concluída! +'+r.cash+' de verba');sfx('reward')}return}
 if(a.startsWith('missionDelegate:')){let [id,worker]=a.slice(16).split('|');if(delegateMission(s,id,worker)){persist();showPanel('tasks');toast('Missão delegada à equipe.')}else toast('Funcionário indisponível para esta missão.');return}
 if(a.startsWith('missionCancel:')){delegateMission(s,a.slice(14),null);persist();showPanel('tasks');return}
 if(a==='gotoRomance'){act('gotoRafael');return}
 if(a==='rainRonda'){if(weatherAt(s.day).id==='rain'&&area==='campus'){missionEvent(s,'rainCare');dirty=true;persist();showPanel('school');toast('Ronda registrada.')}return}

 if(a==='couple'){showPanel('couple');return}
 if(a==='gotoRafael'){if(loveScene||restScene){closePanel();return}if(!onBench(s.minutes)){goCityNode('home','home-bed');return}if(s.campus!=='municipal')visitCampus('municipal');goCampusNode('rafael');return}
 if(a==='expansion'||a==='buildPanel'){showPanel(a==='expansion'?'expansion':'build');return}
 if(a==='expandLand'){if(expandCampus(s)){dirty=true;rebuild();refresh();persist();sfx('build');showPanel('expansion');toast('Novo terreno liberado!')}return}
 if(a.startsWith('expBuild:')){if(buildExpansionRoom(s,a.slice(9))){dirty=true;rebuild();refresh();persist();sfx('build');showPanel('expansion');toast('Novo ambiente construído!')}return}
 if(a.startsWith('expVisit:')){const room=EXPANSION_ROOMS.find(r=>r.id===a.slice(9));if(room&&hasExpansionRoom(s,room.id))goCampusNode(room.id,room.station);return}
 if(a.startsWith('expRank:')){if(upgradeRoom(s,a.slice(8))){dirty=true;rebuild();persist();showPanel('expansion');toast('Ambiente melhorado!')}return}
 if(a==='expClaim'){if(claimExpansion(s)){dirty=true;refresh();persist();showPanel('expansion');sfx('reward');toast('Projeto de expansão concluído!')}return}
 if(a==='report'){showPanel('report');return}if(a==='checkUpdate'){checkUpdate(true);return}if(a==='resetPerf'){frameStats.reset();callbackStats.reset();showPanel('settings');return}if(a==='focusLabels'){s.focusLabels=!s.focusLabels;sceneRevision++;persist();showPanel('settings');return}if(a==='compactHUD'){s.compactHUD=!s.compactHUD;syncCompactHUD();persist();showPanel('settings');return}if(a==='career'){showPanel('career');return}if(a.startsWith('career:')){if(claimCareer(s,a.slice(7))){dirty=true;refresh();persist();showPanel('career');toast('Meta de evolução concluída!')}return}if(a==='mapZoom'){let plan=document.querySelector('.local-plan'),button=document.querySelector('.plan-zoom');if(plan&&button){let expanded=plan.classList.toggle('plan-expanded');button.textContent=expanded?'−':'＋';button.setAttribute('aria-pressed',String(expanded))}return}if(a==='frameRate'){s.frameRate=RATE_OPTIONS[(RATE_OPTIONS.indexOf(s.frameRate||0)+1)%RATE_OPTIONS.length];configureQuality();persist();showPanel('settings');return}if(a==='showFps'){s.showFps=!s.showFps;fpsMonitor.hidden=!s.showFps;fpsMonitor.textContent=perfText();persist();showPanel('settings');return}if(a==='update'&&pendingUpdate){persist();if(!saveRepository.save(s)){toast('Não foi possível salvar. Atualização cancelada.');return}applyUpdate=true;pendingUpdate.postMessage('ACTIVATE_UPDATE');return}if(a==='quality'||a==='graphics'){nextQuality();showPanel('settings');return}if(a==='music'){s.music=!s.music;if(s.music)gameAudio.resumeFromGame();syncAmbience();persist();showPanel('settings');return}if(a==='resumeAudio'){gameAudio.resumeFromGame();toast('Áudio reativado. Confira os volumes.');return}if(a==='testAudio'){gameAudio.resumeFromGame();if(!s.sound||s.effectsVolume===0){toast('Ligue os efeitos e aumente o volume para testar.');return}sfx('bell');toast('Teste de áudio: sino escolar.');return}if(['dialog','calendar','payroll','decor','backup','map','settings'].includes(a)){showPanel(a);return}
 if(a==='cloudsave'||a==='cloudload'){manageCloud(a);return}if(a==='export'){persist();downloadSnapshot(s);toast('Cópia exportada.');return}if(a==='import'){let f=$('save-file');f.onchange=async()=>{try{let file=f.files[0];if(!file)return;if(file.size>220000)throw Error('Arquivo muito grande.');let value=validateSnapshot(JSON.parse(await file.text()));if(confirm('Restaurar este progresso? A cópia local atual será substituída.'))restoreSnapshot(value)}catch(e){toast(e.message||'Arquivo inválido.')}};f.click();return}
 if(a==='install'){if(installEvent){installEvent.prompt();installEvent=null}else toast('No menu do navegador, escolha Adicionar à tela inicial.');return}if(a==='ambience'){s.ambience=s.ambience===false;syncAmbience();persist();showPanel('settings');return}
 if(a.startsWith('support:')){let id=selectedPerson,npc=npcState.find(n=>n.id===id);if(!npc||dist(p,npc)>1.9||!isOnDuty(s,id)){closePanel();toast('Aproxime-se para conversar.');return}if(meetNeed(s,id,a.slice(8),npcStats(s,id))){workCredit(s);dirty=true;persist();showPanel('dialog',id);toast('Kátia ajudou '+npc.name+'!')}else toast('Aguarde um pouco ou verifique a mochila.');return}
 if(a==='claimEvent'){if(claimEvent(s)){dirty=true;persist();showPanel('calendar');toast('Evento concluído! 🎉');sfx('reward')}return}
 if(a==='payDebt'){if(payDebt(s)){dirty=true;persist();showPanel('payroll');toast('Pendência quitada!')}return}
 if(a.startsWith('shift:')||a.startsWith('shiftPayroll:')){let id=a.split(':')[1];if(changeShift(s,id)){persist();showPanel(a.startsWith('shiftPayroll:')?'payroll':'staff');toast('Escala atualizada.')}return}
 if(a.startsWith('cover:')){let id=a.slice(6);if(cover(s,id)){dirty=true;persist();showPanel('staff');toast('Falta coberta para hoje.')}else toast('Verba insuficiente.');return}
 if(a.startsWith('decor:')){let [,slot,id]=a.split(':');if(world.decorSlots?.find(v=>v.i===+slot&&v.free)&&decorate(s,area,+slot,id)){dirty=true;rebuild();persist();showPanel('decor');toast('Ambiente personalizado!')}return}
 if(a==='school'||a==='schedule'||a==='bag'){showPanel(a);return}if(a==='maintain'){if(maintain(s)){dirty=true;persist();showPanel('school');toast('Manutenção realizada!')}return}if(a==='weekly'){let panel=modal==='tasks'?'tasks':'school';if(claimWeekly(s)){dirty=true;persist();showPanel(panel);toast('Desafio semanal concluído!')}return}if(a.startsWith('room:')){if(upgradeRoom(s,a.slice(5))){dirty=true;rebuild();persist();showPanel('school');toast('Ambiente melhorado!')}return}if(a.startsWith('priority:')){if(setPriority(s,a.slice(9))){persist();showPanel('staff');toast('Prioridade de tarefa atualizada.')}return}if(a.startsWith('train:')){if(train(s,a.slice(6))){dirty=true;persist();showPanel('staff');toast('Capacitação concluída!')}return}if(a.startsWith('findnpc:')){let id=a.slice(8),n=npcState.find(v=>v.id===id&&npcPresent(s,v));if(n){walkToNPC(n);return}if(id.startsWith('student')){const loc=pupilScene(s,id);if(loc&&loc!=='campus'&&!isCityScene(loc)&&!isAbsent(s,id)){goCampusNode(loc);return}if(loc==='campus'&&isCityScene(area)){goCityNode('city-return');return}if(loc==='campus'&&!isCityScene(area)){closePanel();if(area!=='campus')enter('campus');n=npcState.find(v=>v.id===id&&npcPresent(s,v));if(n)walkToNPC(n);return}if(loc==='city'||loc==='city-boutique'||loc==='city-gym'){goCityNode(loc==='city'?'city-square':loc==='city-boutique'?'boutique':'gym');return}}if(area!=='campus'&&!isCityScene(area)&&isOnDuty(s,id)){closePanel();enter('campus');n=npcState.find(v=>v.id===id&&npcPresent(s,v))}if(n)walkToNPC(n);else toast('Pessoa indisponível neste momento.');return}if(a==='profile'||a==='network'||a==='staff'){showPanel(a);return}if(a==='closeProfile'){closePanel();return}if(a.startsWith('rotate:')){profileAngle+=Number(a.slice(7))*Math.PI/4;renderProfile();return}
 if(a.startsWith('campus:')){visitCampus(a.slice(7));return}if(a.startsWith('unlock:')){let id=a.slice(7);if(unlockCampus(s,id)){dirty=true;persist();visitCampus(id);toast('Novo campus desbloqueado! 🌻')}return}
 if(a.startsWith('hire:')){let id=a.slice(5);if(hireStaff(s,id)){dirty=true;persist();rebuild();showPanel('staff');toast('Novo funcionário chegou à escola! 🤝')}return}
 if(a.startsWith('local:')){let n=world.nodes.find(n=>n.id===a.slice(6));closePanel();if(n)navigate(n);return}if(a==='campus'){closePanel();let exit=world.nodes.find(n=>n.kind==='exit');if(exit)navigate(exit);return}if(a.startsWith('store:')){let k=a.slice(6);if(depositSupply(s,k)){dirty=true;persist();showPanel('bag');toast('Item guardado no estoque da escola.')}else toast('Estoque cheio ou item indisponível.');return}if(a==='stock'||a==='projects'){showPanel(a);return}if(a.startsWith('deposit:')||a.startsWith('withdraw:')||a.startsWith('order:')||a.startsWith('depositAll:')||a.startsWith('withdrawAll:')){let [action,k]=a.split(':');let ok=action==='deposit'?depositSupply(s,k):action==='withdraw'?withdrawSupply(s,k):action==='depositAll'?depositSupply(s,k,s[k]):action==='withdrawAll'?withdrawSupply(s,k,5):orderSupply(s,k);if(ok){dirty=true;refresh();persist();showPanel('stock');toast(action==='order'?'Pedido recebido!':'Estoque atualizado.')}else toast('Não foi possível movimentar o estoque.');return}if(a.startsWith('project:')){if(claimProject(s,a.slice(8))){dirty=true;refresh();persist();showPanel('projects');sfx('reward');toast('Projeto concluído!')}return}if(a==='start'){closePanel();try{localStorage.setItem('katia-v4-welcome','1')}catch{};return}if(a==='tutorial'){showPanel('welcome');return}if(a==='sell'){let amount=recycle(s);if(amount)workCredit(s);closePanel();feedback('Reciclagem concluída!','+'+amount+' 🪙');sfx('reward');refresh();persist();return}if(a==='bagup'){if(upgradeBag(s)){dirty=true;persist();showPanel('bag')}return}if(a.startsWith('discard:')){let key=a.slice(8);if(Object.hasOwn(ITEMS,key)&&s[key]>0&&confirm('Descartar 1 '+ITEMS[key].name.toLowerCase()+' sem recompensa?')){discardItem(s,key);dirty=true;persist();showPanel('bag')}return}if(a.startsWith('missionBuild:')){showPanel('build',a.slice(13));return}if(a.startsWith('build:')){let id=a.slice(6);if(buy(s,id)){closePanel();rebuild();feedback('Espaço desbloqueado! 🎉','🏫');sfx('build');persist()}return}if(a==='helper'){if(hireStaff(s,'recycling')){dirty=true;rebuild();persist();showPanel('staff')}return}
 if(a==='daily'){if(claimDaily(s)){dirty=true;persist();gain('+40 🪙');showPanel('tasks');toast('Desafio diário concluído!')}return}if(a==='gotoRecycle'){goCampusNode('recycle');return}if(a==='gotoCollect'){goCampusNode('paper');return}if(a==='gotoKitchen'){goCampusNode('kitchen','cook');return}if(a==='gotoIngredients'){goCampusNode(ingredientSource(s));return}if(a==='gotoServe'){let room=mealServiceArea(s);goCampusNode(room,room==='canteen'?'servebig':'serve');return}if(a==='gotoCanteen'){goCampusNode('canteen','servebig');return}if(a==='gotoClass'){goCampusNode('classroom','lesson');return}if(a==='gotoLibrary'){goCampusNode('library','organize');return}if(a==='gotoBooks'){goCampusNode('library','bookstock');return}if(a.startsWith('outfit:')){let i=Number(a.slice(7));if(canUseUniform(s.level,i)){s.outfit=i;persist();showPanel('profile');toast('Uniforme atualizado!')}return}if(a==='cpu'){s.graphics=renderer.software?'auto':'cpu';persist();let url=new URL(location.href);url.searchParams.delete('modo');location.replace(url.href);return}if(a==='sound'){s.sound=!s.sound;syncAmbience();persist();showPanel('settings');return}if(a==='auto'){s.autoCollect=!s.autoCollect;persist();showPanel('settings');$('action-title').textContent='';return}if(a==='save'){persist();toast('Jogo salvo.');return}if(a==='reset'&&confirm('Apagar todo o progresso neste navegador?')){s=DEFAULT();startReport(s);npcState=[];supplyNetwork(s);lastGarden=Date.now();audioSettings(s);syncAmbience();configureQuality();life(s);eventProgress(s);lastLevel=s.level;ensureDaily();operations(s);weekly(s);area='campus';p={x:9.6,z:12.3};clearMove();rebuild();persist();closePanel();return}}
$('turn-left').onclick=()=>spin-=Math.PI/4;$('turn-right').onclick=()=>spin+=Math.PI/4;$('zoom-in').onclick=()=>{zoom=clamp(zoom+.23,.65,2.1);follow=true};$('zoom-out').onclick=()=>{zoom=clamp(zoom-.23,.65,2.1);if(zoom<.85&&follow){follow=false;zoom=1}};$('fit').onclick=()=>{zoom=1;follow=!follow;spin=.78;toast(follow?'Câmera acompanha a Kátia':'Visão panorâmica')};
const fullscreenButton=$('fullscreen'),fullscreenPath=fullscreenButton.querySelector('path');
fullscreenButton.hidden=!document.fullscreenEnabled||typeof $('game').requestFullscreen!=='function';
function syncFullscreen(){
 const active=document.fullscreenElement===$('game'),label=active?'Sair da tela cheia':'Tela cheia';
 fullscreenButton.setAttribute('aria-pressed',String(active));fullscreenButton.setAttribute('aria-label',label);fullscreenButton.title=label;
 fullscreenPath.setAttribute('d',active?'M3 8h5V3m13 5h-5V3M8 21v-5H3m13 5v-5h5':'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5');
 floating?.cancel();keys={};joy={x:0,z:0};hold=false;
 // Repaint after native fullscreen/viewport geometry has settled; keep camera and quality preferences.
 screenW=screenH=0;pacer.reset();measureHUD();requestAnimationFrame(measureHUD);
}
fullscreenButton.onclick=async()=>{try{floating?.cancel();if(document.fullscreenElement)await document.exitFullscreen();else await $('game').requestFullscreen()}catch{toast('Tela cheia não disponível neste navegador.')}};
document.addEventListener('fullscreenchange',syncFullscreen);
window.addEventListener('orientationchange',()=>{floating?.cancel();screenW=screenH=0;requestAnimationFrame(measureHUD)});

function controlGuide(){$('guide').textContent=matchMedia('(pointer:fine)').matches?'WASD / setas · E para agir · roda do mouse para zoom':'Arraste para andar • Toque para ir'}controlGuide();window.addEventListener('resize',controlGuide);
let floating=null,started=false,recovering=false;
function bindCanvasControls(){syncGraphicsControl();floating?.cancel();canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom-e.deltaY*.001,.66,2.05);follow=zoom>.85},{passive:false});
 floating=bindFloatingJoystick({surface:canvas,base:$('joystick'),knob:$('knob'),canStart:()=>!modal&&!loveScene&&!busTrip&&!gymSession&&!restScene&&!paused&&$('loading').hidden,onStart:()=>{journey=null;clearMove();interruptCollection()},onInput:v=>{joy=v;if(v.x||v.z)interruptCollection()},onEnd:()=>{clearMove();interruptCollection()},onTap:clickGround});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(started)recoverGraphics()});
}
function useLightRenderer(){floating?.cancel();renderer=new SoftwareRenderer(freshCanvas());configureQuality();if(world){installStaticMesh();renderer.lights=interiorLights(world,s)}bindCanvasControls();persist()}
function renderFirstFrame(){snapMotion();measureHUD();renderer.resize();camera(1);renderer.basis();const actors=visibleNPCFrame();renderer.render(dynamic(actors),interiorNight(world,s,updateClock()),sceneSprites(actors),true);if(renderer.gl?.isContextLost())throw Error('Contexto WebGL perdido');drawLabels()}
async function recoverGraphics(){if(recovering||renderer.software)return;recovering=true;paused=true;syncLoop();showLoading();loadingStep(88,'Ajustando os gráficos...');try{await paint();useLightRenderer();renderFirstFrame();loadingStep(100,'Tudo pronto!');await paint();revealGame();last=performance.now();paused=false;syncLoop()}catch(e){console.error(e);loadingFailure('Não foi possível recuperar os gráficos.')}finally{recovering=false}}
window.addEventListener('keydown',e=>{if(!$('loading').hidden||restScene)return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();if(e.key==='Escape'){if(gymSession)stopGym();else if(modal)closePanel();return}if(!modal&&e.key==='q'){spin-=Math.PI/4;return}if(!modal&&e.key==='r'){spin+=Math.PI/4;return}if(busTrip||gymSession||restScene)return;if((e.key===' '||e.key==='e')&&!modal){if(!e.repeat)interact(near);return}keys[e.key]=true;if(movementIntent())interruptCollection()});window.addEventListener('keyup',e=>keys[e.key]=false);window.addEventListener('blur',()=>{keys={};floating?.cancel();joy={x:0,z:0};interruptCollection()});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys={};floating?.cancel();joy={x:0,z:0};clearMove();interruptCollection();let now=Date.now();gardenIncome(s,now-lastGarden);lastGarden=now;persist();paused=true;frameStats.interrupt();callbackStats.interrupt();syncLoop()}else{paused=recovering;last=performance.now();if(restScene)restScene.lastVisualAt=null;pacer.reset();stepper.reset();snapMotion();renderWindow=0;renderSamples=0;renderCost=0;syncLoop()}});window.addEventListener('pagehide',()=>{frameStats.interrupt();callbackStats.interrupt();gameLoop.stop();persist()});window.addEventListener('pageshow',()=>{last=performance.now();if(restScene)restScene.lastVisualAt=null;stepper.reset();snapMotion();pacer.reset();syncLoop()});
const paint=()=>new Promise(resolve=>requestAnimationFrame(resolve));
function ensureGameStyles(){let css=$('game-css');return new Promise((resolve,reject)=>{let done=()=>{clearTimeout(timer);css.media='all';resolve()};let timer=setTimeout(()=>{if(css.sheet)done();else reject(Error('Estilos indisponíveis'))},8000);if(css.sheet)done();else{css.addEventListener('load',done,{once:true});css.addEventListener('error',()=>{clearTimeout(timer);reject(Error('Não foi possível carregar os estilos'))},{once:true})}})}
async function boot(){
 try{
  loadingStep(12,'Preparando os gráficos...');
  await ensureGameStyles();await paint();
  try{renderer=s.graphics==='cpu'?new SoftwareRenderer(canvas):new Renderer(canvas);configureQuality();bindCanvasControls()}catch(e){useLightRenderer()}
  loadingStep(42,'Montando sua escola...');await paint();
  rebuild();cam={x:p.x,z:p.z};follow=outside();if(settlePersonalSalary(s))persist();refresh();
  loadingStep(70,'Carregando a Kátia e os detalhes...');
  await Promise.race([Promise.allSettled([spriteImage.decode(),idleImage.decode(),fallbackImage.decode(),diagonalImage.decode(),diagonalIdle.decode(),rafaelSeated.decode(),katiaSeated.decode(),...Object.values(coupleImages).map(i=>i.decode()),...Array.from(npcImages.values(),i=>i.decode()),rafaelWalking.decode(),rafaelBedImage.decode(),coupleBedImage.decode(),...(isCityScene(area)?[...Object.values(dressImages),...Object.values(apparelImages)].map(i=>i.decode()):[])]),new Promise(resolve=>setTimeout(resolve,2500))]);
  coupleArt=Object.values(coupleImages).every(i=>i.complete&&i.naturalWidth>0);if(coupleArt)rebuild();
  loadingStep(92,'Organizando o pátio...');
  try{renderFirstFrame()}catch(e){if(renderer.software)throw e;useLightRenderer();renderFirstFrame()}
  loadingStep(100,'Tudo pronto!');
  // Reveal the already rendered canvas atomically; no intermediate page or reload.
  revealGame();started=true;last=performance.now();
  if(s.offline>0){toast('Bem-vindo de volta! A horta rendeu '+s.offline+' de verba.');s.offline=0;persist()}
  try{if(!localStorage.getItem('katia-v4-welcome')){localStorage.setItem('katia-v4-welcome','1');toast('Arraste para andar ou toque no chão para navegar.')}}catch{}
  syncLoop()
 }catch(e){console.error(e);loadingFailure('Não foi possível iniciar o cenário.')}
}
let pendingUpdate=null,updateRegistration=null,noticeEpoch=0;
function setPendingUpdate(worker){
 if(pendingUpdate===worker)return;
 pendingUpdate=worker;
 $('settings').classList.toggle('update-ready',!!worker);
 $('settings').setAttribute('aria-label',worker?'Configurações — atualização disponível':'Configurações');
 if(worker)toast('Atualização disponível. Abra Configurações para aplicar.');
 if(modal==='settings')showPanel('settings');
}
async function publishedRelease(){
 try{const res=await fetch(new URL('version.json',location.href),{cache:'no-store'});if(res.ok)return (await res.json()).version}catch{}
 return null;
}
async function inspectWaiting(published=null,manual=false){
 const worker=updateRegistration?.waiting,epoch=++noticeEpoch;
 if(!worker){setPendingUpdate(null);return 'none'}
 const version=await queryWorkerVersion(worker);
 if(epoch!==noticeEpoch||worker!==updateRegistration?.waiting)return 'changed';
 const kind=updateKind(GAME_VERSION,version,published);
 setPendingUpdate(kind==='newer'?worker:null);
 // Already running this exact game: finish only the offline cache, no reload.
 if(kind==='same-cache'&&manual){
  persist();if(saveRepository.save(s))worker.postMessage('ACTIVATE_UPDATE');
 }
 return kind;
}
async function checkUpdate(manual=false){
 const published=manual?await publishedRelease():null;
 if(manual&&isNewerVersion(published,GAME_VERSION)){
  if(!confirm('Versão publicada: '+published+'. Salvar progresso e atualizar agora?'))return;
  persist();if(!saveRepository.save(s)){toast('Não foi possível salvar. Atualização cancelada.');return}
  try{await updateRegistration?.update()}catch{}
  const url=new URL('./',location.href);url.searchParams.set('_v',published);location.href=url.href;return;
 }
 if(!updateRegistration){if(manual)toast(published===GAME_VERSION?'Você já está na versão atual.':'Atualização indisponível neste navegador.');return}
 try{
  await updateRegistration.update();
  const kind=await inspectWaiting(published,manual);
  if(manual){
   if(kind==='newer')toast('Nova versão disponível. Abra Configurações para atualizar.');
   else if(published===GAME_VERSION||kind==='same-cache')toast('Você já está na versão '+GAME_VERSION+'.');
   else if(updateRegistration.installing)toast('Verificando cache offline…');
   else if(published)toast('Nenhuma versão mais recente neste endereço.');
   else toast('Não foi possível confirmar a versão publicada. Confira a conexão.');
  }
 }catch{if(manual)toast(published===GAME_VERSION?'Você já está na versão atual.':'Não foi possível verificar. Confira a conexão.')}
}
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  updateRegistration=reg;
  const notice=()=>{void inspectWaiting()};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate()});
  notice();reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',notice));
 }).catch(()=>{});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(applyUpdate){persist();location.href=new URL('./',location.href).href}else setPendingUpdate(null)});
}
let applyUpdate=false;
boot();

