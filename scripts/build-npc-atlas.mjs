// Offline packaging of approved/generated original NPC art; optional sharp.
import {createRequire} from 'node:module';
import {join} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const [source,key]=process.argv.slice(2);
if(!source||!['pupils-a','pupils-b','adults-a','adults-b','actions-a','actions-b'].includes(key))throw Error('Usage: node scripts/build-npc-atlas.mjs SHEET.png KEY');
const {width,height}=await sharp(source).metadata(),W=256,H=312;
const tiles=[];
for(let row=0;row<4;row++)for(let col=0;col<4;col++){
 const left=Math.round(col*width/4),top=Math.round(row*height/4),sw=Math.round((col+1)*width/4)-left,sh=Math.round((row+1)*height/4)-top;
 const raw=await sharp(source).ensureAlpha().extract({left,top,width:sw,height:sh}).raw().toBuffer();
 // Use the opaque silhouette rather than the original export margins. Ignore
 // near-transparent fringe pixels and keep a stable foot anchor on every cell.
 let minX=sw,minY=sh,maxX=-1,maxY=-1;
 for(let y=0;y<sh;y++)for(let x=0;x<sw;x++)if(raw[4*(y*sw+x)+3]>=100){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
 if(maxY-minY<sh*.48||maxX-minX<sw*.12)throw Error('Invalid sprite '+row+','+col);
 minX=Math.max(0,minX-2);minY=Math.max(0,minY-2);maxX=Math.min(sw-1,maxX+2);maxY=Math.min(sh-1,maxY+2);
 for(let p=0;p<raw.length;p+=4)if(raw[p+3]<12)raw.fill(0,p,p+4);
 const img=await sharp(raw,{raw:{width:sw,height:sh,channels:4}}).extract({left:minX,top:minY,width:maxX-minX+1,height:maxY-minY+1}).resize(W-16,H-12,{fit:'inside'}).png().toBuffer({resolveWithObject:true});
 tiles.push({input:img.data,left:col*W+Math.floor((W-img.info.width)/2),top:row*H+H-6-img.info.height});
}
const info=await sharp({create:{width:4*W,height:4*H,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(tiles).webp({quality:94,alphaQuality:100,effort:6}).toFile(join('web/assets','npc-'+key+'-v17.webp'));
console.log(key,info.width,info.height,info.size);
