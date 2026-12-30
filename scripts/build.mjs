import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {join,extname} from 'node:path';
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.ico':'image/x-icon','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json','.json':'application/json; charset=utf-8'};
const files={};function traverse(dir,prefix=''){for(const e of readdirSync(dir,{withFileTypes:true})){const path=join(dir,e.name),url=prefix+'/'+e.name;if(e.isDirectory())traverse(path,url);else if(types[extname(e.name)]&&!['katia.png','katia-walk-v6.png','katia-idle-v6.png'].includes(e.name)){files[url]=[types[extname(e.name)],readFileSync(path).toString('base64')]}}}
traverse('web');
const api=readFileSync('worker/api.mjs','utf8').replace('export async function handleSave','async function handleSave');
const assetCode=`const ASSETS=${JSON.stringify(files)};
export default {async fetch(req,env){let u=new URL(req.url);if(u.pathname==='/api/save')return handleSave(req,env);if(req.method!=='GET'&&req.method!=='HEAD')return new Response('Method not allowed',{status:405});
let path=u.pathname==='/'?'/index.html':u.pathname,asset=ASSETS[path];if(!asset)return new Response('Not found',{status:404});let body=Uint8Array.from(atob(asset[1]),c=>c.charCodeAt(0));let headers={'content-type':asset[0],'cache-control':path.startsWith('/assets/')?'private, max-age=3600':'no-cache','x-content-type-options':'nosniff'};if(path==='/sw.js')headers['service-worker-allowed']='/';return new Response(req.method==='HEAD'?null:body,{headers})}};`;
mkdirSync('dist/server',{recursive:true});mkdirSync('dist/.openai',{recursive:true});writeFileSync('dist/server/index.js',api+'\n'+assetCode);writeFileSync('dist/.openai/hosting.json',readFileSync('.openai/hosting.json'));console.log('Worker built:',Object.keys(files).length,'assets');
