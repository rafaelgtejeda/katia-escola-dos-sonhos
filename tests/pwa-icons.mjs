import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import worker from '../dist/server/index.js';
const m=JSON.parse(readFileSync('web/manifest.webmanifest','utf8'));
assert.equal(m.id,'./');assert.equal(m.scope,'./');assert.equal(m.start_url,'./');
for(const purpose of ['any','maskable'])for(const n of [192,512])assert(m.icons.some(i=>i.purpose===purpose&&i.sizes===n+'x'+n));
const dir='web/assets/pwa-v8.2.2',html=readFileSync('web/index.html','utf8'),sw=readFileSync('web/sw.js','utf8');
for(const name of readdirSync(dir)){
 const bytes=readFileSync(dir+'/'+name),url='/assets/pwa-v8.2.2/'+name;
 if(name.endsWith('.png')){
  assert.equal(bytes.subarray(1,4).toString(),'PNG');
  const size=Number(name.match(/-(\d+)\.png$/)[1]);assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);
 }else {assert.equal(bytes.readUInt16LE(2),1);assert.equal(bytes.readUInt16LE(4),3)}
 assert(sw.includes(url));assert(m.icons.some(i=>i.src==='.'+url)||html.includes('.'+url));
 const response=await worker.fetch(new Request('https://school.example'+url),{});assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/^image\//);assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes);
}
console.log('PASS: PWA install and maskable sizes, Apple and favicon assets, offline caching, worker delivery, unchanged install identity.');
