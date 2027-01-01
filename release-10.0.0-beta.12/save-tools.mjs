import {DEFAULT,loadGame} from './model.mjs';
export function validateSnapshot(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||!Number.isFinite(value.cash)||!Number.isFinite(value.xp)||!Number.isInteger(value.day)||value.day<1||!Array.isArray(value.staff)||!Array.isArray(value.built)||JSON.stringify(value).length>220000)throw Error('Arquivo de progresso inválido.');
 // Reuse validated migration without offline earnings from imports.
 const snapshot={...DEFAULT(),...value,lastSaved:Date.now()};if(!value.city)delete snapshot.city;
 return loadGame({getItem:key=>key==='katia-school-v3'?JSON.stringify(snapshot):null},snapshot.lastSaved)
}
export function downloadSnapshot(state){let blob=new Blob([JSON.stringify({...state,lastSaved:Date.now()},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='katia-escola-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
/** HTTP adapter: transport is injected so it can be tested without network access. */
export function createCloudAdapter({fetcher=globalThis.fetch,now=Date.now}={}){
 return Object.freeze({
  available:true,
  async read(){const res=await fetcher('/api/save',{cache:'no-store',credentials:'same-origin'});if(res.status===404)return null;if(!res.ok)throw Error('Não foi possível acessar a nuvem.');return res.json()},
  async write(state,date=null){const res=await fetcher('/api/save',{method:'PUT',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({snapshot:{...state,lastSaved:now()},expected:date})});if(res.status===409)throw Error('Há um salvamento mais recente na nuvem. Abra a cópia da nuvem e tente novamente.');if(!res.ok)throw Error('Não foi possível salvar na nuvem.');return res.json()}
 })
}
