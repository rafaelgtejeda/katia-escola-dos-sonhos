import assert from 'node:assert/strict';
import {GameAudio,AUDIO_CUES} from '../web/audio.mjs';
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
let mediaCreated=0;
class Media{constructor(url){mediaCreated++;this.url=url;this.paused=true}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}}
class Ctx{
 constructor(){this.currentTime=0;this.state='suspended';this.sources=[]}
 resume(){this.state='running';return Promise.resolve()}
 suspend(){this.state='suspended';return Promise.resolve()}
 decodeAudioData(){return Promise.resolve({duration:40})}
 createGain(){return {gain:{value:0},connect(){},disconnect(){}}}
 createBufferSource(){const source={loop:false,connect(){},disconnect(){},start(t,offset){this.offset=offset;this.started=true},stop(){this.stopped=true;this.onended?.()}};this.sources.push(source);return source}
}
const fetcher=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});
let s={music:true,ambience:true,sound:true,musicVolume:.4,ambienceVolume:.3},c={hidden:false,outdoor:true,night:false};
const session={metadata:null,actions:{},setActionHandler(a,f){this.actions[a]=f}},Metadata=class{constructor(o){Object.assign(this,o)}};
const audio=new GameAudio(()=>s,()=>c,{Media,Context:Ctx,fetcher,session,Metadata,baseURL:'https://example.com/game/v8.2.3.html'});
assert.equal(mediaCreated,0);audio.unlock();await tick();
assert(audio.channels.music.source?.loop);assert(audio.channels.ambient.source?.loop);assert.equal(mediaCreated,0);assert.equal(session.metadata,null);
assert.equal(audio.buffers.size,AUDIO_CUES.length);
s.musicVolume=.73;audio.sync();assert.equal(audio.channels.music.gain.gain.value,.73);
audio.ctx.currentTime=3;const prior=audio.channels.music.source;
c.hidden=true;audio.sync();await tick();assert(prior.stopped);assert.equal(audio.channels.music.source,null);assert.equal(audio.channels.ambient.source,null);assert.equal(audio.ctx.state,'suspended');assert(!audio.effect('bell'));
c.hidden=false;audio.sync();await tick();assert.equal(audio.channels.music.source.offset,3);assert.equal(mediaCreated,0);
c.outdoor=false;audio.sync();assert(!audio.channels.ambient.source);assert(audio.channels.music.source);
audio.setPageActive(false);await tick();assert(!audio.channels.music.source);audio.setPageActive(true);await tick();assert(audio.channels.music.source);
s.music=false;audio.sync();assert(!audio.channels.music.source);
s.music=true;c.outdoor=true;
const fallback=new GameAudio(()=>s,()=>c,{Media,Context:null,fetcher,session,Metadata,baseURL:'https://example.com/game/v8.2.3.html'});
fallback.unlock();await tick();
assert.equal(mediaCreated,2);assert.equal(session.metadata.title,'Kátia: Escola dos Sonhos');assert.equal(session.metadata.artwork[1].src,'https://example.com/game/assets/pwa-v8.2.2/icon-512.png');assert.equal(session.playbackState,'playing');
session.actions.pause();assert.equal(session.playbackState,'paused');assert(fallback.channels.music.media.paused);session.actions.play();await tick();assert.equal(session.playbackState,'playing');
c.hidden=true;fallback.sync();assert.equal(session.metadata,null);assert.equal(session.playbackState,'none');assert.equal(session.actions.play,null);assert(fallback.channels.music.media.paused&&fallback.channels.ambient.media.paused);
// If context is hidden while decoding, delayed completion must not start sound.
let release;const delayed=new Promise(resolve=>{release=resolve});
c.hidden=false;const racing=new GameAudio(()=>s,()=>c,{Media,Context:Ctx,fetcher:async()=>{await delayed;return fetcher()},session,Metadata});racing.unlock();c.hidden=true;racing.sync();release();await tick();assert(!racing.channels.music.source&&!racing.channels.ambient.source);
console.log('PASS: Web Audio game-only loops, no HTML media/session by default, pause/resume position, volume, ambient area, page lifecycle, fallback metadata and controls, delayed decoding.');

// Interruption, hung resume and closed context: a real user gesture must always recover.
c.hidden=false;c.outdoor=true;
let attempts=0,releaseResume;
class Interruptible extends Ctx{
 resume(){attempts++;if(attempts===2)return new Promise(resolve=>{releaseResume=resolve});return super.resume()}
}
const interrupted=new GameAudio(()=>s,()=>c,{Media,Context:Interruptible,fetcher,session,Metadata});
interrupted.unlock();await tick();assert.equal(interrupted.ctx.state,'running');
interrupted.ctx.state='interrupted';interrupted.lastResumeAttempt=0;interrupted.sync();assert(interrupted.resumePending);
assert.match(interrupted.status,/interrompido/i);
interrupted.resumeStarted=Date.now()-500;interrupted.unlock();await tick();
assert.equal(interrupted.ctx.state,'running');assert(!interrupted.resumePending);assert(interrupted.channels.music.source);
releaseResume();await tick();assert(!interrupted.resumePending);
const oldContext=interrupted.ctx;oldContext.state='closed';interrupted.resumeFromGame();await tick();
assert.notEqual(interrupted.ctx,oldContext);assert.equal(interrupted.ctx.state,'running');assert(interrupted.channels.music.source);
assert.equal(mediaCreated,2,'recovering Web Audio must not create an Android media player');
console.log('PASS: interrupted Android audio context, stalled resume, closed context recovery, user reactivation and no new media element.');
