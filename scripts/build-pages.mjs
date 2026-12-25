// Static distribution; game code is shared and only deployment configuration differs.
import {cpSync, mkdirSync, writeFileSync, rmSync} from 'node:fs';
import {join} from 'node:path';
const out='pages-dist';
rmSync(out,{recursive:true,force:true});
mkdirSync(out,{recursive:true});
cpSync('web',out,{recursive:true});
for(const name of ['katia.png','katia-idle-v6.png','katia-walk-v6.png'])
  rmSync(join(out,'assets',name),{force:true});
writeFileSync(join(out,'deployment.mjs'),"export const deployment=Object.freeze({target:'pages',cloudBackup:false});\n");
writeFileSync(join(out,'.nojekyll'),'');
console.log('Static Pages build ready:',out);
