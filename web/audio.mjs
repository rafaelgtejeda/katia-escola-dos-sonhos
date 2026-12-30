export const AUDIO_CUES=['collect','reward','build','bell','step','click'];
const clamp=(v,d)=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):d;
const TRACKS={music:'assets/audio/tema-escola.mp3',ambient:'assets/patio-ambience.mp3'};
export function audioSettings(s){
 if(typeof s.music!=='boolean')s.music=s.sound!==false;
 if(typeof s.ambience!=='boolean')s.ambience=s.sound!==false;
 if(typeof s.sound!=='boolean')s.sound=true;
 s.musicVolume=clamp(s.musicVolume,.38);s.ambienceVolume=clamp(s.ambienceVolume,.24);s.effectsVolume=clamp(s.effectsVolume,.60);return s
}
// Web Audio is the primary game mixer. Unlike a looping HTMLMediaElement,
// its sound is part of the game rather than a song playing in a system player.
export class GameAudio{
 constructor(state,context,{Media=globalThis.Audio,Context=globalThis.AudioContext||globalThis.webkitAudioContext,fetcher=globalThis.fetch?.bind(globalThis),session=globalThis.navigator?.mediaSession,Metadata=globalThis.MediaMetadata,baseURL=globalThis.document?.baseURI}={}){
  this.state=state;this.context=context;this.Media=Media;this.Context=Context;this.fetcher=fetcher;this.session=session;this.Metadata=Metadata;this.baseURL=baseURL;
  this.unlocked=false;this.ctx=null;this.buffers=new Map();this.loading=new Set();this.lastCue=new Map();this.activeEffects=new Set();this.resumePending=false;this.resumeEpoch=0;this.resumeStarted=0;this.lastResumeAttempt=0;this.fallbackRegistered=false;this.systemPaused=false;this.pageInactive=false;
  this.channels=Object.fromEntries(Object.entries(TRACKS).map(([id,url])=>[id,{id,url,buffer:null,source:null,gain:null,offset:0,startedAt:0,loading:false,failed:false,media:null,pending:false,wanted:false,volume:0}]));
  this.status='Aguardando toque';
 }
 // A mobile OS may interrupt or close the audio context after focus changes.
 createContext(){
  if(!this.Context)return;
  if(this.ctx&&this.ctx.state!=='closed')return;
  if(this.ctx){for(const ch of Object.values(this.channels))this.stopLoop(ch);this.activeEffects.clear()}
  this.resumeEpoch++;this.resumePending=false;this.lastResumeAttempt=0;
  try{
   const ctx=this.ctx=new this.Context();
   ctx.onstatechange=()=>{if(this.ctx!==ctx)return;if(ctx.state==='running'&&this.active)this.sync();else this.statusText()};
  }catch{this.ctx=null}
 }
 unlock(){
  if(this.context().hidden||this.pageInactive)return;
  this.unlocked=true;this.createContext();
  // A real gesture can recover a browser resume which is stuck after an interruption.
  this.resume(true);
  for(const ch of Object.values(this.channels))if(ch.failed&&!ch.loading&&(!ch.media||ch.media.paused)&&Date.now()-(ch.failedAt||0)>1500){ch.failed=false;ch.pending=false}
  this.sync();
  if(this.ctx)for(const cue of AUDIO_CUES)this.load(cue)
 }
 setPageActive(active){this.pageInactive=!active;if(active){this.resumePending=false;this.resumeEpoch++;this.lastResumeAttempt=0}this.sync()}
 get active(){return this.unlocked&&!this.context().hidden&&!this.pageInactive}
 resume(gesture=false){
  if(!this.ctx||!this.active||this.systemPaused||!['suspended','interrupted'].includes(this.ctx.state))return;
  const now=Date.now();
  if(this.resumePending&&(!gesture||now-this.resumeStarted<250))return;
  if(!gesture&&now-this.lastResumeAttempt<1000)return;
  const epoch=++this.resumeEpoch,ctx=this.ctx;this.resumePending=true;this.resumeStarted=now;this.lastResumeAttempt=now;
  const finish=()=>{if(epoch!==this.resumeEpoch||ctx!==this.ctx)return;this.resumePending=false;if(ctx.state==='running')this.sync();else this.statusText()};
  try{Promise.resolve(ctx.resume()).then(finish,finish)}catch{finish()}
 }
 async load(cue){
  if(this.buffers.has(cue)||this.loading.has(cue)||!this.ctx)return;
  this.loading.add(cue);try{const res=await this.fetcher('assets/audio/'+cue+'.mp3');if(!res.ok)throw Error('audio');this.buffers.set(cue,await this.ctx.decodeAudioData(await res.arrayBuffer()))}catch{}finally{this.loading.delete(cue)}
 }
 async loadLoop(ch){
  if(ch.loading||ch.buffer||ch.failed||!this.ctx)return;
  ch.loading=true;
  try{const res=await this.fetcher(ch.url);if(!res.ok)throw Error('audio');const buffer=await this.ctx.decodeAudioData(await res.arrayBuffer());if(!buffer?.duration)throw Error('invalid audio');ch.buffer=buffer}
  catch{ch.failed=true;ch.failedAt=Date.now()}
  finally{ch.loading=false;this.sync()}
 }
 stopLoop(ch){
  const source=ch.source;if(!source)return;
  ch.source=null;
  if(ch.buffer?.duration)ch.offset=(ch.offset+Math.max(0,this.ctx.currentTime-ch.startedAt))%ch.buffer.duration;
  try{source.stop();source.disconnect();ch.gain?.disconnect()}catch{}
  ch.gain=null;
 }
 mixLoop(ch,on,volume){
  ch.wanted=on;ch.volume=volume;
  if(!on){this.stopLoop(ch);this.pauseMedia(ch);return}
  if(!this.ctx||ch.failed){this.playMedia(ch,volume);return}
  if(!ch.buffer){this.loadLoop(ch);return}
  if(this.ctx.state!=='running')return;
  this.pauseMedia(ch);
  if(ch.source){ch.gain.gain.value=volume;return}
  try{
   const source=this.ctx.createBufferSource(),gain=this.ctx.createGain();source.buffer=ch.buffer;source.loop=true;gain.gain.value=volume;source.connect(gain);gain.connect(this.ctx.destination);
   source.start(0,ch.offset);ch.source=source;ch.gain=gain;ch.startedAt=this.ctx.currentTime;source.onended=()=>{if(ch.source!==source)return;ch.source=null;ch.gain=null;try{source.disconnect();gain.disconnect()}catch{}if(this.active&&ch.wanted)this.sync()};
  }catch{ch.failed=true;ch.failedAt=Date.now();this.playMedia(ch,volume)}
 }
 // Only older browsers/failed decoding use HTML audio. Give their native media
 // player proper metadata, a current PWA cover and working pause/play actions.
 installFallbackSession(){
  if(!this.session||this.fallbackRegistered)return;
  this.fallbackRegistered=true;
  try{
   if(this.Metadata){const artwork=[192,512].map(n=>({src:this.baseURL?new URL('assets/pwa-v8.2.2/icon-'+n+'.png',this.baseURL).href:'assets/pwa-v8.2.2/icon-'+n+'.png',sizes:n+'x'+n,type:'image/png'}));this.session.metadata=new this.Metadata({title:'Kátia: Escola dos Sonhos',artist:'Trilha sonora original',album:'Escola dos Sonhos',artwork})}
  }catch{}
  for(const [action,handler] of Object.entries({play:()=>{if(this.active){this.systemPaused=false;this.sync()}},pause:()=>{this.systemPaused=true;this.sync()},stop:()=>{this.systemPaused=true;this.sync()}})){try{this.session.setActionHandler(action,handler)}catch{}}
  for(const action of ['seekbackward','seekforward','seekto','previoustrack','nexttrack']){try{this.session.setActionHandler(action,null)}catch{}}
 }
 pauseMedia(ch){if(ch.media&&!ch.media.paused)try{ch.media.pause()}catch{}}
 playMedia(ch,volume){
  if(!this.Media){this.status='Áudio indisponível';return}
  if(!ch.media){try{ch.media=new this.Media(ch.url);ch.media.loop=true;ch.media.preload='none';this.installFallbackSession()}catch{return}}
  ch.media.volume=volume;
  if(!ch.media.paused||ch.pending)return;
  ch.pending=true;
  try{Promise.resolve(ch.media.play()).then(()=>{if(!this.active||!ch.wanted||this.systemPaused)this.pauseMedia(ch);this.updateSession();this.statusText()}).catch(()=>{this.status='Toque no jogo para ativar'}).finally(()=>{ch.pending=false})}catch{ch.pending=false}
 }
 updateSession(){
  if(!this.fallbackRegistered)return;const playing=Object.values(this.channels).some(ch=>ch.media&&!ch.media.paused);
  try{this.session.playbackState=playing&&this.active&&!this.systemPaused?'playing':this.active?'paused':'none'}catch{}
  // Remove the cover and action handlers when the game is no longer audible
  // or visible rather than leaving stale playback information on Android.
  if(!this.active||!Object.values(this.channels).some(ch=>ch.media&&(!this.ctx||ch.failed)&&(ch.wanted||(this.systemPaused&&audioSettings(this.state())[ch.id==='music'?'music':'ambience'])))){
   try{this.session.metadata=null;this.session.playbackState='none'}catch{}
   for(const a of ['play','pause','stop']){try{this.session.setActionHandler(a,null)}catch{}}
   this.fallbackRegistered=false;
  }
 }
 statusText(){
  if(!this.unlocked){this.status='Aguardando toque';return}
  if(!this.active){this.status='Áudio pausado fora do jogo';return}
  const channels=Object.values(this.channels);
  if(channels.some(ch=>ch.media&&!ch.media.paused)){this.status='Áudio de compatibilidade ativo';return}
  if(this.ctx?.state==='running'&&channels.some(ch=>ch.source)){this.status='Áudio do jogo ativo';return}
  if(channels.some(ch=>ch.loading)){this.status='Carregando áudio';return}
  this.status=this.systemPaused?'Áudio pausado pelo sistema':this.ctx?.state==='interrupted'?'Áudio interrompido: toque para reativar':this.ctx?.state==='running'?'Efeitos disponíveis':'Toque no jogo para ativar'
 }
 sync(){
  const s=audioSettings(this.state()),c=this.context(),active=this.active&&!this.systemPaused;
  if(active)this.resume();
  this.mixLoop(this.channels.music,active&&s.music&&s.musicVolume>0,s.musicVolume);
  this.mixLoop(this.channels.ambient,active&&s.ambience&&s.ambienceVolume>0&&c.outdoor&&!c.night,s.ambienceVolume);
  if(!this.active){this.resumePending=false;this.resumeEpoch++;this.lastResumeAttempt=0;for(const node of this.activeEffects){try{node.stop();node.disconnect()}catch{}}this.activeEffects.clear();if(this.ctx?.state==='running'&&this.ctx.suspend)try{Promise.resolve(this.ctx.suspend()).then(()=>{if(this.active)this.sync()}).catch(()=>{})}catch{}}
  if(this.active&&!this.systemPaused&&Object.values(this.channels).some(ch=>ch.media&&ch.wanted&&(!this.ctx||ch.failed)))this.installFallbackSession();
  this.updateSession();this.statusText();
 }
 resumeFromGame(){this.systemPaused=false;this.resumePending=false;this.resumeEpoch++;this.lastResumeAttempt=0;for(const ch of Object.values(this.channels)){if(ch.failed&&(!ch.media||ch.media.paused)){ch.failed=false;ch.failedAt=0;ch.pending=false}}this.unlock()}
 // Original two-tone bus horn, made in the existing game mixer. No background
 // track or extra media element; mute, volume and Android lifecycle are respected.
 busHorn(now,volume){
  try{const ctx=this.ctx,g=ctx.createGain();g.connect(ctx.destination);const peak=Math.max(.002,.13*volume);
   g.gain.setValueAtTime(.001,now);g.gain.exponentialRampToValueAtTime(peak,now+.035);g.gain.exponentialRampToValueAtTime(.001,now+.21);g.gain.setValueAtTime(.001,now+.27);g.gain.exponentialRampToValueAtTime(peak*.85,now+.30);g.gain.exponentialRampToValueAtTime(.001,now+.53);
   let remaining=2;for(const [type,freq] of [['triangle',285],['square',381]]){const osc=ctx.createOscillator();osc.type=type;osc.frequency.setValueAtTime(freq,now);osc.frequency.exponentialRampToValueAtTime(freq*.97,now+.48);osc.connect(g);this.activeEffects.add(osc);osc.onended=()=>{this.activeEffects.delete(osc);try{osc.disconnect();if(--remaining===0)g.disconnect()}catch{}};osc.start(now);osc.stop(now+.55)}return true
  }catch{return false}
 }
 effect(cue='collect'){
  const s=audioSettings(this.state());if(!this.active||!s.sound||!this.ctx||this.ctx.state!=='running'||s.effectsVolume<=0)return false;
  const now=this.ctx.currentTime,prev=this.lastCue.get(cue)??-10,min=cue==='step'?.33:cue==='click'?.09:.13;if(now-prev<min)return false;this.lastCue.set(cue,now);
  if(cue==='busHorn')return this.busHorn(now,s.effectsVolume);
  try{
   const b=this.buffers.get(cue),g=this.ctx.createGain();g.connect(this.ctx.destination);
   if(b){const src=this.ctx.createBufferSource();src.buffer=b;g.gain.value=s.effectsVolume*(cue==='step'?.24:cue==='click'?.40:.78);src.connect(g);this.activeEffects.add(src);src.onended=()=>{this.activeEffects.delete(src);src.disconnect();g.disconnect()};src.start();return true}
   this.load(cue);const osc=this.ctx.createOscillator();osc.type=cue==='reward'||cue==='bell'?'triangle':'sine';osc.frequency.setValueAtTime(cue==='reward'?620:cue==='bell'?780:cue==='step'?130:410,now);osc.frequency.exponentialRampToValueAtTime(cue==='step'?85:620,now+.09);g.gain.setValueAtTime(.001,now);g.gain.exponentialRampToValueAtTime(Math.max(.002,.10*s.effectsVolume),now+.015);g.gain.exponentialRampToValueAtTime(.001,now+.14);osc.connect(g);this.activeEffects.add(osc);osc.onended=()=>{this.activeEffects.delete(osc);osc.disconnect();g.disconnect()};osc.start();osc.stop(now+.15);return true
  }catch{return false}
 }
}
