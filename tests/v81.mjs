import assert from 'node:assert/strict';
import {spatialCollision,chunkMesh,chunkVisible,makeQuality,adaptQuality} from '../web/performance.mjs';
import {DEFAULT} from '../web/model.mjs';
import {makeWorld} from '../web/world.mjs';
import {Mesh,route} from '../web/engine.mjs';
import {GameAudio,audioSettings,AUDIO_CUES} from '../web/audio.mjs';
import worker from '../dist/server/index.js';
let world=makeWorld(DEFAULT()),fast=spatialCollision(world.blocks,world.bounds);
let slow=(x,z,r)=>x<.35+r||z<.35+r||x>world.bounds.w-.35-r||z>world.bounds.d-.35-r||world.blocks.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r);
for(let x=.4;x<world.bounds.w;x+=.67)for(let z=.4;z<world.bounds.d;z+=.67)for(let r of [.17,.28,.5])assert.equal(fast(x,z,r),slow(x,z,r));
let chunks=chunkMesh(world.mesh.data);assert.equal(chunks.reduce((n,c)=>n+c.data.length,0),world.mesh.data.length);assert(chunks.length>3);
let r={target:[9,0,9],right:[1,0,0],up:[0,0,1],halfW:3,half:3};assert(chunks.some(c=>chunkVisible(c,r)));assert(chunks.some(c=>!chunkVisible(c,r)));
let quality=makeQuality(true,false,'auto');assert.equal(quality.fps,30);let scale=quality.scale;for(let i=0;i<4;i++)adaptQuality(quality,45,14);assert(quality.scale<scale);let high=makeQuality(true,false,'high');adaptQuality(high,99,1);assert.equal(high.scale,1);
let s={sound:false};audioSettings(s);assert(!s.music&&!s.ambience);s.sound=true;s.music=true;s.ambience=true;
class Media{constructor(src){this.src=src;this.paused=true}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}}
let started=0,decoded=0;
class Ctx{constructor(){this.currentTime=1;this.state='running';this.destination={}}decodeAudioData(){decoded++;return Promise.resolve({duration:10})}createGain(){return {gain:{value:0},connect(){},disconnect(){}}}createBufferSource(){return {connect(){},disconnect(){},start(){started++},stop(){}}}}
let context={hidden:false,outdoor:true,night:false},audio=new GameAudio(()=>s,()=>context,{Media,Context:Ctx,fetcher:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)})});assert(!audio.channels.music.source);audio.unlock();await Promise.all(AUDIO_CUES.map(c=>audio.load(c)));await new Promise(r=>setTimeout(r,0));assert.equal(decoded,8);assert(audio.channels.music.source&&audio.channels.ambient.source);assert(audio.effect('bell'));assert.equal(started,3);assert(!audio.effect('bell'));s.music=false;audio.sync();assert(!audio.channels.music.source&&audio.channels.ambient.source);context.hidden=true;audio.sync();assert(!audio.channels.ambient.source);assert(!audio.effect('click'));
for(let path of ['/audio.mjs','/performance.mjs','/assets/audio/tema-escola.mp3',...AUDIO_CUES.map(c=>'/assets/audio/'+c+'.mp3')]){let res=await worker.fetch(new Request('https://school.example'+path),{});assert.equal(res.status,200,path);assert((await res.arrayBuffer()).byteLength>100)}
console.log('PASS: spatial collision parity, chunk conservation/culling, quality adaptation, independent audio, browser unlock and pause rules, all audio assets.');
