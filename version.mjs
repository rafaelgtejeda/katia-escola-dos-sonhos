export const GAME_VERSION='11.0.0-beta.8';
export const RELEASE_DESCRIPTION='Um Mundo Vivo — renderização mais eficiente e atualização verificada.';

// Releases use major.minor.patch and optional numbered alpha/beta/rc channels.
// Invalid metadata and older builds must never prompt a downgrade.
export function isNewerVersion(candidate,current){
 const parse=value=>{
  if(typeof value!=='string')return null;
  const m=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(alpha|beta|rc)\.(0|[1-9]\d*))?$/.exec(value);
  if(!m)return null;
  const parts=[+m[1],+m[2],+m[3],{alpha:0,beta:1,rc:2}[m[4]]??3,+(m[5]||0)];
  return parts.every(Number.isSafeInteger)?parts:null
 };
 const a=parse(candidate),b=parse(current);if(!a||!b)return false;
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]>b[i];
 return false
}

 // A waiting worker is not itself proof of a newer game. The caller can
 // independently refresh a same-version offline cache without reloading.
 export function updateKind(current,workerVersion,publishedVersion){
  if(isNewerVersion(workerVersion,current))return 'newer';
  if(workerVersion===current)return 'same-cache';
  if(isNewerVersion(publishedVersion,current))return 'published';
  return 'unknown';
 }
 // The worker identifies its own installed release rather than the script URL,
 // which remains constant across releases. Older workers safely time out.
 export function queryWorkerVersion(worker,{timeout=700,channel=()=>new MessageChannel()}={}){
  if(!worker)return Promise.resolve(null);
  return new Promise(resolve=>{
   let port,timer,done=false;
   const finish=value=>{if(done)return;done=true;clearTimeout(timer);port?.close();resolve(typeof value==='string'?value:null)};
   try{const pair=channel();port=pair.port1;port.onmessage=e=>finish(e.data?.version);timer=setTimeout(()=>finish(null),timeout);worker.postMessage('GET_RELEASE_VERSION',[pair.port2])}catch{finish(null)}
  });
 }
