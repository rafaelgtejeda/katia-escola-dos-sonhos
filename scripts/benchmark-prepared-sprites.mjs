// CPU sampler microbenchmark, same projected sprite and checksum in both paths.
// Includes preparation cost once per sprite, not device FPS.
import {sampleSprite,spriteSampleAxis,samplePreparedSprite} from '../web/render-stability.mjs';
const size=256,src=new Uint8ClampedArray(size*size*4);
for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4;src[i]=x;src[i+1]=y;src[i+2]=90;src[i+3]=x>45&&x<211&&y>25&&y<235?255:0}
const width=180,height=260,rounds=20;
function run(prepared){const out=[0,0,0,0];let checksum=0;const start=performance.now();
 for(let k=0;k<rounds;k++){
  const columns=prepared?Array.from({length:width},(_,x)=>spriteSampleAxis((x+.5)*size/width-.5,0,size-1)):null;
  for(let y=0;y<height;y++){const sy=(y+.5)*size/height-.5,row=prepared?spriteSampleAxis(sy,0,size-1):null;
   for(let x=0;x<width;x++){
    if(prepared)samplePreparedSprite(src,size,columns[x],row,out);else sampleSprite(src,size,(x+.5)*size/width-.5,sy,0,0,size-1,size-1,out);
    checksum+=out[0]+out[1]+out[2]+out[3];
   }
  }
 }
 return {ms:performance.now()-start,checksum};
}
run(false);run(true);const a=[],b=[];
for(let i=0;i<7;i++){const first=i%2===0,x=run(first),y=run(!first);if(x.checksum!==y.checksum)throw Error('RGBA mismatch');a.push((first?y:x).ms);b.push((first?x:y).ms)}
a.sort((x,y)=>x-y);b.sort((x,y)=>x-y);
console.log(JSON.stringify({samplesPerRun:width*height*rounds,scalarMedianMs:+a[3].toFixed(2),preparedMedianMs:+b[3].toFixed(2),changePercent:+((1-b[3]/a[3])*100).toFixed(1)}));
