// Real Chromium mobile viewport against the static deployment, including service worker.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const version=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).version;
import {DEFAULT} from '../web/model.mjs';
import {makeWorld} from '../web/world.mjs';
import {CITY_RULES,CITY_ROOMS,visitCity} from '../web/city.mjs';
const root=resolve('pages-dist'),types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{const pathname=new URL(req.url,'http://localhost').pathname;const file=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(root+sep))throw Error('bad path');res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end()}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2.75,isMobile:true,hasTouch:true});
 const page=await ctx.newPage(),url='http://127.0.0.1:'+server.address().port+'/';
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript((state)=>{if(!localStorage.getItem('katia-school-v3'))localStorage.setItem('katia-school-v3',JSON.stringify(state))},{...DEFAULT(),cash:321,food:2,graphics:'cpu',location:{campus:'municipal',area:'classroom',x:5,z:6}});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForSelector('#loading',{state:'hidden',timeout:60000});
 assert.match(await page.locator('#world-title').innerText(),/SALA DE AULA/i);
 // Exercise the actual WebGL depth pass even though gameplay starts in CPU mode.
 const visibility=await page.evaluate(async()=>{
  const script=document.querySelector('script[src*="main3.mjs"]');
  const {Renderer,spriteProjection}=await import(new URL('engine.mjs',script.src).href);
  const c=document.createElement('canvas');c.style.cssText='position:fixed;width:128px;height:128px;left:0;top:0';document.body.append(c);
  const r=new Renderer(c);r.target=[0,.6,0];r.half=4;r.basis();
  const source=document.createElement('canvas');source.width=source.height=2;const g=source.getContext('2d');g.fillStyle='#ff0000';g.fillRect(0,0,2,2);
  const image=new Image();image.src=source.toDataURL();await image.decode();
  const sprite={x:0,z:0,height:2.48,image,cols:1,rows:1,col:0,row:0},gl=r.gl,rect=spriteProjection(r,sprite);
  const x=Math.floor((rect.left+rect.right)/2*c.width/r.width),y=c.height-1-Math.floor((rect.top+rect.bottom)/2*c.height/r.height);
  function draw(depth){gl.clearColor(0,0,0,1);gl.clearDepth(depth);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);r.drawSprite(sprite);const pixel=new Uint8Array(4);gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);return pixel[0]}
  const result=[draw(0),draw(0),draw(1),gl.getParameter(gl.DEPTH_FUNC)===gl.LESS];c.remove();return result;
 });assert.equal(visibility[0],0);assert.equal(visibility[1],0);assert.equal(visibility[2],255);assert.equal(visibility[3],true);
 console.log('PASS: WebGL natural occlusion, full visible opacity, depth state.');

 const control=page.locator('#light-mode');
 assert.equal(await control.getAttribute('data-quality'),'auto');assert.equal(await control.getAttribute('aria-pressed'),'false');
 const startUrl=page.url(),documentId=await page.evaluate(()=>performance.timeOrigin);
 for(const mode of ['eco','high','auto']){await control.click();assert.equal(await control.getAttribute('data-quality'),mode);assert.equal(await control.getAttribute('aria-pressed'),String(mode==='eco'));}
 assert.equal(page.url(),startUrl);assert.equal(await page.evaluate(()=>performance.timeOrigin),documentId);
 assert.equal(await page.locator('#cash').innerText(),'321');
 assert.match(await page.locator('#mission-guide').innerText(),/Coletar papel/);
 await page.locator('[data-panel="school"]').click();
 await page.locator('[data-act="report"]').click();
 assert.match(await page.locator('#panel-title').innerText(),/Relatório diário/);
 assert.match(await page.locator('#panel-body').innerText(),/Saldo inicial/);
 await page.locator('[data-act="school"]').click();
 await page.locator('[data-act="stock"]').click();
 assert.match(await page.locator('#panel-title').innerText(),/Estoque escolar/);
 await page.locator('[data-act="deposit:food"]').click();
 let snapshot=await page.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')));
 assert.equal(snapshot.food,1);assert.equal(snapshot.schoolStock.municipal.items.food,13);
 await page.locator('[data-act="withdraw:food"]').click();
 snapshot=await page.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')));
 assert.equal(snapshot.food,2);assert.equal(snapshot.schoolStock.municipal.items.food,12);
 await page.locator('[data-act="depositAll:food"]').click();snapshot=await page.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')));assert.equal(snapshot.food,0);assert.equal(snapshot.schoolStock.municipal.items.food,14);
 await page.locator('[data-act="withdrawAll:food"]').click();snapshot=await page.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')));assert.equal(snapshot.food,5);assert.equal(snapshot.schoolStock.municipal.items.food,9);
 await page.locator('[data-act="depositAll:food"]').click();await page.locator('[data-act="withdraw:food"]').click();await page.locator('[data-act="withdraw:food"]').click();
 await page.locator('[data-act="school"]').click();
 await page.locator('[data-act="projects"]').click();
 assert.match(await page.locator('#panel-body').innerText(),/Cozinha em atividade/);
 assert.equal(await page.locator('[data-act^="project:"]').count(),4);
 await page.locator('#close').click();
 await page.locator('[data-panel="staff"]').click();
 assert.match(await page.locator('#panel-body').innerText(),/pessoas em atividade/);
 await page.locator('#close').click();
 await page.locator('#settings').click();
 assert.equal(await page.locator('#panel-title').innerText(),'Configurações · '+version);
 assert.equal(await page.locator('[data-act="checkUpdate"]').count(),1);
 await page.locator('[data-act="compactHUD"]').click();assert(await page.locator('#game').evaluate(el=>el.classList.contains('compact-hud')));
 await page.locator('[data-act="compactHUD"]').click();assert(!(await page.locator('#game').evaluate(el=>el.classList.contains('compact-hud'))));
 await page.locator('[data-act="focusLabels"]').click();
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')).focusLabels),true);
 await page.locator('[data-act="focusLabels"]').click();
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')).focusLabels),false);
 await page.locator('[data-act="resumeAudio"]').click();
 await page.waitForFunction(()=>document.querySelector('#audio-status')?.textContent.includes('Áudio do jogo ativo'),null,{timeout:30000});
 await page.locator('[data-act="resetPerf"]').click();
 assert.match(await page.locator('#panel-body').innerText(),/Amostra insuficiente/);
 const frozenClock=await page.locator('#clock').innerText();
 await page.waitForTimeout(1200);assert.equal(await page.locator('#clock').innerText(),frozenClock);
 await page.locator('#close').click();
 await page.waitForTimeout(3600);
 assert.notEqual(await page.locator('#clock').innerText(),frozenClock);
 await page.locator('#settings').click();
 const diagnostic=await page.locator('[data-act="resetPerf"]').locator('..').innerText();
 assert.match(diagnostic,/Parada: [\d.]+ FPS/);
 await page.locator('#close').click();
 // The quality control remains accessible and touchable on a narrow mobile viewport.
 const box=await control.boundingBox();assert(box.width>=40&&box.height>=40);
 const hudChecks=[];
 for(const [width,height] of [[320,568],[390,844],[432,900],[844,390],[1024,768]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(300);
  const geometry=await page.evaluate(()=>{
   const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};
   const selectors=['.cam','.actions','.dock'];
   return {zones:selectors.map(sel=>rect(document.querySelector(sel))),buttons:[...document.querySelectorAll('.dock button')].map(rect),icons:[...document.querySelectorAll('.dock button span')].map(el=>el.textContent),width:innerWidth,height:innerHeight}
  });
  const hit=(a,b)=>a.x<b.x+b.w-.5&&a.x+a.w>b.x+.5&&a.y<b.y+b.h-.5&&a.y+a.h>b.y+.5;
  for(let i=0;i<geometry.zones.length;i++){const a=geometry.zones[i];assert(a.x>=-1&&a.y>=-1&&a.x+a.w<=geometry.width+1&&a.y+a.h<=geometry.height+1,'HUD out of bounds at '+width+'x'+height);for(let j=i+1;j<geometry.zones.length;j++)assert(!hit(a,geometry.zones[j]),'HUD overlap at '+width+'x'+height)}
  for(let i=0;i<geometry.buttons.length-1;i++)assert(!hit(geometry.buttons[i],geometry.buttons[i+1]),'menu overlap');
  assert.deepEqual(geometry.icons,['🎒','🗺️','📋','🔨','👥','🏆']);
  hudChecks.push(width+'x'+height);
 }
 console.log('PASS: non-overlapping HUD, original colorful icons and in-bounds controls at '+hudChecks.join(', '));
 // True fullscreen transitions plus simulated Android cutout/system-bar insets.
 async function checkTopHUD(label){
  const g=await page.evaluate(()=>{
   const rect=el=>{const r=el.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}};
   return {game:rect(document.querySelector('#game')),canvas:rect(document.querySelector('#scene')),top:rect(document.querySelector('.top')),mission:rect(document.querySelector('.mission')),clock:rect(document.querySelector('.clock')),items:[...document.querySelectorAll('.identity,.resource,#settings')].map(rect),bottom:rect(document.querySelector('.dock'))};
  });
  const hit=(a,b)=>a.x<b.x+b.w-.5&&a.x+a.w>b.x+.5&&a.y<b.y+b.h-.5&&a.y+a.h>b.y+.5;
  const inside=(a,b)=>a.x>=b.x-1&&a.y>=b.y-1&&a.x+a.w<=b.x+b.w+1&&a.y+a.h<=b.y+b.h+1;
  assert(inside(g.canvas,g.game)&&inside(g.game,g.canvas),label+': canvas coverage');
  for(const r of [...g.items,g.top,g.mission,g.clock,g.bottom].filter(r=>r.w&&r.h))assert(inside(r,g.game),label+': clipped HUD');
  for(let i=0;i<g.items.length;i++)for(let j=i+1;j<g.items.length;j++)assert(!hit(g.items[i],g.items[j]),label+': resource/header overlap');
  if(g.mission.h&&g.clock.h){assert(g.mission.y>=g.top.y+g.top.h+5,label+': mission covers resources');assert(g.clock.y>=g.top.y+g.top.h+5,label+': clock covers resources');assert(!hit(g.mission,g.clock),label+': mission/clock overlap')}
 }
 for(const [width,height] of [[320,568],[390,844],[432,956],[844,390],[1024,768]]){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>{const el=document.querySelector('#game');el.style.setProperty('--hud-safe-top','44px');el.style.setProperty('--hud-safe-bottom','24px');el.style.setProperty('--hud-safe-left','8px');el.style.setProperty('--hud-safe-right','8px')});
  await page.waitForTimeout(300);await checkTopHUD(width+'x'+height+' safe area');
 }
 await page.setViewportSize({width:432,height:956});
 const full=page.locator('#fullscreen');
 assert(await full.isVisible(),'Chromium fullscreen control available');
 await full.click();await page.waitForFunction(()=>document.fullscreenElement===document.querySelector('#game')&&document.querySelector('#fullscreen').getAttribute('aria-pressed')==='true');
 assert.equal(await full.getAttribute('aria-pressed'),'true');assert.equal(await full.getAttribute('aria-label'),'Sair da tela cheia');
 await checkTopHUD('fullscreen with cutout');
 await page.locator('#mission-toggle').click();await checkTopHUD('fullscreen collapsed mission');await page.locator('#mission-toggle').click();
 await full.click();await page.waitForFunction(()=>!document.fullscreenElement&&document.querySelector('#fullscreen').getAttribute('aria-pressed')==='false');
 assert.equal(await full.getAttribute('aria-pressed'),'false');await checkTopHUD('exit fullscreen');
 await full.click();await page.waitForFunction(()=>!!document.fullscreenElement&&document.querySelector('#fullscreen').getAttribute('aria-pressed')==='true');await page.evaluate(()=>document.exitFullscreen());await page.waitForFunction(()=>!document.fullscreenElement&&document.querySelector('#fullscreen').getAttribute('aria-pressed')==='false');
 assert.equal(await full.getAttribute('aria-pressed'),'false');await checkTopHUD('system exit');
 assert.equal(await page.evaluate(()=>performance.timeOrigin),documentId);assert.equal(await page.locator('#cash').innerText(),'321');
 await page.evaluate(()=>document.querySelector('#game').removeAttribute('style'));
 await page.setViewportSize({width:390,height:844});
 console.log('PASS: fullscreen enter/exit, native exit, safe areas, header and clock/mission flow, canvas coverage, no reload or progress loss.');

 await page.evaluate(async()=>{await navigator.serviceWorker.ready});
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{timeout:30000});
 await ctx.setOffline(true);
 const audio=await page.evaluate(async()=>{let r=await fetch('./assets/audio/tema-escola.mp3');return [r.status,(await r.arrayBuffer()).byteLength]});assert.equal(audio[0],200);assert(audio[1]>0);
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForSelector('#loading',{state:'hidden',timeout:60000});
 assert.match(await page.locator('#world-title').innerText(),/SALA DE AULA/i);assert.equal(await page.locator('#cash').innerText(),'321');
 assert.deepEqual(errors,[]);
 console.log('PASS: Chromium mobile, CPU quality modes without reload, touch sizing, position/cash persistence, offline reload, audio cache, school stock transfers and four projects.');
 if(process.env.KATIA_SCREENSHOT)await page.screenshot({path:process.env.KATIA_SCREENSHOT});
 await ctx.close();
 // Resource proximity is a location, not a collection animation while moving.
 const collectContext=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const collectPage=await collectContext.newPage(),collectErrors=[];collectPage.on('pageerror',e=>collectErrors.push(e.message));
 const collectSeed={...DEFAULT(),graphics:'cpu',sound:false,autoCollect:false};
 const paperNode=makeWorld(collectSeed,'campus').nodes.find(n=>n.id==='paper');
 collectSeed.location={campus:'municipal',area:'campus',x:paperNode.x,z:paperNode.z};
 await collectPage.addInitScript(state=>{if(!localStorage.getItem('katia-school-v3'))localStorage.setItem('katia-school-v3',JSON.stringify(state))},collectSeed);
 await collectPage.goto(url,{waitUntil:'domcontentloaded'});await collectPage.waitForSelector('#loading',{state:'hidden',timeout:60000});
 await collectPage.waitForFunction(()=>document.querySelector('#action-title').textContent.includes('Coletar papel'),null,{timeout:15000});
 await collectPage.locator('#action').click();
 await collectPage.waitForFunction(()=>document.querySelector('#gain').dataset.kind==='collection',null,{timeout:5000});
 await collectPage.keyboard.down('ArrowLeft');await collectPage.keyboard.down('ArrowRight');
 await collectPage.waitForFunction(()=>!document.querySelector('#action-title').textContent.includes('Coletar')&&document.querySelector('#gain').dataset.kind!=='collection',null,{timeout:5000});
 assert(await collectPage.locator('#action').isDisabled());assert.equal(await collectPage.locator('[data-node="paper"].near').count(),0);
 await collectPage.keyboard.up('ArrowLeft');await collectPage.keyboard.up('ArrowRight');
 await collectPage.waitForFunction(()=>document.querySelector('#action-title').textContent.includes('Coletar papel'),null,{timeout:15000});
 assert.deepEqual(collectErrors,[]);await collectContext.close();
 console.log('PASS: active resource prompt and collection gain cancel on movement input; prompt returns only after stopping.');
 // Full romance encounter on the municipal plaza, then a reload during the active boost.
 const loveContext=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const lovePage=await loveContext.newPage(),loveErrors=[];
 lovePage.on('pageerror',e=>loveErrors.push(e.message));
 await lovePage.addInitScript(state=>{if(!localStorage.getItem('katia-school-v3'))localStorage.setItem('katia-school-v3',JSON.stringify(state))},{...DEFAULT(),graphics:'auto',sound:false,location:{campus:'municipal',area:'campus',x:15.2,z:28.55}});
 await lovePage.goto(url,{waitUntil:'domcontentloaded'});await lovePage.waitForSelector('#loading',{state:'hidden',timeout:60000});
 assert.match(await lovePage.locator('#action-title').innerText(),/Sentar com Rafael/);
 await lovePage.locator('#turn-right').click();await lovePage.waitForTimeout(500);await lovePage.locator('#turn-left').click();await lovePage.waitForTimeout(500);
 await lovePage.locator('#action').click();await lovePage.waitForFunction(()=>!document.querySelector('#love-hearts').hidden,null,{timeout:15000});
 assert.match(await lovePage.locator('#action-title').innerText(),/Nosso primeiro momento/);
 if(process.env.KATIA_ROMANCE_SCREENSHOT)await lovePage.screenshot({path:process.env.KATIA_ROMANCE_SCREENSHOT});
 await lovePage.waitForSelector('#love-boost',{state:'visible',timeout:60000});
 const deadlines=await lovePage.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')).love);
 assert(deadlines.until>Date.now());assert.equal(deadlines.readyAt-deadlines.until,120000);
 assert(await lovePage.locator('#action').isDisabled());
 await lovePage.reload({waitUntil:'domcontentloaded'});await lovePage.waitForSelector('#loading',{state:'hidden',timeout:60000});
 await lovePage.waitForSelector('#love-boost',{state:'visible',timeout:15000});
 assert.deepEqual(await lovePage.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')).love),deadlines);
 const bond=await lovePage.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')).relationship);
 assert.equal(bond.meetings,1);assert.deepEqual(bond.seen,['first']);
 await lovePage.locator('[data-panel="staff"]').click();await lovePage.locator('[data-act="couple"]').click();
 assert.match(await lovePage.locator('#panel-title').innerText(),/Diário de Kátia e Rafael/);
 assert.match(await lovePage.locator('#panel-body').innerText(),/Nosso primeiro momento/);
 assert.match(await lovePage.locator('#panel-body').innerText(),/Companheirismo/);
 assert.deepEqual(loveErrors,[]);await loveContext.close();
 console.log('PASS: seated encounter, animated hearts, temporary boost, locked cooldown, persisted deadlines and no browser errors.');
 const foodContext=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const foodPage=await foodContext.newPage(),foodErrors=[];foodPage.on('pageerror',e=>foodErrors.push(e.message));
 await foodPage.addInitScript(state=>{if(!localStorage.getItem('katia-school-v3'))localStorage.setItem('katia-school-v3',JSON.stringify(state))},{...DEFAULT(),xp:180,level:5,built:['garden','canteen'],graphics:'cpu',food:2,sound:false,location:{campus:'municipal',area:'kitchen',x:5.9,z:2.05}});
 await foodPage.goto(url,{waitUntil:'domcontentloaded'});await foodPage.waitForSelector('#loading',{state:'hidden',timeout:60000});
 await foodPage.locator('[data-panel="map"]').click();
 assert.equal(await foodPage.locator('[data-act="local:pantry"]').count(),0);
 assert.equal(await foodPage.locator('[data-act="local:serve"]').count(),0);
 assert(await foodPage.locator('[data-act="local:cook"]').count()>0);
 await foodPage.locator('#close').click();
 assert.match(await foodPage.locator('#action-title').innerText(),/Preparar merenda/);
 await foodPage.locator('#action').click();
 assert.equal(await foodPage.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')).meal),1);
 await foodPage.locator('[data-panel="tasks"]').click();
 assert.match(await foodPage.locator('#panel-body').innerText(),/Colha na horta/);
 assert.match(await foodPage.locator('#panel-body').innerText(),/Distribua no refeitório/);
 assert.equal(await foodPage.locator('[data-act="gotoIngredients"]').count(),1);
 await foodPage.locator('[data-act="gotoCanteen"]').click();
 await foodPage.waitForFunction(()=>document.querySelector('#action-title').textContent.startsWith('Indo:'));
 await foodPage.locator('#action').click();assert(!(await foodPage.locator('#action-title').innerText()).startsWith('Indo:'));
 await foodPage.locator('[data-panel="tasks"]').click();await foodPage.locator('[data-act="gotoCanteen"]').click();
 await foodPage.waitForFunction(()=>JSON.parse(localStorage.getItem('katia-school-v3')).served===1,null,{timeout:60000});
 assert.match(await foodPage.locator('#world-title').innerText(),/REFEITÓRIO/i);
 assert.equal(await foodPage.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')).meal),0);
 assert.deepEqual(foodErrors,[]);await foodContext.close();
 console.log('PASS: cancellable guided route from kitchen through campus into canteen, automatic serving once.');
 console.log('PASS: mobile kitchen does not duplicate harvest or serving after construction, cooking works, and food guide points to the garden and canteen.');
 // Purchase expansion from the construction panel in a real mobile browser, then use a new room.
 const expContext=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const expPage=await expContext.newPage(),expErrors=[];expPage.on('pageerror',e=>expErrors.push(e.message));
 await expPage.addInitScript(state=>{if(!localStorage.getItem('katia-school-v3'))localStorage.setItem('katia-school-v3',JSON.stringify(state))},{...DEFAULT(),cash:5000,xp:540,level:13,quest:8,built:['library','garden','lab'],graphics:'auto',sound:false,location:{campus:'municipal',area:'campus',x:34,z:10}});
 await expPage.goto(url,{waitUntil:'domcontentloaded'});await expPage.waitForSelector('#loading',{state:'hidden',timeout:60000});
 await expPage.locator('[data-panel="build"]').click();await expPage.locator('[data-act="expansion"]').click();
 assert.match(await expPage.locator('#panel-title').innerText(),/Expansão do campus/);
 assert(await expPage.locator('[data-act="expBuild:arts"]').isDisabled());
 await expPage.locator('[data-act="expandLand"]').click();assert.match(await expPage.locator('#panel-body').innerText(),/50 × 32/);
 await expPage.locator('[data-act="expBuild:arts"]').click();let expSave=await expPage.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')));
 assert(expSave.expansion.municipal.opened);assert.deepEqual(expSave.expansion.municipal.rooms,['arts']);
 await expPage.locator('[data-act="expRank:arts"]').click();
 await expPage.locator('[data-act="expVisit:arts"]').click();
 await expPage.waitForFunction(()=>JSON.parse(localStorage.getItem('katia-school-v3')).expansion?.municipal?.activities?.arts===1,null,{timeout:60000});
 assert.match(await expPage.locator('#world-title').innerText(),/SALA DE ARTES/i);
 await expPage.reload({waitUntil:'domcontentloaded'});await expPage.waitForSelector('#loading',{state:'hidden',timeout:60000});
 assert.match(await expPage.locator('#world-title').innerText(),/SALA DE ARTES/i);
 assert.deepEqual(expErrors,[]);await expContext.close();
 console.log('PASS: mobile expansion purchase, construction, room upgrade, guided art activity and persisted room location.');
 // The same real mobile UI handles boarding, return and save restoration, with
 // no fare deducted and no second trip triggered just by spawning at the stop.
 const busContext=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const busPage=await busContext.newPage(),busErrors=[];busPage.on('pageerror',e=>busErrors.push(e.message));
 const busSeed={...DEFAULT(),cash:321,graphics:'auto',sound:false};const gate=makeWorld(busSeed,'campus').busStop.boarding;busSeed.location={campus:'municipal',area:'campus',...gate};await busPage.addInitScript(state=>{if(!localStorage.getItem('katia-school-v3'))localStorage.setItem('katia-school-v3',JSON.stringify(state))},busSeed);
 await busPage.goto(url,{waitUntil:'domcontentloaded'});await busPage.waitForSelector('#loading',{state:'hidden',timeout:60000});
 assert.match(await busPage.locator('#action-title').innerText(),/Embarcar para TaquaCity/);
 await busPage.locator('[data-panel="map"]').click();
 assert.equal(await busPage.locator('.plan-transit-pin[data-act="local:city-gate"]').count(),1);
 await busPage.locator('#close').click();await busPage.locator('#action').click();
 await busPage.waitForFunction(()=>document.querySelector('#game').dataset.busPhase==='approach',null,{timeout:30000});assert(await busPage.locator('#action').isDisabled());
 await busPage.waitForFunction(()=>document.querySelector('#game').dataset.busPhase==='boarding',null,{timeout:30000});
 if(process.env.KATIA_BUS_SCREENSHOT)await busPage.screenshot({path:process.env.KATIA_BUS_SCREENSHOT});
 await busPage.waitForFunction(()=>/TAQUACITY/i.test(document.querySelector('#world-title').textContent)&&!document.querySelector('#game').dataset.busPhase,null,{timeout:60000});
 let busSave=await busPage.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')));
 assert.equal(busSave.city.visits,1);assert.equal(busSave.cash,321);assert.equal(busSave.city.balance,150);
 await busPage.reload({waitUntil:'domcontentloaded'});await busPage.waitForSelector('#loading',{state:'hidden',timeout:60000});
 assert.match(await busPage.locator('#action-title').innerText(),/Embarcar para DobraCity/);
 await busPage.locator('[data-panel="map"]').click();assert.equal(await busPage.locator('.plan-transit-pin[data-act="local:city-return"]').count(),1);
 await busPage.locator('#close').click();await busPage.locator('#action').click();
 await busPage.waitForFunction(()=>document.querySelector('#game').dataset.busPhase==='approach',null,{timeout:30000});
 await busPage.waitForFunction(()=>/DOBRACITY/i.test(document.querySelector('#world-title').textContent)&&!document.querySelector('#game').dataset.busPhase,null,{timeout:60000});
 busSave=await busPage.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')));
 assert.equal(busSave.city.location,'school');assert.equal(busSave.city.visits,1);assert.equal(busSave.cash,321);assert.equal(busSave.city.balance,150);
 assert.deepEqual(busErrors,[]);await busContext.close();
 console.log('PASS: relocated bus stop map pins, arriving and boarding phases, locked movement, persistent city arrival and free animated return to school.');
 // End-to-end city activities on an isolated save, using the same mobile UI.
 const cityCtx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const town=await cityCtx.newPage(),townErrors=[];town.on('pageerror',e=>townErrors.push(e.message));
 const townSeed={...DEFAULT(),cash:321,sound:false,minutes:CITY_RULES.shiftEnd,graphics:'auto'};
 townSeed.city.workActions=CITY_RULES.workGoal;townSeed.city.workDay=townSeed.day;visitCity(townSeed);
 await town.addInitScript(state=>{if(!localStorage.getItem('katia-school-v3'))localStorage.setItem('katia-school-v3',JSON.stringify(state))},townSeed);
 const townSave=()=>town.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')));
 const action=async name=>{await town.locator('[data-act="'+name+'"]').click({timeout:60000})};
 const cityMenu=async id=>{await town.locator('[data-panel="cityGuide"]').click();await action(id)};
 const modalTitle=async title=>{await town.waitForFunction(t=>!document.querySelector('#modal').hidden&&document.querySelector('#panel-title').textContent===t,title,{timeout:90000})};
 const workoutPhase=async phase=>town.waitForFunction(v=>document.querySelector('#game').dataset.workoutPhase===v,phase,{timeout:30000});
 const workoutEnd=async()=>town.waitForFunction(()=>!document.querySelector('#game').dataset.workoutPhase,null,{timeout:30000});
 await town.goto(url,{waitUntil:'domcontentloaded'});await town.waitForSelector('#loading',{state:'hidden',timeout:60000});
 let ts=await townSave();assert.equal(ts.city.balance,215);assert.equal(ts.city.lastSalaryDay,ts.day);assert.equal(ts.cash,321);
 assert.match(await town.locator('#quest-title').innerText(),/passeio em TaquaCity/i);
 await town.locator('[data-panel="wallet"]').click();assert.match(await town.locator('#panel-body').innerText(),/Recebido hoje/);await town.locator('#close').click();
 await town.locator('[data-panel="map"]').click();assert.equal(await town.locator('.plan-crosswalk').count(),2);assert.equal(await town.locator('.plan-road').count(),1);await town.locator('#close').click();
 await cityMenu('gotoBoutique');await modalTitle('Boutique dos Vestidos');assert.equal(await town.locator('.dress-card').count(),6);assert(await town.locator('.dress-card canvas').evaluateAll(images=>images.every(c=>{const r=c.getBoundingClientRect(),p=c.closest('.dress-card').getBoundingClientRect();return getComputedStyle(c).position==='static'&&r.left>=p.left-.5&&r.right<=p.right+.5&&r.top>=p.top-.5&&r.bottom<=p.bottom+.5})));
 await action('purchaseDress:rose');ts=await townSave();assert.equal(ts.city.balance,143);assert.deepEqual(ts.city.owned,['rose']);assert.equal(ts.city.outfit,'rose');assert.equal(ts.cash,321);
 await action('tryDress:wrap-rose');await modalTitle('Provador');const fit=town.locator('[data-fitting-preview]');assert.equal(await fit.getAttribute('data-angle'),'0');assert(await fit.evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0)));await town.locator('[data-act="fitRight"]').focus();await action('fitRight');assert.equal(await fit.getAttribute('data-angle'),'1');
 assert.equal(await town.evaluate(()=>document.activeElement?.dataset.act),'fitRight');
 for(let angle=2;angle<=8;angle++){await action('fitRight');assert.equal(await fit.getAttribute('data-angle'),String(angle%8))}
 await action('fitLeft');assert.equal(await fit.getAttribute('data-angle'),'7');await action('fitWalk');assert.equal(await fit.getAttribute('data-pose'),'walk');assert.equal((await townSave()).city.balance,143);assert.equal((await townSave()).city.outfit,'rose');await action('purchaseDress:wrap-rose');ts=await townSave();assert.equal(ts.city.balance,47);assert.deepEqual(ts.city.owned,['rose','wrap-rose']);assert.equal(ts.city.outfit,'wrap-rose');await action('fitBack');await modalTitle('Boutique dos Vestidos');await action('equipDress:rose');
 await town.locator('#close').click();await town.locator('[data-panel="tasks"]').click();await action('missionClaim:style:first-outfit');ts=await townSave();assert.equal(ts.city.balance,67);assert.equal(ts.cash,321);await town.locator('#close').click();
 await cityMenu('gotoGym');await modalTitle('Academia Movimento');await action('tryDress:gym');await modalTitle('Provador');assert.equal(await fit.getAttribute('data-dress-preview'),'gym');await action('fitBack');await modalTitle('Academia Movimento');await action('startGym');await workoutPhase('exercise');assert.match(await town.locator('#action-title').innerText(),/Treino de caminhada/);
 await town.locator('#action').click();await workoutEnd();ts=await townSave();assert.equal(ts.city.balance,67);assert.equal(ts.city.training,0);
 await town.locator('[data-panel="map"]').click();await town.locator('.plan-pin[data-act="local:gym-strength"]').click();await modalTitle('Academia Movimento');assert.match(await town.locator('#panel-body').innerText(),/Treino funcional/);
 await action('startGym');await workoutPhase('exercise');await town.reload({waitUntil:'domcontentloaded'});await town.waitForSelector('#loading',{state:'hidden',timeout:60000});
 ts=await townSave();assert.equal(ts.city.balance,67);assert.equal(ts.city.training,0);assert.equal(ts.city.room,'city-gym');assert.match(await town.locator('#action-title').innerText(),/Treino funcional/);
 await town.locator('#action').click();await modalTitle('Academia Movimento');await action('startGym');await workoutPhase('exercise');await workoutEnd();
 ts=await townSave();assert.equal(ts.city.training,1);assert.equal(ts.city.balance,49);assert.equal(ts.cash,321);assert(ts.city.fitUntil>ts.day*1440+ts.minutes);
 await town.locator('#action').click();await modalTitle('Academia Movimento');assert(await town.locator('[data-act="startGym"]').isDisabled());await town.locator('#close').click();
 await cityMenu('gotoHome');await modalTitle('Guarda-roupa da Kátia');await action('equipDress:default');assert.equal((await townSave()).city.outfit,null);
 await action('equipDress:rose');ts=await townSave();assert.equal(ts.city.outfit,'rose');assert.deepEqual(ts.city.owned,['rose','wrap-rose']);assert.equal(ts.city.room,'city-home');assert.equal(ts.city.places.length,3);assert.equal(ts.city.balance,49);assert.equal(ts.cash,321);
 // Home exit uses the new unobstructed return point, not the old doorstep.
 await town.locator('#close').click();await town.locator('[data-panel="map"]').click();await action('gotoCityExit');
 await town.waitForFunction(()=>JSON.parse(localStorage.getItem('katia-school-v3')).city.room===null,null,{timeout:60000});
 ts=await townSave();assert.deepEqual(ts.city.position,CITY_ROOMS['city-home'].exit);
 assert.match(await town.locator('#action-title').innerText(),/Entrar em casa/);
 await town.reload({waitUntil:'domcontentloaded'});await town.waitForSelector('#loading',{state:'hidden',timeout:60000});
 assert.match(await town.locator('#action-title').innerText(),/Entrar em casa/);
 await town.locator('#action').click();await town.waitForFunction(()=>JSON.parse(localStorage.getItem('katia-school-v3')).city.room==='city-home');
 ts=await townSave();assert.equal(ts.city.balance,49);assert.equal(ts.city.outfit,'rose');assert.equal(ts.cash,321);
 console.log('PASS: unobstructed home return, reload near the marker and re-entry without changing funds or outfit.');
 assert.deepEqual(townErrors,[]);await cityCtx.close();
 console.log('PASS: real mobile TaquaCity crosswalks, salary on reload, direct boutique/academy/home routes, purchase and personal reward, cardio cancellation, functional reload safety and one completed workout, wardrobe.');

}finally{await browser?.close();server.close()}
