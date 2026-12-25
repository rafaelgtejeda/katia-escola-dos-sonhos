import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
const args=process.argv.slice(2),flag=name=>{let i=args.indexOf(name);return i>=0?args[i+1]:undefined};
const port=Number(flag('--port')||process.env.PORT||4173),host=flag('--host')||'0.0.0.0';
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.ico':'image/x-icon','.webp':'image/webp','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json'};
createServer(async(req,res)=>{try{let url=new URL(req.url,'http://localhost'),p=url.pathname==='/'?'/index.html':url.pathname;if(p.startsWith('/api/')){res.writeHead(503,{'Content-Type':'application/json'});res.end('{"error":"Cloud storage only on deployed version"}');return}let file=path.resolve('web','.'+p);if(!file.startsWith(path.resolve('web')+path.sep))throw Error('invalid');let data=await readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(data)}catch{res.writeHead(404);res.end('Not found')}}).listen(port,host,()=>console.log('Preview listening on '+port));
