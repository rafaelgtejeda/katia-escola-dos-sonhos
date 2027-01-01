// Browser-level regression using the same real-Chromium fixture as browser.mjs.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {createRequire} from 'node:module';
import {DEFAULT} from '../web/model.mjs';
import {visitCity,enterCityRoom} from '../web/city.mjs';
import {BED} from '../web/night-routine.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve('pages-dist'),types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json','.json':'application/json'};
const server=createServer(async(req,res)=>{try{const path=new URL(req.url,'http://localhost').pathname,file=resolve(root,'.'+(path==='/'?'/index.html':path));if(!file.startsWith(root+sep))throw Error('invalid');res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.end(await readFile(file))}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
 for(const viewport of [{width:390,height:844},{width:844,height:390}]){
  const ctx=await browser.newContext({viewport,isMobile:true,hasTouch:true});const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const state={...DEFAULT(),day:3,minutes:1230,cash:321,graphics:'cpu',showFps:true};visitCity(state);enterCityRoom(state,'city-home');
  state.city.position={...BED.approach};state.city.owned=['rose'];state.city.outfit='rose';state.location={campus:'municipal',area:'city-home',...BED.approach};
  await page.addInitScript(s=>{if(!localStorage.getItem('katia-school-v3'))localStorage.setItem('katia-school-v3',JSON.stringify(s))},state);
  await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});await page.waitForSelector('#loading',{state:'hidden',timeout:60000});
  assert.match(await page.locator('#world-title').innerText(),/CASA DA KÁTIA/i);
  await page.waitForFunction(()=>document.querySelector('#action-title').textContent==='Dormir com Rafael'&&!document.querySelector('#action').disabled);
  // Rotate all eight views before sleep; collect screenshots of the real scene.
  for(let angle=0;angle<8;angle++){
    await page.locator('#turn-right').click();
    await page.waitForTimeout(250);
    if(angle===0||angle===3||angle===7)await page.screenshot({path:'/tmp/katia-bed-'+viewport.width+'-'+angle+'.png'});
    assert(await page.locator('#action').isEnabled());
  }
  await page.waitForFunction(()=>document.querySelector('#game').dataset.bedMotion==='ready',null,{timeout:20000});
  await page.locator('#action').click();await page.waitForSelector('#rest-scene',{state:'visible'});await page.waitForFunction(()=>document.querySelector('#rest-scene').dataset.phase==='1');
  const dimensions=await page.locator('.rest-card').boundingBox();assert(dimensions.width>90&&dimensions.x>=0&&dimensions.y>=0&&dimensions.x+dimensions.width<=viewport.width+1&&dimensions.y+dimensions.height<=viewport.height+1);
  const scene=await page.locator('#scene').boundingBox();assert(scene.width===viewport.width&&scene.height===viewport.height);
  assert.equal(await page.locator('#game.resting').count(),1);assert(await page.locator('.hud-top').isHidden());
  assert(Number(await page.locator('#rest-scene').getAttribute('data-frame'))>=3);
  assert.equal(await page.locator('#rest-scene').getAttribute('data-motion-mode'),'interpolated');
  assert(Number(await page.locator('#rest-scene').getAttribute('data-motion-frame'))>=15);
  assert(await page.locator('#fps-monitor').isVisible());
  if(viewport.width<viewport.height){await page.waitForFunction(()=>document.querySelector('#rest-scene').dataset.phase==='3',null,{timeout:20000});await page.screenshot({path:'/tmp/katia-night-portrait.png'});await page.waitForSelector('#rest-scene',{state:'hidden',timeout:30000})}
  else {await page.screenshot({path:'/tmp/katia-night-landscape.png'});await page.locator('#rest-skip').click();await page.waitForSelector('#rest-scene',{state:'hidden'})}
  const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')));assert.equal(save.day,4);assert.equal(save.minutes,360);assert.equal(save.night.lastRestDay,4);assert.equal(save.night.nights,1);assert.equal(save.city.outfit,'rose');assert.equal(save.city.room,'city-home');assert.equal(save.cash,321);
  assert.match(await page.locator('#love-boost').innerText(),/Descansada/);assert(await page.locator('.hud-top').isVisible());
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForSelector('#loading',{state:'hidden',timeout:60000});assert(await page.locator('#rest-scene').isHidden());assert(await page.locator('#action').isDisabled());
  assert.deepEqual(errors,[]);await ctx.close();
 }
 console.log('PASS: real mobile portrait/landscape, full/skip animation, UI bounds, one dawn, saved outfit, restored night state and no runtime errors.')
}finally{await browser?.close();server.close()}
