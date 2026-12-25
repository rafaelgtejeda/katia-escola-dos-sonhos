const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const valid=s=>s&&typeof s==='object'&&!Array.isArray(s)&&Number.isFinite(s.cash)&&Number.isFinite(s.xp)&&Number.isInteger(s.day)&&s.day>=1&&Array.isArray(s.built)&&Array.isArray(s.staff);
export async function handleSave(req,env){
 const id=req.headers.get('oai-authenticated-user-id');
 if(!id)return json({error:'Autenticação necessária'},401);
 if(!env.BUCKET)return json({error:'Armazenamento indisponível'},503);
 const key='progress/'+encodeURIComponent(id)+'.json';
 try{
  if(req.method==='GET'){let record=await env.BUCKET.get(key);if(!record)return json({error:'Sem cópia'},404);return json(await record.json())}
  if(req.method!=='PUT')return json({error:'Método inválido'},405);
  const origin=req.headers.get('origin');if(origin&&origin!==new URL(req.url).origin)return json({error:'Origem inválida'},403);
  if(!req.headers.get('content-type')?.startsWith('application/json'))return json({error:'Formato inválido'},415);
  if(Number(req.headers.get('content-length')||0)>240000)return json({error:'Arquivo muito grande'},413);
  let raw=await req.text();if(raw.length>240000)return json({error:'Arquivo muito grande'},413);
  let data;try{data=JSON.parse(raw)}catch{return json({error:'JSON inválido'},400)}
  if(!valid(data.snapshot)||!(data.expected===null||typeof data.expected==='string'))return json({error:'Progresso inválido'},400);
  let previous=await env.BUCKET.get(key),old=previous?await previous.json():null;
  if((old?.updatedAt||null)!==data.expected)return json({error:'Versão alterada'},409);
  let record={updatedAt:new Date().toISOString(),snapshot:data.snapshot};
  let result=await env.BUCKET.put(key,JSON.stringify(record),{httpMetadata:{contentType:'application/json'},onlyIf:previous?{etagMatches:previous.etag}:{etagDoesNotMatch:'*'}});
  if(!result)return json({error:'Versão alterada'},409);return json({updatedAt:record.updatedAt});
 }catch{return json({error:'Não foi possível acessar o progresso'},503)}
}
