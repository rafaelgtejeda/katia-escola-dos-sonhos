export const AUDIO_CUES=['collect','reward','build','bell','step','click'];
const clamp=(v,d)=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):d;
export function audioSettings(s){
 if(typeof s.music!=='boolean')s.music=s.sound!==false;
 if(typeof s.ambience!=='boolean')s.ambience=s.sound!==false;
 if(typeof s.sound!=='boolean')s.sound=true;
 s.musicVolume=clamp(s.musicVolume,.38);s.ambienceVolume=clamp(s.ambienceVolume,.24);s.effectsVolume=clamp(s.effectsVolume,.60);return s
}
// Audio is opt-in to browser playback through a real touch/key press, not autoplay.
export class GameAudio{
 constructor(state,context,{Media=globalThis.Audio,Context=globalThis.AudioContext||globalThis.webkitAudioContext,fetcher=globalThis.fetch?.bind(globalThis)}={}){
  this.state=state;this.context=context;this.Context=Context;this.fetcher=fetcher;this.unlocked=false;this.ctx=null;this.buffers=new Map();this.loading=new Set();this.lastCue=new Map();this.playPending=new Set();this.music=new Media('assets/audio/tema-escola.mp3');this.ambient=new Media('assets/patio-ambience.mp3');for(let a of [this.music,this.ambient]){a.loop=true;a.preload='none'}this.status='Aguardando toque';this.sync()
 }
 unlock(){this.unlocked=true;if(!this.ctx&&this.Context){try{this.ctx=new this.Context()}catch{}}if(this.ctx?.state==='suspended')Promise.resolve(this.ctx.resume()).catch(()=>{});this.sync();if(this.ctx)for(let cue of AUDIO_CUES)this.load(cue)}
 async load(cue){if(this.buffers.has(cue)||this.loading.has(cue)||!this.ctx)return;this.loading.add(cue);try{let res=await this.fetcher('assets/audio/'+cue+'.mp3');if(!res.ok)throw Error('audio');let b=await this.ctx.decodeAudioData(await res.arrayBuffer());this.buffers.set(cue,b)}catch{}finally{this.loading.delete(cue)}}
 track(media,on,volume){media.volume=volume;if(!on){if(!media.paused)media.pause();return}if(media.paused&&!this.playPending.has(media)){this.playPending.add(media);try{Promise.resolve(media.play()).then(()=>{this.status='Áudio ativo';if(this.context().hidden||!this.unlocked)this.sync()}).catch(()=>{this.status='Toque no jogo para ativar'}).finally(()=>this.playPending.delete(media))}catch{this.playPending.delete(media)}}}
 sync(){let s=audioSettings(this.state()),c=this.context(),active=this.unlocked&&!c.hidden;this.track(this.music,active&&s.music,s.musicVolume);this.track(this.ambient,active&&s.ambience&&c.outdoor&&!c.night,s.ambienceVolume)}
 effect(cue='collect'){let s=audioSettings(this.state());if(!this.unlocked||this.context().hidden||!s.sound||!this.ctx||s.effectsVolume<=0)return false;let now=this.ctx.currentTime,prev=this.lastCue.get(cue)??-10,min=cue==='step'?.33:cue==='click'?.09:.13;if(now-prev<min)return false;this.lastCue.set(cue,now);try{let b=this.buffers.get(cue),g=this.ctx.createGain();g.connect(this.ctx.destination);if(b){let src=this.ctx.createBufferSource();src.buffer=b;g.gain.value=s.effectsVolume*(cue==='step'?.24:cue==='click'?.40:.78);src.connect(g);src.onended=()=>{src.disconnect();g.disconnect()};src.start();return true}this.load(cue);let osc=this.ctx.createOscillator();osc.type=cue==='reward'||cue==='bell'?'triangle':'sine';osc.frequency.setValueAtTime(cue==='reward'?620:cue==='bell'?780:cue==='step'?130:410,now);osc.frequency.exponentialRampToValueAtTime(cue==='step'?85:620,now+.09);g.gain.setValueAtTime(.001,now);g.gain.exponentialRampToValueAtTime(Math.max(.002,.10*s.effectsVolume),now+.015);g.gain.exponentialRampToValueAtTime(.001,now+.14);osc.connect(g);osc.onended=()=>{osc.disconnect();g.disconnect()};osc.start();osc.stop(now+.15);return true}catch{return false}}
}
