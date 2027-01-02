// Validate the exact static release before deployment. Avoid network-dependent tests.
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
const version=JSON.parse(readFileSync('package.json','utf8')).version,root='pages-dist',release='release-'+version;
const page='v'+version+'.html',html=readFileSync(join(root,page),'utf8'),index=readFileSync(join(root,'index.html'),'utf8');
assert.equal(html,index);assert(html.includes(release+'/main3.mjs'));assert(html.includes('v3-'+version+'.css'));
const sw=readFileSync(join(root,'sw.js'),'utf8');
assert(sw.includes('katia-school-portable-pages-'+version+'-'));
assert(sw.includes("RELEASE_VERSION='"+version+"'"));
const assets=sw.match(/const ASSETS=\[(.*?)\];/s)[1].match(/['"]([^'"]+)['"]/g).map(p=>p.slice(1,-1));
for(const path of assets)assert(existsSync(join(root,path==='/'?'index.html':path.slice(1))),path+' is precached but missing');
const manifest=JSON.parse(readFileSync(join(root,'manifest.webmanifest'),'utf8'));
for(const icon of manifest.icons)assert(existsSync(join(root,icon.src)),icon.src);
for(const module of readdirSync(join(root,release)).filter(n=>n.endsWith('.mjs'))){
 assert(assets.includes('/'+release+'/'+module),module+' not cached in release');
 const text=readFileSync(join(root,release,module),'utf8');
 for(const [,dependency] of text.matchAll(/from\s*['"]\.\/([^'"]+)['"]/g))assert(existsSync(join(root,release,dependency)),module+' imports missing '+dependency);
}
assert(readFileSync(join(root,release,'deployment.mjs'),'utf8').includes('cloudBackup:false'));
console.log('PASS: exact release HTML, cache, manifest, module graph, static deployment mode and asset paths.');
