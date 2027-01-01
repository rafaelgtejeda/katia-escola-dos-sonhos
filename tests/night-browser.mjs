// Browser-level regression using the same real-Chromium fixture as browser.mjs.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {createRequire} from 'node:module';
import {DEFAULT} from '../web/model.mjs';
import {visitCity,enterCityRoom} from '../web/city.mjs';
import {BED} from '../web/night-routine.mjs';
import {COUPLE_ATLAS,COUPLE_MOTION} from '../web/bed-sprites.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve('pages-dist'),types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json','.json':'application/json'};
const server=createServer(async(req,res)=>{try{const path=new URL(req.url,'http://localhost').pathname,file=resolve(root,'.'+(path==='/'?'/index.html':path));if(!file.startsWith(root+sep))throw Error('invalid');res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.end(await readFile(file))}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
 for(const {viewport,reduced} of [{viewport:{width:390,height:844},reduced:false},{viewport:{width:844,height:390},reduced:false},{viewport:{width:390,height:844},reduced:true}]){
  const ctx=await browser.newContext({viewport,isMobile:true,hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'});const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const state={...DEFAULT(),day:3,minutes:1230,cash:321,graphics:'cpu',showFps:true};visitCity(state);enterCityRoom(state,'city-home');
  state.city.position={...BED.approach};state.city.owned=['rose'];state.city.outfit='rose';state.location={campus:'municipal',area:'city-home',...BED.approach};
  await page.addInitScript(s=>{if(!localStorage.getItem('katia-school-v3'))localStorage.setItem('katia-school-v3',JSON.stringify(s))},state);
  await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});await page.waitForSelector('#loading',{state:'hidden',timeout:60000});
  assert.match(await page.locator('#world-title').innerText(),/CASA DA KÁTIA/i);
  await page.waitForFunction(()=>document.querySelector('#action-title').textContent==='Dormir com Rafael'&&!document.querySelector('#action').disabled);
  if(!reduced&&viewport.width===390){
   // Decode the actual shipped WebPs, verify native-resolution frames and
   // compare each approved pose against its corresponding interpolation key.
   const assets=await page.evaluate(async({fallback,motion})=>{
    const load=async name=>{const i=new Image();i.src='assets/'+name;await i.decode();return i};
    const atlas=await load(fallback.file),pages=await Promise.all(motion.files.map(load));
    const c=document.createElement('canvas');c.width=c.height=312;const g=c.getContext('2d',{willReadFrequently:true});
    const cell=(im,i,cols)=>{g.clearRect(0,0,312,312);g.drawImage(im,(i%cols)*312,Math.floor(i/cols)*312,312,312,0,0,312,312);return g.getImageData(0,0,312,312).data};
    const gaps=[],differences=[];
    for(let i=0;i<66;i++){
     const data=cell(pages[Math.floor(i/25)],i%25,5);let opaque=0,border=0;
     for(let y=0;y<312;y++)for(let x=0;x<312;x++){const a=data[(y*312+x)*4+3];if(a>180)opaque++;if((x===0||y===0||x===311||y===311)&&a>32)border++}
     gaps.push({opaque,border});
     if(i%5===0){const base=cell(atlas,i/5,4);let difference=0;for(let p=0;p<data.length;p+=4){if(data[p+3]>180&&base[p+3]>180)for(let k=0;k<3;k++)difference+=Math.abs(data[p+k]-base[p+k])}differences.push(difference/(312*312*3))}
    }
    return {fallback:[atlas.naturalWidth,atlas.naturalHeight],pages:pages.map(i=>[i.naturalWidth,i.naturalHeight]),gaps,differences}
   },{fallback:COUPLE_ATLAS,motion:COUPLE_MOTION});
   assert.deepEqual(assets.fallback,[1248,1248]);assert(assets.pages.every(p=>p[0]===1560&&p[1]===1560));assert(assets.gaps.every(f=>f.opaque>45000&&f.border===0));assert(assets.differences.every(d=>d<3),'fallback and motion keyframes must depict identical approved art');
  }
  // Rotate all eight views before sleep; collect screenshots of the real scene.
  for(let angle=0;angle<8;angle++){
    await page.locator('#turn-right').click();
    await page.waitForTimeout(250);
    if(angle===0||angle===3||angle===7)await page.screenshot({path:'/tmp/katia-bed-'+viewport.width+'-'+angle+'.png'});
    assert(await page.locator('#action').isEnabled());
  }
  if(!reduced)await page.waitForFunction(()=>document.querySelector('#game').dataset.bedMotion==='ready',null,{timeout:25000});
  await page.locator('#action').click();await page.waitForSelector('#rest-scene',{state:'visible'});await page.waitForFunction(()=>document.querySelector('#rest-scene').dataset.phase==='1');
  const dimensions=await page.locator('.rest-card').boundingBox();assert(dimensions.width>90&&dimensions.x>=0&&dimensions.y>=0&&dimensions.x+dimensions.width<=viewport.width+1&&dimensions.y+dimensions.height<=viewport.height+1);
  const scene=await page.locator('#scene').boundingBox();assert(scene.width===viewport.width&&scene.height===viewport.height);
  assert.equal(await page.locator('#game.resting').count(),1);assert(await page.locator('.hud-top').isHidden());
  assert(Number(await page.locator('#rest-scene').getAttribute('data-frame'))>=3);
  assert.equal(await page.locator('#rest-scene').getAttribute('data-motion-mode'),reduced?'original':'interpolated');
  if(!reduced)assert(Number(await page.locator('#rest-scene').getAttribute('data-motion-frame'))>=15);
  console.log('Bedroom performance sample:',viewport.width,viewport.height,reduced?'reduced':'motion',await page.locator('#fps-monitor').innerText());
  await page.screenshot({path:'/tmp/katia-beta16-'+viewport.width+'-'+(reduced?'reduced':'motion')+'.png'});
  assert(await page.locator('#fps-monitor').isVisible());
  if(viewport.width<viewport.height&&!reduced){await page.waitForFunction(()=>document.querySelector('#rest-scene').dataset.phase==='3',null,{timeout:20000});await page.screenshot({path:'/tmp/katia-night-portrait.png'});await page.waitForSelector('#rest-scene',{state:'hidden',timeout:30000})}
  else {await page.screenshot({path:'/tmp/katia-night-landscape.png'});await page.locator('#rest-skip').click();await page.waitForSelector('#rest-scene',{state:'hidden'})}
  const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')));assert.equal(save.day,4);assert.equal(save.minutes,360);assert.equal(save.night.lastRestDay,4);assert.equal(save.night.nights,1);assert.equal(save.city.outfit,'rose');assert.equal(save.city.room,'city-home');assert.equal(save.cash,321);
  assert.match(await page.locator('#love-boost').innerText(),/Descansada/);assert(await page.locator('.hud-top').isVisible());
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForSelector('#loading',{state:'hidden',timeout:60000});assert(await page.locator('#rest-scene').isHidden());assert(await page.locator('#action').isDisabled());
  assert.deepEqual(errors,[]);await ctx.close();
 }
 console.log('PASS: real mobile portrait/landscape, native-resolution matching atlases, full/skip/reduced animation, UI bounds, one dawn, saved outfit, restored night state and no runtime errors.')
}finally{await browser?.close();server.close()}
