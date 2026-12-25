// Real Chromium mobile viewport against the static deployment, including service worker.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import {DEFAULT} from '../web/model.mjs';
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
 const control=page.locator('#light-mode');
 assert.equal(await control.getAttribute('data-quality'),'auto');assert.equal(await control.getAttribute('aria-pressed'),'false');
 const startUrl=page.url(),documentId=await page.evaluate(()=>performance.timeOrigin);
 for(const mode of ['eco','high','auto']){await control.click();assert.equal(await control.getAttribute('data-quality'),mode);assert.equal(await control.getAttribute('aria-pressed'),String(mode==='eco'));}
 assert.equal(page.url(),startUrl);assert.equal(await page.evaluate(()=>performance.timeOrigin),documentId);
 assert.equal(await page.locator('#cash').innerText(),'321');
 await page.locator('[data-panel="school"]').click();
 await page.locator('[data-act="stock"]').click();
 assert.match(await page.locator('#panel-title').innerText(),/Estoque escolar/);
 await page.locator('[data-act="deposit:food"]').click();
 let snapshot=await page.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')));
 assert.equal(snapshot.food,1);assert.equal(snapshot.schoolStock.municipal.items.food,13);
 await page.locator('[data-act="withdraw:food"]').click();
 snapshot=await page.evaluate(()=>JSON.parse(localStorage.getItem('katia-school-v3')));
 assert.equal(snapshot.food,2);assert.equal(snapshot.schoolStock.municipal.items.food,12);
 await page.locator('[data-act="school"]').click();
 await page.locator('[data-act="projects"]').click();
 assert.match(await page.locator('#panel-body').innerText(),/Merenda para todos/);
 assert.equal(await page.locator('[data-act^="project:"]').count(),4);
 await page.locator('#close').click();
 await page.locator('#settings').click();
 await page.locator('[data-act="resumeAudio"]').click();
 await page.waitForFunction(()=>document.querySelector('#audio-status')?.textContent.includes('Áudio do jogo ativo'),null,{timeout:30000});
 await page.locator('#close').click();
 // The quality control remains accessible and touchable on a narrow mobile viewport.
 const box=await control.boundingBox();assert(box.width>=40&&box.height>=40);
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
}finally{await browser?.close();server.close()}
