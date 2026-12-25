// Static distribution with immutable release module paths to avoid mixed-version HTTP/SW caches.
import {cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync} from 'node:fs';
import {join} from 'node:path';
const out='pages-dist',version=JSON.parse(readFileSync('package.json','utf8')).version;
const release='release-'+version,releasePage='v'+version+'.html',style='v3-'+version+'.css';
rmSync(out,{recursive:true,force:true});
mkdirSync(out,{recursive:true});
cpSync('web',out,{recursive:true});
for(const name of ['katia.png','katia-idle-v6.png','katia-walk-v6.png'])
  rmSync(join(out,'assets',name),{force:true});
writeFileSync(join(out,'deployment.mjs'),"export const deployment=Object.freeze({target:'pages',cloudBackup:false});\n");
mkdirSync(join(out,release),{recursive:true});
const modules=readdirSync(out).filter(name=>name.endsWith('.mjs'));
for(const name of modules)cpSync(join(out,name),join(out,release,name));
cpSync(join(out,'v3.css'),join(out,style));
const html=readFileSync(join(out,'index.html'),'utf8')
 .replace('src="main3.mjs"','src="'+release+'/main3.mjs"')
 .replace('href="v3.css"','href="'+style+'"');
writeFileSync(join(out,'index.html'),html);
writeFileSync(join(out,releasePage),html);
const swPath=join(out,'sw.js');
let worker=readFileSync(swPath,'utf8').replace(/katia-school-portable-v[\d-]+-/, "katia-school-portable-pages-"+version+"-");
const additions=['/'+releasePage,'/'+style,...modules.map(name=>'/'+release+'/'+name)];
worker=worker.replace("const ASSETS=['/',","const ASSETS=["+additions.map(p=>JSON.stringify(p)).join(',')+",'/',");
writeFileSync(swPath,worker);
writeFileSync(join(out,'.nojekyll'),'');
console.log('Static Pages build ready:',out,releasePage);
