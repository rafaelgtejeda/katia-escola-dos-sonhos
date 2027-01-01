import {BED,onBench} from './night-routine.mjs';
import {WORKOUTS} from './workout.mjs';
import {TRANSIT_APRON_DEPTH,transitStopSpec} from './transit.mjs';
import {CITY_BOUNDS,CITY_SPAWN,CITY_ROOMS,HOME_ENTRANCE} from './city.mjs';
import {campusBounds,expansionStatus,expansionPlots} from './expansion.mjs';
import {LOVE_BENCH} from './romance.mjs';
import {finalizeWorld} from './navigation.mjs';
import {decorFor,SLOTS} from './life.mjs';
import {roomRank} from './school.mjs';
import {Mesh,rgb} from './engine.mjs';
import {UPGRADES,OUTFITS,ingredientSource,mealServiceArea} from './model.mjs';
const colors={grass:'#a9cb83',path:'#dfd5b8',wall:'#f5ebce',teal:'#529b9a',roof:'#c96b48',wood:'#b67d4e',dark:'#395f59',white:'#fff7dd'};
const R=(x,z,w,d)=>({x,z,w,d}),N=(id,x,z,label,icon,kind,opts={})=>({id,x,z,label,icon,kind,height:1.2,...opts});
const random=(i)=>{let n=Math.sin(i*127.1+311.7)*43758.5453;return n-Math.floor(n)};
function shadow(m,x,z,w,d){m.ellipse(x+.16,.046,z+.23,w,d,'#7ca46c')}
export function crown(m,x,z,scale=1,sway=0){let dx=sway*scale; m.sphere(x-.37*scale+dx,1.68*scale,z+.14*scale,.58*scale,.69*scale,.63*scale,'#72b779',9,6);m.sphere(x+.35*scale+dx,1.75*scale,z-.06*scale,.63*scale,.69*scale,.6*scale,'#66a96a',9,6);m.sphere(x+dx,2.28*scale,z,.72*scale,.76*scale,.64*scale,'#8fc96d',9,6);m.sphere(x-.23*scale+dx,2.58*scale,z+.14*scale,.4*scale,.4*scale,.39*scale,'#a8d780',8,5)}
function tree(m,x,z,scale=1){shadow(m,x,z,.8*scale,.58*scale);m.cylinder(x,.66*scale,z,.16*scale,.23*scale,1.32*scale,'#936b47',10);m.limb([x,.75*scale,z],[x-.36*scale,1.6*scale,z+.13*scale],.095*scale,'#976a4b');if((x===1.2&&z===14.1)||(x===19&&z===10)||(x===12.8&&z===19.1)||(x===23.6&&z===10.5)){(m.animatedTrees??=[]).push({x,z,scale})}else crown(m,x,z,scale)}
function bush(m,x,z,k=1){m.ellipse(x,.05,z,.33*k,.24*k,'#83ac70');m.sphere(x-.1*k,.27*k,z,.24*k,.27*k,.25*k,'#6ba65c',8,6);m.sphere(x+.1*k,.34*k,z+.03*k,.28*k,.28*k,.26*k,'#a2cb70',8,6)}
function flowers(m,x,z,i){bush(m,x,z,.9);for(let j=0;j<3;j++){let a=j*2.1+i;let px=x+Math.cos(a)*.18,pz=z+Math.sin(a)*.18;m.sphere(px,.48,pz,.09,.075,.09,['#ffcb61','#f09d91','#fff3d1'][i%3],7,5)}}
// Ground surfaces use flat triangles rather than hundreds of tiny boxes.
function lawn(m,w,d){
 const palette=['#a9c982','#aacb83','#acce85','#aecf87','#b0d089','#b1d18a'];
 for(let i=0;i<w;i++)for(let j=0;j<d;j++){
  let patch=Math.sin(i*.38+j*.18)*.8+Math.cos(j*.42-i*.17)*.7;
  let k=Math.max(0,Math.min(5,Math.floor(2.6+patch+random(i*83+j*29)*1.65)));
  m.plane(i+.5,.043,j+.5,1,1,palette[k]);
  if(random(i*79+j*31)>.965){let x=i+.26+random(i+j)*.4,z=j+.24+random(j*i+3)*.4;
   m.surface([x-.04,.05,z],[x+.065,.05,z],[x+.035,.145,z+.015],[x+.002,.12,z+.01],'#79a65c');
   m.surface([x,.05,z],[x+.015,.05,z+.06],[x-.065,.13,z+.085],[x-.06,.09,z+.01],'#88b66b')
  }
 }
}
function paving(m,x,z,w,d,style='sand'){
 // Elevate only intersecting paths, keeping terrain flat elsewhere. Each base,
 // tile and border has a meaningful depth separation, even on 16-bit GPUs.
 const regions=m.pavingRegions??=[];let y=.094;
 for(const r of regions)if(Math.abs(x-r.x)<(w+r.w)/2&&Math.abs(z-r.z)<(d+r.d)/2)y=Math.max(y,r.y+.008);
 regions.push({x,z,w,d,y});
 (m.mapSurfaces??=[]).push({x,z,w,d,y:y+.002,type:style==='plaza'?'plaza':'path'});
 let base=style==='plaza'?'#c6bca0':'#b9b4a0',pal=style==='plaza'?['#e2c9ad','#e6d1b4','#d5bda1','#e0c7a9']:['#dfd6bd','#e4dbc4','#d8ceb2','#dbd2b8'];
 m.box(x,y-.052,z,w,.098,d,base);
 let nx=Math.ceil(w/.8),nz=Math.ceil(d/.43),dx=w/nx,dz=d/nz;
 for(let j=0;j<nz;j++)for(let i=-1;i<=nx;i++){
  let l=Math.max(-w/2,-w/2+(i+(j%2)*.5)*dx),r=Math.min(w/2,-w/2+(i+1+(j%2)*.5)*dx);
  if(r-l<.05)continue;let col=pal[Math.floor(random(i*99+j*17+Math.round(x*7+z*9))*pal.length)];
  m.plane(x+(l+r)/2,y,z-d/2+(j+.5)*dz,r-l-.023,dz-.022,col)
 }
 // Fine stone border delineates the path from the lawn.
 for(let side of [-1,1]){m.plane(x+side*(w/2-.055),y+.001,z,.11,d,'#c9c2a9');m.plane(x,y+.002,z+side*(d/2-.055),w,.11,'#c9c2a9')}
 return y;
}
function raisedBed(m,world,x,z,w,d,seed=0){
 m.box(x,.12,z,w,.24,d,'#b4ad83');m.box(x,.245,z,w-.13,.045,d-.13,'#806940');
 for(let i=0;i<Math.floor(w/.56);i++){let xx=x-w/2+.3+i*.56;flowers(m,xx,z,(i+seed)%3)}
 world.blocks.push(R(x,z,w,d))
}
function pathLamp(m,world,x,z){
 (world.lamps??=[]).push({x,z});(world.lights??=[]).push({x,y:2.29,z,r:5.7});
 m.cylinder(x,.105,z,.15,.20,.21,'#b6b6a2',8);m.cylinder(x,1.13,z,.038,.055,2.04,'#4a7465',8);
 m.box(x,2.17,z,.30,.14,.30,'#4a7465');m.box(x,2.29,z,.23,.17,.23,'#f7e0a1');m.roof(x,2.39,z,.36,.36,.13,'#487365');
 world.blocks.push(R(x,z,.30,.30))
}
function pergola(m,world,x,z,w=3.6,d=2.3){
 const pavingY=paving(m,x,z,w+.55,d+.55,'plaza');
 for(let a of [-1,1])for(let b of [-1,1]){
  let px=x+a*(w/2-.18),pz=z+b*(d/2-.18);m.box(px,.12,pz,.46,.24,.46,'#c0bda3');
  m.box(px,1.43,pz,.16,2.63,.16,'#8f7759');world.blocks.push(R(px,pz,.46,.46))
 }
 for(let a of [-1,1])m.box(x,2.72,z+a*(d/2-.18),w+.2,.18,.16,'#a37f56');
 for(let j=0;j<9;j++)m.box(x-w/2+.12+j*(w-.24)/8,2.86,z,.13,.12,d+.22,'#c39b6c');
 // Open slats cast bands of shade without an opaque roof covering the character.
 for(let j=0;j<9;j++)m.plane(x-w/2+.39+j*(w-.24)/8,pavingY+.004,z+.35,.13,d,'#c3b896');
}
function noticeboard(m,world,x,z){
 for(let side of [-1,1])m.box(x+side*.64,.74,z,.10,1.45,.12,'#758a77');
 m.box(x,1.16,z,1.52,.91,.14,'#537a6a');m.box(x,1.16,z+.083,1.35,.74,.025,'#dfe3c8');
 for(let i=0;i<3;i++){let xx=x-.44+i*.44;m.box(xx,1.22,z+.104,.31,.42,.018,['#f4e8cb','#bfd8d6','#eac5a2'][i]);for(let j=0;j<3;j++)m.box(xx,1.31-j*.095,z+.117,.21,.02,.015,'#99ae98')}
 m.roof(x,1.65,z,1.74,.42,.20,'#bb7354');world.blocks.push(R(x,z,1.55,.27))
}
function window(m,x,y,z,w=.9,h=.65){m.box(x,y,z,w+.13,h+.14,.10,'#fff8db');m.box(x,y,z+.07,w,h,.055,'#649aac');m.box(x-.11,y+.12,z+.105,w*.55,h*.53,.012,'#a3d8dd');m.box(x,y,z+.12,.045,h+.06,.06,'#e8f0d9');m.box(x,y-h/2-.09,z+.075,w+.24,.1,.24,'#c7d3ba')}
function building(m,x,z,w,d,h=2.55,accent='#529b9a',roofColor='#c96b48',door=true,entryStyle='porch'){(m.mapBuildings??=[]).push(R(x,z,w,d));shadow(m,x,z,w*.61,d*.62);m.box(x,.1,z,w+.3,.2,d+.3,'#cecfb1');m.box(x,h/2+.16,z,w,h,d,'#f4ecd2');m.box(x,.55,z,w+.04,.75,d+.04,accent);m.box(x,h+.13,z,w+.16,.2,d+.16,'#b9d9bf');let front=z+d/2;for(let i=-w/2+.68;i<w/2-.4;i+=1.14){if(door&&Math.abs(i)<.85)continue;window(m,x+i,1.72,front+.015,.75,.72)}if(door){m.box(x,.96,front+.07,.88,1.66,.16,'#386c73');m.box(x-.03,1.09,front+.17,.065,1.48,.04,'#e9f0d8');if(entryStyle==='flush'){
 // Compact wall-mounted frame and shallow threshold: no columns or
 // projecting canopy over the walkable landing or sprite.
 m.box(x,.12,front+.16,1.26,.12,.30,'#d8d8bd');
 m.box(x,2.06,front+.10,1.28,.14,.20,accent);
 for(let a of [-.48,.48])m.box(x+a,1.04,front+.11,.09,1.77,.13,'#e9e4cf')
 }else{m.box(x,.13,front+.35,1.26,.17,.64,'#d8d8bd');m.box(x,2.22,front+.38,1.55,.16,.85,accent);for(let a of [-.65,.65])m.box(x+a,1.17,front+.66,.09,2.05,.09,'#b0d4c3')}}
for(let j=-d/2+.55;j<d/2-.3;j+=.87){m.box(x+w/2+.025,1.65,z+j,.07,.78,.73,'#fff7d9');m.box(x+w/2+.07,1.65,z+j,.045,.62,.58,'#7facb4');m.box(x+w/2+.11,1.65,z+j,.04,.66,.04,'#e5eddb')}
const rh=.82;let roofY=h+.25;m.roof(x,roofY,z,w+.34,d+.4,rh,roofColor);for(let i=-w/2;i<=w/2;i+=.38){for(let side of [-1,1]){m.limb([x+i,roofY+rh+.025,z],[x+i,roofY+.02,z+side*(d+.35)/2],.024,'#ab5e43',5)}}m.limb([x-w/2-.18,roofY+rh+.03,z],[x+w/2+.18,roofY+rh+.03,z],.055,'#ef9b68',8);for(let j=1;j<5;j++){let a=j/5;for(let side of [-1,1])m.limb([x-w/2-.17,roofY+rh*(1-a)+.018,z+side*a*(d+.35)/2],[x+w/2+.17,roofY+rh*(1-a)+.018,z+side*a*(d+.35)/2],.018,'#e18b65',5)}}
// Original stylized exterior inspired by the two street-view references supplied by Rafael.
// The facade uses geometry (not a photograph pasted into the scene) and works in both renderers.
function hipRoof(m,x,y,z,w,d,h){
 const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],r=[x-w/2+Math.min(d*.36,w*.49),y+h,z],t=[x+w/2-Math.min(d*.36,w*.49),y+h,z];
 const mix=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u), faces=[[a,b,r,t],[e,c,r,t],[a,e,r,r],[b,c,t,t]];
 for(let f of faces){let [l,k,u,v]=f;
 // Tiled roof: small alternating terracotta tiles on the slope.
 let rows=7,cols=Math.ceil(Math.hypot(k[0]-l[0],k[2]-l[2])/.35);
 for(let j=0;j<rows;j++){let f0=j/rows,f1=(j+1)/rows;let la=mix(l,u,f0),lb=mix(k,v,f0),ha=mix(l,u,f1),hb=mix(k,v,f1);
 for(let k0=0;k0<cols;k0++){let q0=k0/cols,q1=(k0+1)/cols,p1=mix(la,lb,q0),p2=mix(la,lb,q1),p3=mix(ha,hb,q1),p4=mix(ha,hb,q0);
 let col=['#bb6646','#c47351','#ca7856','#b85f42'][(j*3+k0*7)%4];
 // Winding is selected from slope direction so the upper face is visible.
 let normalY=(p2[2]-p1[2])*(p3[0]-p1[0])-(p2[0]-p1[0])*(p3[2]-p1[2]);if(normalY>=0)m.surface(p1,p2,p3,p4,col);else m.surface(p4,p3,p2,p1,col);
 if(j<rows-1&&k0%2===0)m.limb([p3[0],p3[1]+.012,p3[2]],[p4[0],p4[1]+.012,p4[2]],.018,'#a75a40',4)
 }}
 }
 for(let [p,q] of [[a,r],[b,t],[c,t],[e,r],[r,t]])m.limb(p,q,.065,'#d78a60',7);
 for(let [p,q] of [[a,b],[b,c],[c,e],[e,a]])m.limb(p,q,.044,'#ab654b',5)
}
function greenAwning(m,x,y,z,w){
 const l=[x-w/2,y,z],r=[x+w/2,y,z],f=[x+w/2,y-.31,z+.42],g=[x-w/2,y-.31,z+.42];
 m.doubleSidedSurface(l,g,f,r,'#367c63','#34765e');
 m.box(x,y-.37,z+.42,w,.12,.055,'#33755b');
 for(let k=0;k<=4;k++){let xx=x-w/2+k*w/4;m.limb([xx,y+.015,z],[xx,y-.30,z+.42],.018,'#55a184',5)}
}
function paintedWall(m,x,z,w,theme){
 let y=.56,face=z+.145;m.box(x,y,z,w,1.05,.24,'#f2f0df');m.box(x,.105,z,w,.17,.27,'#8da78b');m.box(x,1.10,z,w+.05,.085,.30,'#e7e5d2');
 const line=(a,b,col,r=.022)=>m.limb([a[0],a[1],face],[b[0],b[1],face],r,col,5);
 if(theme==='book'){
  let cx=x,cy=.63;for(let side of [-1,1])for(let j=0;j<3;j++)line([cx,cy-.12+j*.05],[cx+side*.30,cy-.03+j*.10],'#486457',.019);
  for(let i=0;i<4;i++){let rad=.36-i*.055,col=['#c66d59','#e3b960','#6c9c78','#6797af'][i];for(let k=0;k<8;k++){let a=Math.PI*k/8,b=Math.PI*(k+1)/8;line([cx+Math.cos(a)*rad,cy+Math.sin(a)*rad],[cx+Math.cos(b)*rad,cy+Math.sin(b)*rad],col,.020)}}
  m.sphere(cx,.57,face,.07,.07,.020,'#d66c61',7,5)
 }else{
  let left=x-w*.41;line([left,.28],[left+.55,.48],'#5b6757',.032);line([left+.55,.48],[left+1.25,.74],'#5b6757',.025);line([left+.55,.48],[left+.92,.94],'#5b6757',.021);line([left+1.25,.74],[left+1.70,.58],'#5b6757',.016);
  for(let k=0;k<5;k++){let xx=left+.62+k*.25,yy=.58+(k%2)*.17;m.sphere(xx,yy,face,.075,.045,.021,['#6eaa74','#d5a65e','#cf7f70'][k%3],6,4)}
  for(let j=0;j<3;j++){let cx=x+w*.12+j*.35,col=['#76a8c4','#d5a75c','#b594c2'][j];m.sphere(cx,.78,face,.085,.09,.025,['#a46c4e','#d8a781','#c38b68'][j],8,5);m.box(cx,.59,face,.13,.22,.034,col);for(let a of [-1,1]){line([cx+a*.05,.51],[cx+a*.09,.35],'#567786',.025);line([cx+a*.06,.66],[cx+a*.14,.56],col,.021)}}
  let xx=x+w*.38;for(let j=0;j<3;j++)line([xx-.31,.88-j*.11],[xx+.14,.88-j*.11],'#88988a',.015)
 }
}
function dobradaSchool(m,world){
 const x=10.5,z=2.42,w=6.85,d=3.27,h=2.44,front=z+d/2,green='#839b87',wall='#e2e6d8';
 shadow(m,x,z,w*.64,d*.65);m.box(x,.12,z,w+.14,.22,d+.16,'#c4c9b6');m.box(x,h/2+.15,z,w,h,d,wall);
 m.box(x,.28,z,w+.04,.34,d+.04,green);m.box(x,1.28,z,w+.07,.10,d+.06,green);m.box(x,2.55,z,w+.14,.16,d+.14,green);
 for(let i=0;i<4;i++)m.box(x-w/2+.05+i*w/3,1.32,front+.054,.14,2.48,.13,green);
 for(let px of [8.23,10.49,12.73]){
  m.box(px,1.61,front+.10,1.03,1.12,.10,'#8b9c8a');m.box(px,1.6,front+.17,.83,.96,.055,'#38584e');
  for(let dx of [-.28,0,.28])m.box(px+dx,1.60,front+.22,.027,.94,.03,'#6d8978');
  for(let yy of [1.41,1.64,1.87])m.box(px,yy,front+.23,.85,.027,.03,'#6d8978');
  m.box(px,1.1,front+.14,1.12,.10,.22,'#cdd9c9');greenAwning(m,px,2.23,front+.10,1.34)
 }
 for(let zz of [z-.95,z+.08,z+1.11]){m.box(x+w/2+.04,1.66,zz,.08,.90,.72,'#90a492');m.box(x+w/2+.09,1.66,zz,.035,.73,.54,'#597e72');m.box(x+w/2+.12,1.66,zz,.04,.75,.03,'#c4d7c5')}
 hipRoof(m,x,2.63,z,w+.38,d+.42,1.15);
 // Covered passage and green gate, modelled separately from the main building.
 let ex=6.54,ez=2.75,ew=1.68,ed=2.6;
 m.box(ex,.14,ez,ew+.2,.22,ed+.16,'#cbccba');m.box(ex,1.16,ez-ed/2,ew,2.2,.15,wall);
 for(let dx of [-.77,.77])m.box(ex+dx,1.19,ez+ed/2-.07,.16,2.25,.20,green);
 m.box(ex,2.34,ez,ew+.18,.16,ed+.14,green);hipRoof(m,ex,2.44,ez,ew+.32,ed+.3,.48);
 // Dark interior of the entry, with a step and paved open approach.
 m.box(ex,.96,ez+.55,1.35,1.74,.08,'#485c4c');m.box(ex,.16,ez+ed/2+.19,1.4,.19,.48,'#c4cfbb');
 world.blocks.push(R(x,z,w+.14,d+.1),R(ex,ez,ew,ed));(m.mapBuildings??=[]).push(R(x,z,w+.14,d+.1),R(ex,ez,ew,ed));
 // The low decorated front boundary includes two circulation gaps.
 let gateX=7.08,gz=5.63;paintedWall(m,6.12,gz,1.10,'book');paintedWall(m,11.24,gz,5.92,'tree');
 world.blocks.push(R(6.12,gz,1.1,.27),R(11.24,gz,5.92,.27));
 for(let px of [6.70,7.98]){m.box(px,.67,gz,.25,1.28,.36,'#b4bd8e');m.box(px,1.31,gz,.38,.10,.46,'#cdd3a8');m.sphere(px,1.51,gz,.15,.22,.15,'#c3c9a0',10,6);world.blocks.push(R(px,gz,.27,.35))}
 // Open gate leaves are folded parallel to the approach: usable path, visible green ironwork.
 for(let px of [6.83,7.85]){m.box(px,.58,gz-.30,.065,.99,.58,'#397653');m.box(px,1.12,gz-.30,.075,.07,.63,'#4d956b');for(let j=0;j<4;j++)m.box(px,.62,gz-.56+j*.17,.08,.93,.025,'#5d8e69')}
 paving(m,7.34,5.05,1.12,1.42);
 world.nodes.push(N('classroom',7.33,4.78,'Sala de aula','✏️','enter',{area:'classroom',height:2.15,labelX:6.55,labelZ:3.0}),N('kitchen',12.4,4.84,'Cozinha','🍳','enter',{area:'kitchen',height:2.17,labelX:12.7,labelZ:3.63}));
 // The entrance tree is now in the peripheral garden, keeping the library sightline open.
}
function bench(m,x,z,width=1.42){shadow(m,x,z,width*.56,.3);for(let a of [-width*.36,width*.36])m.box(x+a,.28,z,.10,.5,.35,'#49736c');m.box(x,.55,z,width,.15,.49,'#c28a54');m.box(x,.95,z-.22,width,.4,.12,'#d7a066')}
function bin(m,x,z,c){m.box(x,.31,z,.38,.58,.37,c);m.box(x,.64,z,.43,.10,.42,c);m.box(x,.65,z+.22,.22,.04,.02,'#2f5c56')}
function crate(m,x,z,y=.24,c='#dabb82'){m.box(x,y,z,.49,.45,.48,c);m.box(x,y+.225,z,.52,.045,.50,'#e7cd8f');m.box(x,y,z+.244,.09,.45,.016,'#f2d9a2');m.box(x,y-.12,z+.25,.29,.038,.016,'#b18a57')}
function papers(m,x,z){shadow(m,x,z,.7,.5);for(let [a,b,k] of [[-.28,-.12,0],[.28,.04,0],[-.1,.35,.46]])crate(m,x+a,z+b,.24+k);for(let i=0;i<4;i++)m.box(x-.1,.95+i*.026,z+.35,.38,.02,.31,'#fff1ce')}
function plastics(m,x,z){m.box(x,.14,z,1.16,.25,.88,'#65a49a');for(let i=0;i<6;i++){let a=x-.35+(i%3)*.34,b=z-.18+Math.floor(i/3)*.34;m.cylinder(a,.44,b,.10,.13,.44,i%2?'#9edc9f':'#84c8dd',9);m.cylinder(a,.67,b,.05,.075,.11,'#e2ee9c',8)}}
function bookPile(m,x,y,z){for(let i=0;i<5;i++){m.box(x,y+i*.075,z,.53,.064,.37,['#d29266','#7cafa7','#8b9bca','#f6c981','#a9c985'][i],i*.08);m.box(x,y+i*.075,z+.17,.43,.045,.018,'#fff7dd',i*.08)}}
function fountain(m,x,z){
 shadow(m,x,z,1.35,1.03);m.cylinder(x,.10,z,1.10,1.21,.20,'#839a93',24);
 m.cylinder(x,.25,z,1.08,1.10,.13,'#d5d1bc',24);
 m.cylinder(x,.33,z,.92,.92,.06,'#5baab3',24);
 m.ellipse(x,.372,z,.72,.72,'#73c1c6',24);m.ellipse(x,.378,z,.57,.57,'#65b6bd',24);
 for(let i=0;i<12;i++){let a=i*Math.PI/6;m.ellipse(x+Math.cos(a)*.76,.383,z+Math.sin(a)*.76,.075,.033,'#b6dfe0',8)}
 m.cylinder(x,.62,z,.14,.21,.49,'#d8d9c0',12);m.cylinder(x,.87,z,.34,.17,.13,'#dbdfc8',12);m.ellipse(x,.94,z,.27,.27,'#8bd0cf',16);
 m.sphere(x,1.045,z,.105,.19,.105,'#c8eeeb',9,6);
}
export function wavingFlag(m,x,z,t){let wave=u=>Math.sin(t*2.2-u*7)*.085*u,pt=(u,v)=>[x+.03+u*1.12,3.42-v*.65,z+wave(u)];for(let i=0;i<8;i++){let u=i/8,v=(i+1)/8;for(let j=0;j<5;j++){let a=j/5,b=(j+1)/5,mid=(u+v)/2,h=(a+b)/2,diamond=Math.abs(mid-.5)/.345+Math.abs(h-.5)/.36;let c=diamond<1?(Math.hypot((mid-.5)*1.7,h-.5)<.20?'#456ca9':'#f2d160'):'#3f9b5e';let points=[pt(u,a),pt(v,a),pt(v,b),pt(u,b)];m.doubleSidedSurface(...points,c,c)}}}
function flag(m,x,z){m.cylinder(x,.14,z,.22,.3,.28,'#ddd9b8');m.cylinder(x,1.8,z,.035,.04,3.5,'#e4ecd9');m.sphere(x,3.58,z,.08,.08,.08,'#f6d66b',8,6);(m.flags??=[]).push({x,z})}
function fence(m,x,z,w,d){for(let a=-w/2;a<=w/2+.01;a+=.7){for(let b of [-d/2,d/2]){if(b>0&&Math.abs(a)<1.5)continue;m.box(x+a,.31,z+b,.09,.62,.09,'#e9efd5');if(a<w/2-.65&&!(b>0&&Math.abs(a+.7)<1.5))m.box(x+a+.35,.43,z+b,.70,.07,.06,'#dbe8c8')}}for(let b=-d/2;b<=d/2;b+=.7)for(let a of [-w/2,w/2]){m.box(x+a,.31,z+b,.09,.62,.09,'#e9efd5');if(b<d/2-.65)m.box(x+a,.43,z+b+.35,.06,.07,.70,'#dbe8c8')}}
function plot(m,u,built){let {x,z,w,d}=u;(m.mapSites??=[]).push({...R(x,z,w,d),id:u.id,label:u.name,type:!built?'plot':u.id==='court'?'court':u.id==='garden'?'garden':'building'});if(built&&u.id==='court')(m.mapSurfaces??=[]).push({x,z,w,d,y:.264,type:'court'});if(!built){m.box(x,.03,z,w,.08,d,'#b8d78e');for(let a=-w/2;a<w/2;a+=.42){m.box(x+a+.1,.09,z-d/2,.22,.025,.055,'#e9f2cc');m.box(x+a+.1,.09,z+d/2,.22,.025,.055,'#e9f2cc')}for(let a=-d/2;a<d/2;a+=.42){m.box(x-w/2,.09,z+a+.1,.055,.025,.22,'#e9f2cc');m.box(x+w/2,.09,z+a+.1,.055,.025,.22,'#e9f2cc')}m.box(x,.12,z,.65,.19,.65,'#dce5b6');return}
 if(u.id==='garden'){m.box(x,.06,z,w,.12,d,'#e4d6a1');for(let i=0;i<3;i++){let px=x-1.1+i*1.1;m.box(px,.18,z,.78,.31,d-.45,'#956b47');m.box(px,.35,z,.63,.09,d-.58,'#6e543d');for(let j=0;j<5;j++){let q=z-1.15+j*.55;m.sphere(px-.12,.52,q,.17,.18,.17,'#70ba59',8,6);m.sphere(px+.12,.53,q+.07,.17,.19,.17,'#91c866',8,6);m.sphere(px,.53,q,.13,.13,.14,'#ef9c4d',8,5)}}}
 else if(u.id==='court'){m.box(x,.10,z,w,.20,d,'#4f9f88');m.box(x,.215,z,w-.35,.02,d-.35,'#82c3a8');m.box(x,.24,z,.045,.02,d-.5,'#f5f1d5');m.ellipse(x,.255,z,.59,.59,'#ead099');m.ellipse(x,.26,z,.51,.51,'#82c3a8');for(let side of [-1,1]){
 let px=x+side*(w/2-.33);m.plane(px,.247,z,.045,d-.54,'#f5f1d5');
 m.plane(x+side*(w/2-1.1),.248,z-d*.25,1.45,.045,'#f5f1d5');m.plane(x+side*(w/2-1.1),.248,z+d*.25,1.45,.045,'#f5f1d5');
 m.plane(x+side*(w/2-1.83),.248,z,.045,d*.5,'#f5f1d5')}
 for(let a of [-w*.38,w*.38]){m.cylinder(x+a,1.08,z,.055,.055,2.12,'#f6efcf');m.box(x+a,2.18,z,.075,.56,.78,'#fff5d9');m.ellipse(x+a+(a>0?-.22:.22),1.90,z,.20,.18,'#ed9b4b')}}
 else building(m,x,z,w-.2,d-.2,2.05,u.color,'#c9734d')}
// Public school playground: rubber floor, climbing slide, swing frame and sandbox.
// Equipment is placed around a clear central activity space with solid footings.
function playground(m,world,x,z){
 (m.mapSurfaces??=[]).push({x,z,w:5.35,d:4.1,y:.197,type:'playground'});
 m.box(x,.065,z,5.35,.13,4.1,'#c1aa8d');
 m.box(x,.155,z,5.1,.075,3.85,'#d9c3a0');
 for(let i=0;i<6;i++)for(let j=0;j<4;j++)m.plane(x-2.1+i*.84,.196,z-1.36+j*.90,.82,.88,['#d6a479','#e3b98b','#98bb9a','#a6c6ab'][(i+Math.floor(j/2))%4]);
 // Slide platform and ladder.
 const px=x-1.55,pz=z-.60;
 for(let a of [-.34,.34])for(let b of [-.31,.31])m.box(px+a,.88,pz+b,.10,1.50,.10,'#548e88');
 m.box(px,1.54,pz,.86,.13,.82,'#dcaa57');
 m.roof(px,2.28,pz,1.15,1.04,.40,'#d47755');
 for(let a of [-.34,.34])for(let b of [-.31,.31])m.box(px+a,1.96,pz+b,.08,.83,.08,'#5d938c');
 for(let a of [-.30,.30])m.limb([px+a,.22,pz-.97],[px+a,1.60,pz-.34],.037,'#64877b',6);
 for(let j=0;j<5;j++){let t=j/5;m.box(px,.30+t*1.3,pz-.95+t*.61,.62,.06,.15,'#edd08a')}
 // Bright slide ramp with raised edges, open on both faces.
 let pts=[[px-.30,1.59,pz+.39],[px+.30,1.59,pz+.39],[px+.30,.27,pz+1.53],[px-.30,.27,pz+1.53]];
 m.doubleSidedSurface(...pts,'#e5b753','#cda04b');
 for(let a of [-.31,.31])m.limb([px+a,1.64,pz+.39],[px+a,.34,pz+1.53],.05,'#edca6a',6);
 world.blocks.push(R(px,pz+.28,.94,2.5));
 // Two swings on a compact metal A-frame.
 const sx=x+1.39,sz=z-.80;
 for(let a of [-.91,.91]){for(let b of [-.64,.64])m.limb([sx+a,.20,sz+b],[sx+a,2.11,sz],.055,'#598a79',6)}
 m.limb([sx-.98,2.12,sz],[sx+.98,2.12,sz],.065,'#e2ae60',7);
 for(let a of [-.46,.46]){for(let b of [-.18,.18])m.limb([sx+a+b,2.08,sz],[sx+a+b,.77,sz],.016,'#e8e9d0',4);
 m.box(sx+a,.75,sz,.48,.09,.31,a<0?'#c87554':'#548f98')}
 world.blocks.push(R(sx,sz,2.05,1.45));
 // Sand play and stepping stones, leaving the centre accessible.
 let bx=x+1.27,bz=z+1.14;
 m.box(bx,.28,bz,1.66,.20,.88,'#aa8055');m.box(bx,.385,bz,1.43,.035,.66,'#ebce92');
 m.box(bx-.19,.43,bz,.16,.10,.15,'#c87554');m.box(bx+.28,.43,bz+.11,.19,.10,.14,'#7fa9a6');
 world.blocks.push(R(bx,bz,1.66,.88));
}
function cooperative(m,x,z){shadow(m,x,z,.85,.67);m.box(x,.65,z,1.55,1.3,1.24,'#589e77');m.box(x,1.42,z,1.82,.25,1.52,'#b9df9e');m.box(x,.78,z+.65,.91,.49,.07,'#325e50');m.box(x,.28,z+.66,1.24,.14,.12,'#82bd87');for(let i=0;i<3;i++)bin(m,x-.52+i*.52,z+.95,['#5e9fc4','#eac361','#e08263'][i])}
function classroomDesk(m,x,z){for(let a of [-.28,.28])for(let b of [-.22,.22])m.box(x+a,.33,z+b,.07,.62,.07,'#738a77');m.box(x,.69,z,.76,.12,.57,'#d9b277');m.box(x,.76,z+.03,.35,.03,.26,'#f7f0d4');m.box(x,.33,z+.61,.46,.10,.43,'#548e99');for(let a of [-.18,.18])m.box(x+a,.14,z+.61,.065,.27,.065,'#537a7d');m.box(x,.59,z+.84,.46,.36,.10,'#5ca3ac')}
function shelf(m,x,z,w=1.55){m.box(x,1.13,z,w,2.1,.45,'#bd8d59');m.box(x,1.18,z+.25,w-.15,1.95,.045,'#8d6748');for(let j=0;j<4;j++){m.box(x,.24+j*.48,z+.30,w,.085,.60,'#ddae72');for(let i=0;i<8;i++){let c=['#d98c62','#79b2ab','#93a4cd','#bfc47a','#e5bb72'][((i+j)*3)%5];let xx=x-w*.42+i*w*.105;m.box(xx,.43+j*.48,z+.36,.105,.33+(i%3)*.04,.30,c);m.box(xx,.43+j*.48,z+.52,.07,.025,.02,'#f4e5bf')}}}
function kitchenCounter(m,x,z,w=2.5){m.box(x,.44,z,w,.86,.74,'#6aa6a7');m.box(x,.89,z,w+.10,.12,.86,'#e0e7d5');for(let i=-w/2+.35;i<w/2;i+=.55){m.box(x+i,.44,z+.386,.45,.62,.04,'#93c2b9');m.box(x+i,.56,z+.42,.18,.04,.035,'#e5ecdb')}}
function table(m,x,z,w=1.8,d=.85){for(let a of [-w*.36,w*.36])for(let b of [-d*.34,d*.34])m.box(x+a,.38,z+b,.09,.74,.09,'#69887d');m.box(x,.80,z,w,.13,d,'#ead1a0')}
function stove(m,x,z){m.box(x,.47,z,.93,.92,.76,'#6f8b8b');m.box(x,.98,z,1,.12,.82,'#c3cfbf');for(let a of [-.23,.23])for(let b of [-.20,.20])m.cylinder(x+a,1.06,z+b,.14,.14,.035,'#344a4e',12);m.cylinder(x-.22,1.19,z-.17,.20,.18,.22,'#bdc3ac');m.cylinder(x-.22,1.32,z-.17,.22,.22,.04,'#dfddc0');m.sphere(x-.22,1.37,z-.17,.04,.035,.04,'#48685f')}
function classroom(m,room){for(let i=0;i<3;i++)for(let j=0;j<3;j++){let x=2.8+i*2.08,z=2.8+j*1.4;classroomDesk(m,x,z);room.blocks.push(R(x,z+.30,.79,1.2))}m.box(5,1.55,.28,4.5,1.75,.12,'#387c61');m.box(5,2.48,.38,4.65,.10,.18,'#d3a973');table(m,5,1.6,2,.78);room.blocks.push(R(5,1.6,2,.78));shelf(m,1.5,1.01,1.1);room.blocks.push(R(1.5,1.15,1.1,.74));room.nodes.push(N('lesson',7.9,2.1,'Organizar aula','✏️','lesson',{height:1.45}),N('books',1.9,1.9,'Recolher livros','📚','collect',{item:'book',height:1.4}))}
function kitchen(m,room,s){kitchenCounter(m,3.2,1.05,3.8);room.blocks.push(R(3.2,1.05,3.8,.9));stove(m,6,1.07);room.blocks.push(R(6,1.07,1,.9));m.box(8.3,1.03,1.1,1.03,2.03,.95,'#d1e2ce');m.box(8.3,1.03,1.62,.88,1.86,.06,'#eef0d7');m.box(8.64,1.18,1.68,.05,.43,.05,'#8ba9a0');room.blocks.push(R(8.3,1.1,1.1,1.1));kitchenCounter(m,2.2,4.3,1.8);room.blocks.push(R(2.2,4.3,1.8,.9));table(m,7.3,5.4,2.4,1.1);room.blocks.push(R(7.3,5.4,2.4,1.1));if(mealServiceArea(s)==='kitchen')for(let i=0;i<3;i++){m.sphere(6.65+i*.65,.90,5.4,.24,.09,.24,'#f7f3cd',10,5);m.sphere(6.65+i*.65,.99,5.4,.13,.09,.14,'#e0a45f',8,5)}for(let i=0;i<3;i++)crate(m,2+i*.5,2.1,.24,'#d5b782');room.blocks.push(R(2.5,2.1,1.5,.5));room.nodes.push(N('cook',5.9,2.05,'Preparar merenda','🍳','cook'));if(mealServiceArea(s)==='kitchen')room.nodes.push(N('serve',7.4,4.33,'Servir refeições','🍲','serve'))}
function library(m,room){for(let i=0;i<4;i++){shelf(m,1.55+i*2.25,.78,1.7);room.blocks.push(R(1.55+i*2.25,.78,1.7,.67))}for(let i=0;i<2;i++){let x=3.0+i*4;table(m,x,4.1,2.1,1.05);room.blocks.push(R(x,4.1,2.1,1.05));bookPile(m,x-.4,.89,4.1);bookPile(m,x+.4,.89,4.06);bench(m,x,5.0);room.blocks.push(R(x,5,1.5,.62))}m.box(4.9,.08,6,3.6,.03,1.4,'#abcfab');(m.mapSurfaces??=[]).push({x:4.9,z:6,w:3.6,d:1.4,y:.095,type:'rug'});room.nodes.push(N('bookstock',2,1.85,'Livros recebidos','📚','collect',{item:'book'}),N('organize',5,3.15,'Organizar livros','📖','organize'))}
function lab(m,room){for(let i=0;i<3;i++){let x=2.1+i*2.7;table(m,x,2.4,2.2,1.0);room.blocks.push(R(x,2.4,2.2,1));for(let j=0;j<2;j++){let px=x-.5+j; m.box(px,1.14,2.3,.68,.47,.12,'#3e5966');m.box(px,1.14,2.38,.57,.37,.035,'#83cad1');m.box(px,.89,2.65,.58,.035,.23,'#a3aeae');m.box(px,.37,3.1,.46,.08,.42,'#75a8b0')}}m.box(5,1.5,.24,4.0,1.6,.10,'#dce8d0');room.nodes.push(N('labwork',5,3.8,'Oficina digital','💻','lesson',{bonus:15}))}
function canteen(m,room,s){for(let i=0;i<2;i++)for(let j=0;j<2;j++){let x=2.8+i*4.4,z=3+j*2.5;table(m,x,z,2.65,.82);room.blocks.push(R(x,z,2.65,.82));for(let a=0;a<3;a++){let px=x-.86+a*.86;m.sphere(px,.9,z,.22,.06,.22,'#fff2d4',9,5)}bench(m,x,z+1);bench(m,x,z-1);room.blocks.push(R(x,z+1,1.5,.64),R(x,z-1,1.5,.64))}kitchenCounter(m,5,1,6);room.blocks.push(R(5,1,6,.8));if(mealServiceArea(s)==='canteen')room.nodes.push(N('servebig',5,2.04,'Distribuir refeições','🍲','serve'))}
function admin(m,room){
 kitchenCounter(m,5,1.1,5.4);room.blocks.push(R(5,1.1,5.5,.88));
 for(let i=0;i<2;i++){let x=3.3+i*3.3;table(m,x,3.1,2.1,.87);room.blocks.push(R(x,3.1,2.1,.87));m.box(x-.43,1.1,2.93,.66,.43,.12,'#344f59');m.box(x-.43,1.1,3,.57,.34,.03,'#a1ced0');bookPile(m,x+.53,.9,3.1);m.box(x,.38,2.36,.43,.13,.43,'#6da5a1');room.blocks.push(R(x,2.36,.48,.48))}
 bench(m,2.1,5.7);bench(m,7.9,5.7);room.blocks.push(R(2.1,5.7,1.5,.64),R(7.9,5.7,1.5,.64));shelf(m,8.9,1.0,1.15);room.blocks.push(R(8.9,1.15,1.2,.74));
 room.nodes.push(N('records',5,4.2,'Organizar matrículas','📋','lesson',{bonus:15}));
}
function arts(m,room){
 for(let x of [2.4,7.6]){table(m,x,2.25,2.1,.95);room.blocks.push(R(x,2.25,2.1,.95));for(let j=0;j<3;j++)m.box(x-.6+j*.6,.91,2.25,.37,.06,.28,['#e0a85b','#91b9a2','#bfa0bd'][j])}
 for(let x of [2.4,5,7.6]){let z=4.65;m.limb([x-.36,.08,z+.28],[x,1.75,z],.055,'#b68c60',6);m.limb([x+.36,.08,z+.28],[x,1.75,z],.055,'#b68c60',6);m.box(x,1.25,z,.78,.94,.11,'#fff3d7');m.box(x-.13,1.18,z+.07,.28,.24,.025,'#8cb698');m.box(x+.16,1.48,z+.07,.22,.20,.025,'#df9f9b');room.blocks.push(R(x,z,.88,.65))}
 shelf(m,8.9,.85,1.1);room.blocks.push(R(8.9,.85,1.1,.74));room.nodes.push(N('artwork',5,3.3,'Oficina de artes','🎨','lesson',{bonus:18}));
}
function music(m,room){
 // Upright piano, percussion and music stands are decorative original geometry.
 m.box(5,.78,1.05,2.7,1.45,.85,'#765c4a');m.box(5,.85,1.54,2.5,.17,.48,'#f4e9ce');for(let i=0;i<15;i++)m.box(3.86+i*.16,.96,1.6,.145,.045,.3,'#fffae9');for(let i=0;i<10;i++)m.box(4.03+i*.21,1.0,1.48,.075,.04,.16,'#394e4b');room.blocks.push(R(5,1.25,2.8,1.2));
 bench(m,5,2.35);room.blocks.push(R(5,2.35,1.5,.55));
 for(let [x,z] of [[2.2,2.8],[7.8,2.8],[2.2,5.0],[7.8,5.0]]){m.cylinder(x,.54,z,.37,.41,.85,'#81aca6',12);m.cylinder(x,1.0,z,.40,.40,.08,'#e4d9b6',12);room.blocks.push(R(x,z,.85,.85))}
 for(let x of [3.4,6.6]){m.cylinder(x,.59,4.4,.035,.035,1.1,'#657c75',8);m.box(x,1.17,4.4,.62,.43,.08,'#516f67');room.blocks.push(R(x,4.4,.65,.35))}
 room.nodes.push(N('musicwork',5,3.7,'Praticar música','🎵','lesson',{bonus:20}));
}
function expandedSector(m,world,s){
 const e=expansionStatus(s);if(!e.opened)return;
 const base=s.campus==='jardim'?25:36,road=s.campus==='jardim'?12:10;
 // Connect both plots to the existing avenue; all investment lies on new land.
 paving(m,base+3.2,road,7,3.2);paving(m,base+3.0,12.8,2.8,20.0);
 for(const u of expansionPlots(s)){
  const built=e.rooms.includes(u.id),entry=u.z+u.d/2+3.25;
  paving(m,base+6.0,entry,8.1,2.7,'plaza');paving(m,u.x,u.z+u.d/2+1.6,2.55,3.25);plot(m,u,built);
  if(built){world.blocks.push(R(u.x,u.z,u.w-.06,u.d-.06));world.nodes.push(N(u.id,u.x,entry,u.name,u.icon,'enter',{area:u.id,height:2.65,labelX:u.x,labelZ:u.z}));}
  else world.nodes.push(N(u.id,u.x,entry,u.name,'🔒','build',{cost:u.cost,height:.65,labelX:u.x,labelZ:u.z,minLevel:u.minLevel}));
  pathLamp(m,world,base+4.8,entry+1.85);
 }
 for(const [x,z] of [[base+12.2,1.7],[base+12.2,11.5],[base+12.2,world.bounds.d-1.8],[base+1.2,world.bounds.d-1.8]]){tree(m,x,z,.85);world.blocks.push(R(x,z,.6,.6))}
}
function interiorDetails(m,world,area,rank){
 let accents={classroom:'#d8b77c',kitchen:'#7eb5aa',library:'#b6a084',lab:'#85a9cc',canteen:'#e2bc7a',admin:'#9eafba'},accent=accents[area]||'#9cbaa9';
 // Decorative panels and educational displays against the side wall, clear of routes.
 for(let z of [2.0,4.1,6.0]){
  m.box(.15,1.45,z,.11,.79,1.15,'#c1ad87');m.box(.212,1.45,z,.025,.67,1.03,'#f8ecd0');
  for(let j=0;j<3;j++){m.box(.23,1.59-j*.14,z,.02,.035,.77,[accent,'#82aaa0','#e0b58b'][j])}
 }
 if(area==='classroom'){for(let j=0;j<5;j++)m.box(3.35+j*.69,1.74,.37,.51,.035,.016,'#e5eee0');for(let j=0;j<3;j++)m.box(4.2+j*.6,1.35,.38,.41,.035,.016,'#f3e2a6')}
 if(area==='kitchen'||area==='canteen'){for(let i=0;i<5;i++)m.box(2.6+i*1.18,1.08,.19,1.12,.35,.025,'#e6e8d9');m.box(3.8,.96,1.05,.70,.045,.43,'#8ba9ae');m.box(3.8,.98,1.05,.54,.023,.31,'#537c85');m.limb([3.8,1.0,.89],[3.8,1.23,.89],.035,'#bbc9c4',6)}
 if(area==='library')for(let j=0;j<4;j++)m.box(2.4+j*1.7,.058,6.1,1.35,.018,.44,'#8bb3a2');
 if(rank>0){for(let i=0;i<rank;i++){m.box(1.8+i*2.9,2.21,.18,1.2,.09,.2,'#c6d8c4');m.box(1.8+i*2.9,2.14,.27,.94,.07,.12,'#fff6ca')}}
}
const buildNames={admin:'Secretaria',classroom:'Sala de aula',kitchen:'Cozinha e merenda',library:'Biblioteca',lab:'Laboratório',canteen:'Refeitório',arts:'Sala de artes',music:'Sala de música'};
// A second campus has its own layout, construction plots and navigation mesh.
const JARDIM_LAYOUT={library:{x:4.8,z:5.5,w:4.7,d:3.9},garden:{x:20,z:5.3,w:4.4,d:4.0},court:{x:20,z:18.3,w:6.5,d:4.8},lab:{x:4.9,z:17.3,w:4.8,d:4},canteen:{x:20,z:8.6,w:4.8,d:2.2}};
function makeJardim(s){
 let m=new Mesh(typeof innerWidth!=='undefined'&&innerWidth<700?.71:1),world={mesh:m,blocks:[],nodes:[],npcs:[],bounds:campusBounds(s),area:'campus',title:'Escola Jardim das Flores'};
 const width=world.bounds.w;m.box(width/2,-.37,12,width+1,.7,25,'#72976b');m.box(width/2,-.03,12,width+.9,.13,24.9,'#aaca83');
 lawn(m,width,24);
 paving(m,12.5,12,4.7,24.1);paving(m,12.5,12,25.1,4.0);paving(m,12.5,9.1,7.0,7.5);fence(m,width/2,12,width+.1,24.1);
 building(m,12.2,3,8.5,3.8,3.2,'#73a8b1','#b7714b');world.blocks.push(R(12.2,3,8.55,3.9));world.nodes.push(N('classroom',10.3,5.55,'Sala de aula','✏️','enter',{area:'classroom',height:2.2,labelX:10.1,labelZ:4.4}),N('kitchen',14.1,5.55,'Cozinha','🍳','enter',{area:'kitchen',height:2.2,labelX:14.4,labelZ:4.4}));
 for(let i=0;i<5;i++){flowers(m,8.6+i*.48,5.15,i+2);flowers(m,14.1+i*.48,5.15,i+1)}flag(m,17.3,5.7);
 fountain(m,12.5,10.0);world.blocks.push(R(12.5,10,1.85,1.85));
 fountain(m,8.8,14.2);world.blocks.push(R(8.8,14.2,1.85,1.85));
 cooperative(m,15.8,8.5);world.blocks.push(R(15.8,8.5,1.85,1.5));world.nodes.push(N('recycle',15.8,9.87,'Cooperativa','♻️','recycle',{height:1.9,labelX:15.8,labelZ:8.7}));
 papers(m,10.3,14.0);plastics(m,17,12.8);if(ingredientSource(s)==='supplies'){for(let i=0;i<4;i++)crate(m,10.1+i*.52,7.4,.24,'#c9ab72');world.blocks.push(R(11,7.4,2,.52));}
 world.nodes.push(N('paper',10.3,15.02,'Papel','📦','collect',{item:'paper',height:1.25,labelZ:14}),N('plastic',17,13.7,'Plástico','♻️','collect',{item:'plastic',height:1.25,labelZ:12.8}));if(ingredientSource(s)==='supplies')world.nodes.push(N('supplies',11,8.17,'Receber ingredientes','🥕','collect',{item:'food',height:1.1,labelZ:7.4}));
 for(let u0 of UPGRADES){let u={...u0,...JARDIM_LAYOUT[u0.id]},built=s.built.includes(u.id);plot(m,u,built);if(u.id==='library'){paving(m,u.x,u.z+u.d/2+.75,1.55,1.5);paving(m,(u.x+9.0)/2,u.z+u.d/2+1.55,9.0-u.x+1.1,1.3)}if(!built)world.nodes.push(N(u.id,u.x,u.z+u.d/2+.65,u.name,'🔒','build',{cost:u.cost,height:.65,labelX:u.x,labelZ:u.z}));else if(u.id==='garden'){world.blocks.push(R(u.x,u.z,2.98,u.d-.45));world.nodes.push(N(u.id,u.x,u.z+u.d/2+.4,'Colher horta','🌱','collect',{item:'food',height:1.05,labelX:u.x,labelZ:u.z}))}else if(u.id==='court')world.nodes.push(N(u.id,u.x,u.z,'Atividade esportiva','🏀','lesson',{height:.4,bonus:14}));else{world.blocks.push(R(u.x,u.z,u.w-.06,u.d-.06));world.nodes.push(N(u.id,u.x,u.z+u.d/2+1.03,u.name,u.icon,'enter',{area:u.id,height:2.65,labelX:u.x,labelZ:u.z}))}}
 for(let [x,z,k] of [[1.2,1.4,1.1],[23.7,1.4,1.2],[1.3,10.2,.95],[23.6,10.5,1],[1.4,23,1.15],[23.6,22.7,1.2],[7.7,22.5,1],[17.8,22.6,.88],[2.2,15,.8],[21.8,15.4,.8]]){tree(m,x,z,k);world.blocks.push(R(x,z,.5*k,.5*k))}
 bench(m,6.3,10.0);world.blocks.push(R(6.3,10,1.5,.55));bench(m,18.1,14.6);world.blocks.push(R(18.1,14.6,1.5,.55));
 for(let i=0;i<10;i++){flowers(m,1.7+i*.60,9.1,i);flowers(m,16.7+i*.60,15.0,i+2)}for(let i=0;i<4;i++){bush(m,4.6+i*.8,21.1,1.2);flowers(m,3.8+i*.8,21.8,i)}
 // Readable circular garden at the entrance, with bright flower beds and benches.
 m.ellipse(12.5,.065,17,.98,.98,'#8cae6f',24);for(let i=0;i<8;i++){let a=i*Math.PI/4;flowers(m,12.5+Math.cos(a)*.64,17+Math.sin(a)*.64,i)}
 pathLamp(m,world,8.8,9.7);pathLamp(m,world,16.0,12.2);pathLamp(m,world,10.0,19.9);pathLamp(m,world,15.3,18.2);pathLamp(m,world,8.3,5.8);pathLamp(m,world,21.8,14.0);world.lights.push({x:12.2,y:1.8,z:5.25,r:6});
 world.npcs=[{x:6.3,z:12.4,role:'Aluno',color:'#85b7c7',way:[[6.3,12.4],[8.1,12.0],[7.5,13.5],[5.0,12.7]]},{x:10,z:8.6,role:'Professora',color:'#dc919b',way:[[10,8.6],[9.7,6.8],[14.8,6.8],[14.4,11.9]]},{x:18,z:11,role:'Aluno',color:'#e0af6c',way:[[18,11],[20,11],[20,13.1],[17.8,13.5]]},{x:12.5,z:16,role:'Aluno',color:'#96c280',way:[[12.5,16],[13.8,14.9],[14,18.4],[11,18.5]]},{x:5.0,z:12.9,role:'Aluno',color:'#a8a0d1',way:[[5,12.9],[6.7,11.4],[7.1,13.5],[4.8,13.3]]}];
 if(s.helpers)world.npcs.push({x:10,z:15,role:'Equipe',color:'#5ab893',way:[[10,15],[10.1,14],[11.1,14.8],[11.2,16]]});world.blocks.push(R(10.3,14,.95,.75),R(17,12.8,1.1,.8));expandedSector(m,world,s);return world
}
// Small walkable fictional city center. Street, shop fronts, public plaza and
// bus shelter share the same mesh / collision / lighting pipeline as the school.
function streetShop(m,w,x,z,width,depth,accent,kind){
 const front=z+depth/2;
 m.box(x,.13,z,width+.28,.25,depth+.28,'#c7c7b7');
 m.box(x,1.48,z,width,2.7,depth,'#f1e8d8');
 m.box(x,2.88,z,width+.23,.20,depth+.22,'#d7c4a9');
 m.box(x,3.06,z,width+.35,.16,depth+.36,accent);
 m.box(x,2.38,front+.085,width-.09,.52,.17,accent);
 m.box(x,1.13,front+.085,.76,1.79,.15,'#375c65');
 m.box(x+.28,1.13,front+.19,.035,1.52,.04,'#e6e7dd');
 for(let a of [-1,1]){
  let xx=x+a*width*.285;
  m.box(xx,1.18,front+.11,width*.34,1.35,.14,'#405f68');
  m.box(xx,1.22,front+.20,width*.31,1.17,.025,'#8abdc3');
  m.box(xx,1.22,front+.23,.045,1.17,.035,'#f4ead7');
  m.box(xx,.50,front+.24,width*.37,.12,.24,accent);
  if(kind==='boutique'){
   // Silhouettes in the display window make the store recognizable at play scale.
   const c=a<0?'#d985a0':'#89a9cf';
   m.sphere(xx,1.50,front+.265,.11,.12,.08,'#e8cfb1',8,5);
   m.box(xx,1.30,front+.264,.19,.27,.055,c);
   m.surface([xx-.10,1.21,front+.31],[xx+.10,1.21,front+.31],[xx+.23,.79,front+.31],[xx-.23,.79,front+.31],c);
  }else if(kind==='gym'){
   m.limb([xx-.24,1.30,front+.29],[xx+.24,1.30,front+.29],.035,'#394f5d',6);
   for(let sign of [-1,1])m.box(xx+sign*.22,1.30,front+.28,.12,.23,.12,'#526b6d');
  }
 }
 // Fabric awning, metal frames and flush sidewalk doorway.
 const awningY=2.11;
 for(let i=0;i<8;i++){let l=x-width/2+i*width/8,r=x-width/2+(i+1)*width/8;let c=i%2?accent:'#f8f0da';m.doubleSidedSurface([l,awningY,front+.12],[l,awningY-.24,front+.67],[r,awningY-.24,front+.67],[r,awningY,front+.12],c,c)}
 m.box(x,1.84,front+.67,width,.11,.075,accent);
 w.blocks.push(R(x,z,width+.3,depth+.3));w.lights.push({x,y:2.2,z:front+.35,r:4.5});
}
// Shared transit stop: face the boarding direction, with a clear platform outside
// the shelter footprint. Campus boarding points stay fixed; older city saves
// retain their saved position, and new arrivals use the roadside platform.
function busStop(world,{x,z,turn=false,reverse=false,boarding,destination,id,apron=false,laneZ,heading=0}){
 const m=world.mesh,angle=turn?Math.PI/2:reverse?Math.PI:0,point=(a,b)=>turn?{x:x+b,z:z-a}:reverse?{x:x-a,z:z-b}:{x:x+a,z:z+b};
 const B=(a,y,b,width,height,depth,color)=>{const q=point(a,b);m.box(q.x,y,q.z,width,height,depth,color,angle)};
 const bounds=(a,b,width,depth)=>{const q=point(a,b);return R(q.x,q.z,turn?depth:width,turn?width:depth)};
 const pad=bounds(0,apron?.27:.70,2.98,apron?2.08:3.20),base=paving(m,pad.x,pad.z,pad.w,pad.d,'plaza')+.015;
 const top=base+2.24,frame='#325d66',accent='#287da1',panel='#b4d5da',cream='#f8f5e7';
 // Low curb, tactile boarding strip and the sheltered waiting bench.
 B(0,base+.025,.02,2.48,.05,1.22,'#afb9b5');
 B(0,base+.012,1.08,2.35,.024,.18,'#d6a842');
 for(let j=0;j<11;j++)B(-1+j*.2,base+.026,1.08,.075,.02,.075,'#f5d87a');
 for(const a of [-1.02,1.02])for(const b of [-.46,.46])B(a,base+1.10,b,.10,2.20,.10,frame);
 B(0,base+1.30,-.51,1.95,1.45,.065,panel);
 B(0,base+.82,-.52,1.95,.09,.085,frame);
 B(0,base+1.90,-.52,1.95,.075,.085,frame);
 for(const a of [-.72,.72])B(a,base+.30,-.22,.13,.53,.42,frame);
 B(0,base+.60,-.20,1.84,.14,.46,'#bc895b');
 B(0,base+.96,-.43,1.84,.28,.10,'#d3ae7d');
 // Blue canopy with a white fascia and a geometric bus pictogram, readable from either side.
 B(0,top,-.01,2.53,.15,1.37,accent);B(0,top+.095,-.01,2.56,.055,1.40,'#5395b0');
 B(0,top-.01,.71,2.48,.19,.07,cream);
 B(0,top-.01,-.71,2.48,.19,.07,cream);
 B(-.94,base+1.53,-.40,.40,.59,.08,cream);
 for(let j=0;j<4;j++)B(-.94,base+1.70-j*.11,-.349,.26,.026,.02,j===0?accent:'#75959b');
 // Standalone transit sign with the icon painted on both faces.
 const sign=point(1.30,-.08);
 B(1.30,base+.98,-.08,.085,1.96,.085,frame);
 B(1.30,base+2.06,-.08,.43,.48,.12,accent);
 for(const side of [-1,1]){
  const face=-.08+side*.075;
  B(1.30,base+2.11,face,.30,.20,.025,cream);
  B(1.30,base+2.15,face+side*.016,.218,.07,.018,frame);
  for(const a of [-.09,.09])B(1.30+a,base+2.00,face+side*.016,.055,.05,.026,frame);
 }
 B(0,top-.105,.04,.48,.045,.22,'#fff1bd');
 const footprint=bounds(0,0,2.47,1.30);
 world.blocks.push(footprint,R(sign.x,sign.z,.18,.18));
 (world.lights??=[]).push({x,y:top-.14,z,r:4.3});
 world.busStop={footprint,platform:pad,boarding:{...boarding},destination,id,...transitStopSpec(boarding,{laneZ,heading,approach:10.5,departure:10.5})};
 return {height:top+.32,labelX:x,labelZ:z};
}
function cityDeparture(w,s){
 // The stop now lives outside the south gate in a dedicated pedestrian apron.
 // Old campus buildings and save coordinates are untouched. The road is reserved
 // for scripted vehicle movement; the fence has a real, accessible gate gap.
 const m=w.mesh,width=w.bounds.w,core=w.bounds.d-TRANSIT_APRON_DEPTH,gateX=width/2,boarding={x:gateX,z:core+1.02},laneZ=core+3.28;
 m.box(width/2,-.37,core+TRANSIT_APRON_DEPTH/2,width+.65,.70,TRANSIT_APRON_DEPTH+.08,'#728d70');
 m.box(width/2,-.035,core+TRANSIT_APRON_DEPTH/2,width,.13,TRANSIT_APRON_DEPTH,'#a6bf90');
 paving(m,gateX,core+1.02,width-.3,2.04,'plaza');
 m.plane(width/2,.068,core+3.50,width+.9,2.60,'#5e666a');
 (m.mapSurfaces??=[]).push({x:width/2,z:core+3.50,w:width,d:2.6,y:.068,type:'road'});
 m.plane(width/2,.073,core+2.22,width,.085,'#e9dfb4');m.plane(width/2,.073,core+4.78,width,.085,'#e9dfb4');
 for(let x=.7;x<width;x+=1.65)m.plane(x,.076,core+4.15,.78,.07,'#f6d98b');
 // Yellow curb marks the boarding bay. No vehicle crosses the school courtyard.
 m.plane(gateX,.102,core+2.01,6.0,.15,'#e7bd6d');
 for(let x=gateX-2.8;x<gateX+2.8;x+=.46)m.plane(x,.105,core+1.99,.26,.055,'#f8e5a1');
 const fenceL=(gateX-1.55),fenceR=width-gateX-1.55;
 w.blocks.push(R(fenceL/2,core+.02,fenceL,.16),R(gateX+1.55+fenceR/2,core+.02,fenceR,.16),R(width/2,core+3.68,width+1,3.05));
 const label=busStop(w,{x:gateX-2.42,z:core+.78,boarding,destination:'TaquaCity',id:'city-gate',apron:true,laneZ,heading:0});
 w.nodes.push(N('city-gate',boarding.x,boarding.z,'Ponto de ônibus · TaquaCity','🚌','cityTravel',label));return w
}
export function makeTaquaCity(){
 const {w:width,d:depth}=CITY_BOUNDS,m=new Mesh(typeof innerWidth!=='undefined'&&innerWidth<700?.71:1),w={mesh:m,blocks:[],nodes:[],npcs:[],bounds:{...CITY_BOUNDS},area:'city',title:'TaquaCity · Centro',lights:[]};
 m.box(width/2,-.37,depth/2,width+.75,.7,depth+.75,'#78936d');m.box(width/2,-.03,depth/2,width,.13,depth,'#adc592');lawn(m,width,depth);
 // Paved town blocks, two sidewalks, asphalt and painted pedestrian crossings.
 m.plane(13,.065,11.55,26,4.5,'#555d64');
 (m.mapSurfaces??=[]).push({x:13,z:11.55,w:26,d:4.5,y:.065,type:'road'});
 // Walking routes cross the street only at the two marked pedestrian crossings.
 // The collision-only road sections must not obscure the actual map surfaces.
 for(const [a,b] of [[0,5.05],[7.95,18.55],[21.45,26]]){
  w.blocks.push({...R((a+b)/2,11.55,b-a,4.34),mapHidden:true});
  for(const z of [9.30,13.80])m.box((a+b)/2,.085,z,b-a,.13,.11,'#d3c8ae');
 }
 for(const x of [6.5,20])m.mapSurfaces.push({x,z:11.55,w:2.9,d:4.5,y:.074,type:'crosswalk'});
 for(let i=0;i<23;i++){let x=1+i*1.08;if(Math.abs(x-6.5)>1.3&&Math.abs(x-20.0)>1.3)m.plane(x,.069,11.55,.53,.095,'#f1cf6c')}
 for(const x of [6.5,20])for(let i=0;i<8;i++)m.plane(x,.074,9.58+i*.56,2.42,.29,'#f2f0df');
 paving(m,13,8.5,25.6,1.7);paving(m,13,14.6,25.6,1.8);paving(m,13,6.95,25.6,1.0);paving(m,13,19.9,24.9,1.2);
 // Four walkable destinations, diverse building fronts and broad central plaza.
 streetShop(m,w,5.1,4.0,5.9,4.0,'#bd7997','boutique');
 streetShop(m,w,13.0,4.1,6.4,4.2,'#5a9d99','gym');
 building(m,21.3,4.2,5.6,4.0,2.55,'#c8ab83','#ab7655');w.blocks.push(R(21.3,4.2,5.9,4.3));
 paving(m,13,17.5,11.4,4.45,'plaza');
 fountain(m,13,17.4);w.blocks.push(R(13,17.4,1.85,1.85));
 for(let [x,z] of [[9.8,18.5],[16.2,18.5]]){bench(m,x,z);w.blocks.push(R(x,z,1.55,.6))}
 for(let [x,z] of [[1.3,1.4],[9,1.1],[17.4,1.4],[24.6,1.4],[1.2,16.2],[25,16.2],[7.5,20.7],[18.4,20.7],[25,18.55]]){tree(m,x,z,.84);w.blocks.push(R(x,z,.55,.55))}
 for(const x of [2.1,9.7,16.6,24]){pathLamp(m,w,x,8.9);pathLamp(m,w,x,14.05)}
 raisedBed(m,w,10.4,16.0,1.7,.65,1);raisedBed(m,w,15.6,16.0,1.7,.65,2);
 const stopLabel=busStop(w,{x:CITY_SPAWN.x,z:CITY_SPAWN.z+1.5,reverse:true,boarding:CITY_SPAWN,destination:'DobraCity',id:'city-return',laneZ:12.82,heading:Math.PI});
 // Home wardrobe building, accessible without spending school money.
 const home=HOME_ENTRANCE,{building:house,landing,marker}=home;
 building(m,house.x,house.z,house.w,house.d,2.35,'#d3a38f','#a8694c',true,'flush');
 w.blocks.push(R(house.x,house.z,house.w+.30,house.d+.30));
 // Extend the landing past the active marker's full radius on all sides;
 // the marker height follows this continuous paved surface.
 paving(m,landing.x,landing.z,landing.w,landing.d,'plaza');
 w.nodes.push(
  N('boutique',5.1,7.15,'Boutique dos Vestidos','👗','cityShop',{height:2.65,labelX:5.1,labelZ:6.0}),
  N('gym',13,7.2,'Academia Movimento','🏋️','cityGym',{height:2.65,labelX:13,labelZ:6.2}),
  N('city-square',13,19.0,'Praça de TaquaCity','🌳','citySquare',{height:.7}),
  N('home',marker.x,marker.z,'Casa da Kátia','🏡','cityHome',{height:2.4,labelX:house.x,labelZ:house.z+house.d/2-.225}),
  N('city-return',CITY_SPAWN.x,CITY_SPAWN.z,'Ponto de ônibus · DobraCity','🚌','cityReturn',stopLabel)
 );
 return w
}

// Cutaway interiors share the original isometric engine and real collision blocks.
// Every interactable is placed in an open aisle, not inside its furniture.
function roomBlock(w,x,z,width,depth){w.blocks.push(R(x,z,width,depth))}
function roomPlant(m,w,x,z){m.ellipse(x,.055,z,.28,.24,'#c8b5a3');m.cylinder(x,.27,z,.26,.19,.48,'#bd826d',12);for(let i=0;i<5;i++){let a=i*1.256;m.limb([x,.49,z],[x+Math.cos(a)*.25,.92,z+Math.sin(a)*.25],.025,'#688664',6);m.sphere(x+Math.cos(a)*.24,.87,z+Math.sin(a)*.24,.17,.27,.12,'#76a278',9,5)}roomBlock(w,x,z,.56,.56)}
function roomRug(m,x,z,width,depth,c,border){m.plane(x,.06,z,width,depth,border);m.plane(x,.061,z,width-.15,depth-.15,c)}
function wallMirror(m,x,z,width=1.55){m.box(x,1.48,z,width+.15,2.10,.12,'#b99166');m.box(x,1.48,z+.071,width,1.95,.022,'#a5c9cf');m.doubleSidedSurface([x-width*.44,.58,z+.085],[x-width*.25,.58,z+.085],[x+width*.44,2.38,z+.085],[x+width*.22,2.38,z+.085],'#c9e2e4','#c9e2e4')}
function hangingDress(m,x,y,z,c){
 const style=typeof c==='object'?c.style:'floral';if(typeof c==='object')c=c.color;
 m.limb([x-.17,y+.12,z],[x,y+.22,z],.016,'#d2ae80',5);m.limb([x,y+.22,z],[x+.17,y+.12,z],.016,'#d2ae80',5);
 m.box(x,y-.04,z,.21,.27,.10,c);
 const hem=style==='maxi'?-.95:-.69;
 m.doubleSidedSurface([x-.105,y-.14,z+.055],[x+.105,y-.14,z+.055],[x+.28,y+hem,z+.055],[x-.28,y+hem,z+.055],c,c);m.box(x,y-.12,z,.23,.045,.12,'#e4caa5');
 if(style==='wrap'){m.limb([x-.08,y+.04,z+.07],[x+.08,y-.13,z+.07],.014,'#f0c9bd',4);m.sphere(x+.12,y-.12,z+.08,.06,.03,.02,c,5,4)}else if(style==='maxi'){for(let k=0;k<3;k++)m.box(x,y-.37-k*.22,z+.063,.30+k*.05,.025,.012,'#f6deb3')}else for(let k=0;k<3;k++)m.sphere(x+(k-1)*.10,y-.35-k*.1,z+.065,.027,.027,.015,'#fbefda',5,4)
}
function clothesRail(m,w,x,z,colors){
 m.box(x,.10,z,2.85,.12,.73,'#cfaf86');for(let a of [-1.30,1.30]){m.box(x+a,.91,z,.09,1.75,.11,'#b08d63');m.box(x+a,.18,z,.13,.12,.82,'#b08d63')}
 m.limb([x-1.35,1.79,z],[x+1.35,1.79,z],.055,'#d0aa72',8);
 for(let i=0;i<colors.length;i++)hangingDress(m,x-1.03+i*.68,1.55,z+.02,colors[i]);
 roomBlock(w,x,z,2.85,.83)
}
function checkout(m,w,x,z){
 m.box(x,.52,z,2.55,.96,.9,'#b98778');m.box(x,1.04,z,2.68,.14,1.04,'#f3e1c7');for(let i=0;i<5;i++)m.box(x-1+i*.50,.51,z+.465,.035,.78,.025,'#d9afa0');
 m.box(x+.72,1.26,z-.14,.56,.40,.13,'#4c6262');m.box(x+.72,1.26,z-.06,.45,.30,.03,'#8ab5a5');m.box(x+.72,1.10,z,.37,.07,.30,'#6e7771');
 m.box(x-.72,1.16,z+.10,.39,.18,.25,'#efe0d0');roomBlock(w,x,z,2.68,1.04)
}
function paddedSeat(m,w,x,z,width=2.2){m.box(x,.32,z,width,.44,.85,'#b38983');m.box(x,.61,z,width,.22,.82,'#e3a9a6');m.box(x,.99,z-.36,width,.71,.24,'#d49396');for(let a of [-1,1])m.box(x+a*(width/2-.12),.72,z,.20,.30,.81,'#cb8c89');roomBlock(w,x,z,width,.9)}
function treadmill(m,w,x,z){
 m.box(x,.18,z,1.17,.26,2.3,'#4b595d');m.box(x,.32,z,1.00,.11,1.92,'#262e32');for(let i=0;i<9;i++)m.plane(x,.382,z-.79+i*.195,.94,.023,'#455258');
 for(let a of [-1,1]){m.box(x+a*.49,.19,z,.13,.28,2.28,'#9ba5a4');m.limb([x+a*.45,.30,z-.88],[x+a*.45,1.39,z-.64],.075,'#718789',8)}
 m.box(x,1.45,z-.66,1.04,.18,.49,'#53666a');m.box(x,1.56,z-.63,.44,.04,.27,'#5ea7a9');m.limb([x-.58,1.18,z-.18],[x+.58,1.18,z-.18],.055,'#a0b1ae',8);roomBlock(w,x,z,1.22,2.36)
}
function weightStation(m,w,x,z){
 m.box(x,.19,z,2.65,.25,.75,'#728685');for(let a of [-1,1]){m.box(x+a*1.18,.85,z,.12,1.55,.16,'#6a787b');m.limb([x+a*1.18,.42,z-.22],[x+a*1.18,1.5,z],.055,'#4e6266',8)}
 for(let j=0;j<2;j++){m.box(x,.66+j*.63,z,2.61,.13,.40,'#6f8487');for(let i=0;i<4;i++){const xx=x-1+i*.66,y=.86+j*.63;m.limb([xx-.18,y,z],[xx+.18,y,z],.04,'#b8c3bd',6);for(let a of [-1,1])m.box(xx+a*.19,y,z,.16,.30,.30,'#404c51')}}
 roomBlock(w,x,z,2.72,.85)
}
function wardrobeFurniture(m,w,x,z){
 m.box(x,1.22,z,2.8,2.44,.85,'#b48f6d');m.box(x,1.25,z+.44,1.30,2.28,.10,'#d6b797');m.box(x-.66,1.25,z+.51,.07,2.27,.035,'#b78f64');m.box(x+.66,1.25,z+.51,.07,2.27,.035,'#b78f64');for(let a of [-1,1])m.box(x+a*.14,1.2,z+.52,.055,.23,.08,'#826e57');roomBlock(w,x,z,2.86,.9)
}
function cityInterior(area,s){
 const r=CITY_ROOMS[area],{w:width,d:depth}=r.bounds,m=new Mesh(typeof innerWidth!=='undefined'&&innerWidth<700?.71:1),w={mesh:m,blocks:[],nodes:[],npcs:[],bounds:{...r.bounds},area,title:r.title,lights:[]};
 const gym=area==='city-gym',boutique=area==='city-boutique',accent=gym?'#5b8c90':boutique?'#b97a93':'#a8a189',floor=gym?['#d3dad5','#cbd2cf']:boutique?['#f1e5d9','#e7d6c9']:['#e1c9aa','#e9d4b7'];
 m.box(6,-.24,5,width+.35,.46,depth+.35,'#9aada1');m.box(6,.006,5,width,.07,depth,'#dfcdb6');
 for(let x=0;x<width;x++)for(let z=0;z<depth;z++)m.plane(x+.5,.046,z+.5,.985,.985,floor[gym?(x+z)%2:Math.floor((x+z)/2)%2]);
 // Solid rear wall and low side walls keep the room visible from each camera angle.
 m.box(6,1.25,.08,12,2.50,.17,'#f4e9df');m.box(6,.34,.18,12,.65,.10,accent);m.box(6,2.46,.15,12,.12,.18,accent);
 for(let x of [.08,11.92]){m.box(x,.32,5,.16,.64,10,'#ead9cb');m.box(x,.66,5,.18,.10,10,accent)}
 for(let x of [2.2,9.8])window(m,x,1.68,.19,1.65,.87);
 roomRug(m,6,9.25,2.0,1.10,accent,'#cabba4');
 w.nodes.push(N('city-exit',6,9.10,'Sair para TaquaCity','🚪','cityExit',{height:.30}));
 w.lights.push({x:3.0,y:2.4,z:3.3,r:6},{x:9.0,y:2.4,z:6.8,r:6});
 if(boutique){
  roomRug(m,6,5.45,3.1,4.3,'#efe0da','#c28f9b');
  checkout(m,w,6,1.45);w.nodes.push(N('boutique-counter',6,2.6,'Escolher e comprar vestidos','👗','cityCatalog',{height:1.7,labelX:6,labelZ:1.45}));
  clothesRail(m,w,2.25,3.9,['#248b8e','#c97593','#a48ac7','#45986d']);clothesRail(m,w,9.75,3.9,['#45986d',{color:'#ce8799',style:'wrap'},{color:'#d7ad58',style:'maxi'},'#248b8e']);
  // A single gallery/cashier action serves the collection; both fittings and wardrobe are independent.
  wallMirror(m,9.9,.34,1.55);m.box(11.05,1.10,1.43,.14,2.1,2.5,'#c4a4b5');m.box(9.75,2.15,2.45,2.45,.12,.13,'#b58d6e');for(let i=0;i<6;i++)m.box(8.72+i*.18,1.22,2.45,.19,1.85,.11,i%2?'#c6a0ae':'#d5b4bf');roomBlock(w,10.85,1.43,.45,2.5);roomBlock(w,9.18,2.45,1.3,.19);
  roomRug(m,9.85,6.55,2.1,1.7,'#e7c7d1','#b78497');wallMirror(m,9.85,5.42,1.45);roomBlock(w,9.85,5.42,1.65,.18);w.nodes.push(N('boutique-fitting',9.85,6.65,'Provador e guarda-roupa','🪞','cityWardrobe',{height:1.8,labelX:9.85,labelZ:5.42}));
  paddedSeat(m,w,2.5,7.0);roomPlant(m,w,1,8.8);roomPlant(m,w,11.0,8.8);
 }else if(gym){
  roomRug(m,6,5.5,3.1,3.8,'#79999c','#b2c4be');
  treadmill(m,w,2.1,2.85);treadmill(m,w,4.0,2.85);wallMirror(m,6,.32,2.65);
  w.nodes.push(N('gym-cardio',WORKOUTS.cardio.safe.x,WORKOUTS.cardio.safe.z,'Treino de caminhada','🏃','cityWorkout',{height:1.55,labelX:2.1,labelZ:3.6,workout:'cardio'}));
  weightStation(m,w,9.4,1.3);m.box(9.4,.37,3.45,.68,.62,1.67,'#506264');m.box(9.4,.72,3.45,.73,.16,1.62,'#738c8f');roomBlock(w,9.4,3.45,.80,1.70);
  w.nodes.push(N('gym-strength',WORKOUTS.strength.safe.x,WORKOUTS.strength.safe.z,'Treino funcional','🏋️','cityWorkout',{height:1.4,labelX:9.6,labelZ:6.75,workout:'strength'}));
  for(let i=0;i<2;i++){roomRug(m,2.4+i*7.2,6.75,1.20,2.0,'#798fba','#536e92');m.cylinder(1.55+i*7.2,.18,6.03,.16,.16,.33,'#65878b',9)}
  checkout(m,w,2.4,9.0);roomPlant(m,w,11,8.8);
 }else{
  roomRug(m,6,5.5,4.0,4.0,'#c0c6a8','#b4a284');wardrobeFurniture(m,w,9.4,1.3);w.nodes.push(N('home-wardrobe',9.4,2.8,'Guarda-roupa da Kátia','👗','cityWardrobe',{height:1.9,labelX:9.4,labelZ:1.3}));wallMirror(m,6,.3,1.55);
  // Double bed and a clear bedside approach shared with the night routine.
  w.rafaelBed=BED;
  m.box(2.5,.33,2.0,2.15,.54,3.1,'#b49173');m.box(2.5,.72,2.0,2.09,.30,3.0,'#f8ebda');m.box(2.5,.92,2.34,2.11,.12,2.15,'#b49acc');for(let a of [-.5,.5])m.box(2.5+a,.95,.91,.88,.22,.67,'#f5e2d9');m.box(2.5,1.22,.48,2.21,1.55,.17,'#b28b73');roomBlock(w,2.5,2.0,2.25,3.19);w.nodes.push(N('home-bed',BED.approach.x,BED.approach.z,'Dormir com Rafael','🌙','cityRest',{height:.38,labelX:BED.approach.x,labelZ:BED.approach.z}));
  paddedSeat(m,w,2.6,7.4,2.5);table(m,2.6,5.85,1.55,.85);roomBlock(w,2.6,5.85,1.58,.89);roomPlant(m,w,1,8.9);roomPlant(m,w,11,8.9);shelf(m,10.1,6.9,2.0);roomBlock(w,10.1,6.9,2.05,.75);
 }
 return w
}


export function makeWorld(s,area='campus',opts={}){
 if(area==='city')return finalizeWorld(makeTaquaCity());
 if(Object.hasOwn(CITY_ROOMS,area))return finalizeWorld(cityInterior(area,s));
 if(area==='campus'&&s.campus==='jardim')return finalizeWorld(cityDeparture(makeJardim(s),s));
 let m=new Mesh(typeof innerWidth!=='undefined'&&innerWidth<700?.71:1),world={mesh:m,blocks:[],nodes:[],npcs:[],bounds:campusBounds(s),area,title:'Escola de DobraCity · SP'};
 if(area!=='campus'){
 world.bounds={w:10,d:8};world.title=buildNames[area]||'Escola';let rank=roomRank(s,area),floor=rank>0?['#dfebe0','#eaf0e5']:area==='kitchen'||area==='canteen'?['#dce7d9','#e8eddf']:area==='lab'?['#d9e3e8','#e7edf0']:['#e9dfc4','#f1e5cc'];m.box(5,-.21,4,10.6,.38,8.6,'#9ba994');m.box(5,.005,4,10,.06,8,'#eadfc2');for(let i=0;i<10;i++)for(let j=0;j<8;j++)m.plane(i+.5,.045,j+.5,.97,.97,floor[(i+j)%2]);
 m.box(5,1.19,.04,10,.2+2.3,.16,'#f3edd2');m.box(5,.48,.14,10,.78,.13,'#72a9a4');m.box(.02,.85,4,.17,1.7,8,'#e4ead1');m.box(.12,.33,4,.12,.63,8,'#76a99f');m.box(9.98,.42,4,.16,.84,8,'#d6e1c8');for(let x of [1.3,3.8,6.25,8.75])window(m,x,1.65,.17,1.2,.7);m.box(5,.08,7.64,1.3,.12,.52,'#9abb93');(m.mapSurfaces??=[]).push({x:5,z:7.64,w:1.3,d:.52,y:.14,type:'rug'});world.nodes.push(N('exit',5,7.15,'Voltar ao pátio','🚪','exit',{height:.4}));({classroom,kitchen,library,lab,canteen,admin,arts,music}[area]||classroom)(m,world,s);interiorDetails(m,world,area,rank);
 world.decorSlots=SLOTS.map((slot,i)=>({...slot,i,free:!world.blocks.some(b=>Math.abs(slot.x-b.x)<b.w/2+.65&&Math.abs(slot.z-b.z)<b.d/2+.65)&&world.nodes.every(n=>Math.hypot(slot.x-n.x,slot.z-n.z)>1.3)}));
 for(let slot of world.decorSlots){if(!slot.free)continue;let item=decorFor(s,area)[slot.i],{x,z}=slot;if(item==='plant'){m.box(x,.19,z,.48,.38,.48,'#b98160');m.sphere(x,.66,z,.33,.46,.33,'#64a971',7,4);world.blocks.push(R(x,z,.5,.5))}else if(item==='shelf'){m.box(x,.58,z,.60,1.15,.58,'#bc9067');for(let j=0;j<3;j++)m.box(x,.25+j*.34,z+.30,.49,.045,.06,'#ead6b3');world.blocks.push(R(x,z,.62,.62))}else if(item==='rug'){m.plane(x,.082,z,.85,.85,'#d6a26b');m.plane(x,.089,z,.61,.61,'#74b1a1');(m.mapSurfaces??=[]).push({x,z,w:.85,d:.85,y:.09,type:'rug'})}}world.lights=[];for(let x of [2.2,5,7.8])for(let z of [2.1,5.8])world.lights.push({x,y:2.45,z,r:5.0});world.npcs=[{x:8.5,z:6.25,role:area==='kitchen'?'Merendeira':'Aluno',color:'#5caaa6',way:[[8.5,6.25],[8.5,2.8],[6.5,6.8]]}];if(area==='kitchen'&&s.staff?.includes('kitchen'))world.npcs.push({x:5.2,z:2.5,role:'Merendeira',color:'#de9c7c',way:[[5.2,2.5],[4.3,3.4],[6.0,3.5]]});if(area==='classroom'&&s.staff?.includes('teaching'))world.npcs.push({x:7.7,z:1.7,role:'Professora',color:'#ae91ca',way:[[7.7,1.7],[8.4,4.5],[7.1,6.4]]});return finalizeWorld(world)
 }
 const width=world.bounds.w;m.box(width/2,-.37,16,width+1,.70,33,'#759c6c');m.box(width/2,-.03,16,width+.92,.13,32.92,'#aacc83');lawn(m,width,32);
 paving(m,10,10,4.1,20.1);paving(m,10,10,20,3.2);paving(m,10,8.7,6,6.7,'plaza');fence(m,width/2,16,width+.2,32.2);
 dobradaSchool(m,world);
 // Landscaped entrance garden and morning meeting space, adjacent to (not over) the gate.
 paving(m,10.5,6.05,8.8,.77);
 m.ellipse(10,.130,9.1,1.68,1.50,'#d2bc9f',32);
 m.ellipse(10,.136,9.1,1.42,1.27,'#ead9b9',32);(m.mapSurfaces??=[]).push({x:10,z:9.1,w:3.36,d:3,y:.136,type:'plaza'});
 flag(m,14.2,5.4);world.blocks.push(R(14.2,5.4,.48,.48));fountain(m,10,9.1);world.blocks.push(R(10,9.1,1.85,1.85));bench(m,14.6,11.85);world.blocks.push(R(14.6,11.85,1.5,.55));cooperative(m,12.8,7.0);world.blocks.push(R(12.8,7,1.85,1.5));world.nodes.push(N('recycle',12.8,8.37,'Cooperativa','♻️','recycle',{labelX:12.8,labelZ:7.2,height:1.9}));
 papers(m,8.0,14.5);plastics(m,13.1,10.6);if(ingredientSource(s)==='supplies')for(let i=0;i<3;i++)crate(m,8.1+i*.52,6.7,.24,'#c9ab72');world.nodes.push(N('paper',8.0,15.42,'Papel','📦','collect',{item:'paper',height:1.25,labelZ:14.5}),N('plastic',13.1,11.48,'Plástico','♻️','collect',{item:'plastic',height:1.25,labelZ:10.6}));if(ingredientSource(s)==='supplies')world.nodes.push(N('supplies',8.6,7.48,'Receber ingredientes','🥕','collect',{item:'food',height:1.1,labelZ:6.7}));
 for(let u of UPGRADES){let built=s.built.includes(u.id);plot(m,u,built);if(u.id==='library'){paving(m,u.x,u.z+u.d/2+1.08,2.25,2.25)}if(u.id==='lab'){paving(m,u.x,21.75,4.0,3.4,'plaza');paving(m,25.15,22.0,3.9,1.8);paving(m,u.x,23.1,2.75,1.6)}if(!built){world.nodes.push(N(u.id,u.x,u.z+u.d/2+.65,u.name,'🔒','build',{cost:u.cost,height:.65,labelX:u.x,labelZ:u.z}))}else if(u.id==='garden'){world.blocks.push(R(u.x,u.z,2.98,u.d-.45));world.nodes.push(N(u.id,u.x,u.z+u.d/2+.4,'Colher horta','🌱','collect',{item:'food',height:1.05,labelX:u.x,labelZ:u.z}))}
 else if(u.id==='court'){world.nodes.push(N(u.id,u.x,u.z,'Atividade esportiva','🏀','lesson',{height:.4,bonus:10}))}
 else{world.blocks.push(R(u.x,u.z,u.w-.06,u.d-.06));world.nodes.push(N(u.id,u.x,u.id==='lab'?23.1:u.z+u.d/2+1.03,u.name,u.icon,'enter',{area:u.id,height:2.65,labelX:u.x,labelZ:u.z}))}}
 const trees=[[1.1,1.1,1.1],[18.8,1.25,1.12],[1.2,14.1,1.07],[19,10,1],[1.2,19,1.15],[18.7,19.0,1.12],[1.3,10.5,.82],[12.8,19.1,.78]];for(let [x,z,k] of trees){tree(m,x,z,k);world.blocks.push(R(x,z,.5*k,.5*k))}
 // Library forecourt: open sightline and a continuous route from the door to the avenue.
 // Move seating and planting to the edge instead of stacking tall props on the crossing.
 raisedBed(m,world,1.45,7.9,1.35,.65,1);
 raisedBed(m,world,16.4,12.4,5.1,.75,2);
 paving(m,1.85,12.25,2.3,1.35,'plaza');bench(m,1.85,12.25);world.blocks.push(R(1.85,12.25,1.5,.55));
 // A single sheltered seating area remains in the separate southern plaza; the public noticeboard is near administration.
 pathLamp(m,world,6.9,12.5);pathLamp(m,world,12.4,12.7);pathLamp(m,world,6.6,7.0);pathLamp(m,world,12.35,18.0);
 raisedBed(m,world,1.55,3.0,1.55,.78);
 raisedBed(m,world,18.45,7.2,1.3,.75,2);

 // A continuous campus with a service district and a southern recreation area.
 paving(m,27.5,10,17,3.2);paving(m,27.5,20.5,3.4,21);paving(m,18,24,35.2,3.5);paving(m,10,25.8,4.1,12);// Open forecourt: no oversized opaque roof or columns over the interaction point.
 paving(m,4.2,22.05,s.built.includes('canteen')?2.45:1.75,2.55);
 building(m,25,4.2,6,4.2,2.5,'#e0b77f');world.blocks.push(R(25,4.2,6.2,4.3));world.nodes.push(N('admin',25,7.1,'Secretaria','📋','enter',{area:'admin',height:2.45,labelX:25,labelZ:5.2,minLevel:4}));
 building(m,32,5,5.1,4,2.3,'#78acaf');world.blocks.push(R(32,5,5.3,4.2));world.nodes.push(N('workshop',32,7.65,'Oficina de manutenção','🔧','lesson',{height:2.35,labelX:32,labelZ:5.8,bonus:18,minLevel:6}));
 for(let i=0;i<4;i++){m.box(22.6+i*.38,.2,13.9,1.0,.24,.34,'#b48150');m.box(22.6+i*.38,.46,14.1,1.0,.19,.34,'#dbb37e')}
 world.nodes.push(N('woodstock',23.5,14.7,'Madeira reutilizável','🪵','collect',{item:'wood',height:1.1}));
 for(let i=0;i<5;i++){m.box(31.2+i*.36,.35,13.9,.27,.58,.62,'#91a4a3');m.box(31.2+i*.36,.65,13.9,.31,.1,.67,'#c5d2c5')}
 world.nodes.push(N('metalstock',32.1,14.7,'Metal reutilizável','🔩','collect',{item:'metal',height:1.1}));
 paving(m,18,27.7,8,5.2,'plaza');pergola(m,world,21,27.4,2.7,2.15);fountain(m,18,27.8);world.blocks.push(R(18,27.8,1.85,1.85));world.romanceBench=LOVE_BENCH;world.rafaelBenchOccupied=onBench(s.minutes)||!!opts.rafaelBenchHold;if(!opts.coupleArt||!world.rafaelBenchOccupied)bench(m,LOVE_BENCH.x,LOVE_BENCH.z,LOVE_BENCH.width);else shadow(m,LOVE_BENCH.x,LOVE_BENCH.z,1.15,.3);bench(m,21,27.5);world.blocks.push(R(LOVE_BENCH.x,LOVE_BENCH.z,LOVE_BENCH.width,.55),R(21,27.5,1.5,.55));if(world.rafaelBenchOccupied)world.nodes.push(N('rafael',15.2,28.55,'Rafael','❤️','romance',{height:1.95,labelX:LOVE_BENCH.rafael.x,labelZ:LOVE_BENCH.rafael.z}));world.nodes.push(N('rest',18,25.9,'Praça de convivência','🌳','lesson',{height:.5,bonus:8,minLevel:3}));
 playground(m,world,32.5,27.9);paving(m,32.5,25.8,1.3,.66);world.nodes.push(N('sports',32.5,25.65,'Parquinho infantil','🛝','lesson',{height:.6,bonus:14,minLevel:5}));
 building(m,5,27,5.8,3.8,2.3,'#d499a7');world.blocks.push(R(5,27,5.9,3.9));world.nodes.push(N('community',5,29.5,'Centro de atividades','🎨','lesson',{height:2.3,labelX:5,labelZ:28,bonus:22,minLevel:8}));
 for(let [x,z] of [[21,1.5],[34.7,1.5],[34.5,17],[20.8,12.2],[2,22],[2,30.3],[10,30.5],[13,21.1],[23.5,29.9],[34.2,30.5]]){tree(m,x,z,.85);world.blocks.push(R(x,z,.6,.6))}
 for(let i=0;i<5;i++){flowers(m,14+i*.7,22,i);flowers(m,29+i*.7,18.5,i+1)}
 raisedBed(m,world,16.7,30.75,3.6,.75,1);raisedBed(m,world,19.1,21.8,2.1,.55,0);
 pathLamp(m,world,14.1,25.8);pathLamp(m,world,22.15,25.8);pathLamp(m,world,25.3,11.9);pathLamp(m,world,29.5,21.5);pathLamp(m,world,30.0,25.8);pathLamp(m,world,6.55,21.6);world.lights.push({x:10.6,y:1.8,z:4.45,r:5.8},{x:25,y:1.9,z:6.45,r:5.4},{x:32,y:1.8,z:7.2,r:5.2});
 noticeboard(m,world,23.1,7.6);
 bench(m,23.3,12.1);world.blocks.push(R(23.3,12.1,1.5,.55));flag(m,24,8.3);
 if(roomRank(s,'campus')>0){raisedBed(m,world,29.8,1.55,2.1,.7,2);pathLamp(m,world,20.1,25.9)}
 if(ingredientSource(s)==='supplies')world.blocks.push(R(8.62,6.7,1.52,.52));world.blocks.push(R(8,14.5,.95,.75),R(13.1,10.6,1.10,.8),R(23.2,14.0,2.1,.5),R(31.9,13.9,1.72,.68));expandedSector(m,world,s);return finalizeWorld(cityDeparture(world,s))
}
export function character(m,x,z,angle,t,walking,opts={}){let main=opts.main??false,scale=opts.scale||1,shirt=opts.color||'#edb550',skin=opts.skin||'#ddad86',hair=opts.hair||'#634331';let bob=walking?Math.abs(Math.sin(t*7))*0.055:Math.sin(t*2)*.01,stride=walking?Math.sin(t*7)*.20:0;const p=(a,b,c)=>[x+(a*Math.cos(angle)+c*Math.sin(angle))*scale,(b+bob)*scale,z+(-a*Math.sin(angle)+c*Math.cos(angle))*scale];let B=(a,b,c,w,h,d,col)=>m.box(...p(a,b,c),w*scale,h*scale,d*scale,col,angle);let S=(a,b,c,rx,ry,rz,col)=>m.sphere(...p(a,b,c),rx*scale,ry*scale,rz*scale,col,9,6);let L=(a,b,r,col)=>m.limb(p(...a),p(...b),r*scale,col,8);
 m.ellipse(x,.07,z,.36*scale,.26*scale,'#789d67');for(let side of [-1,1]){L([side*.125,.66,0],[side*.15,.18,side*stride],.10,'#365e73');S(side*.15,.13,side*stride+.085,.13,.09,.18,'#253e44')}
 S(0,.80,0,.31,.35,.22,shirt);B(0,1.01,.185,.23,.1,.05,'#fff2d6');B(0,.87,.207,.12,.09,.035,'#f5eee0');for(let side of [-1,1]){L([side*.25,.99,0],[side*.35,.68,-side*stride*.60],.07,skin);S(side*.35,.67,-side*stride*.60,.082,.083,.08,skin)}
 S(0,1.28,-.02,.29,.31,.26,hair);if(main){S(-.19,1.20,-.06,.13,.32,.17,hair);S(.20,1.19,-.07,.13,.30,.16,hair)}S(0,1.29,.08,.247,.26,.232,skin);S(-.07,1.49,.045,.245,.12,.208,hair);S(-.19,1.38,.13,.09,.17,.13,hair);for(let side of [-1,1]){S(side*.24,1.26,.06,.072,.09,.072,skin);S(side*.091,1.30,.284,.026,.036,.02,'#42362f');S(side*.083,1.312,.30,.010,.011,.007,'#fff6df');if(main)S(side*.246,1.20,.105,.027,.03,.027,'#f8d77b')}S(0,1.245,.303,.039,.036,.035,skin);S(0,opts.mood<35?1.157:1.17,.286,.057,.018,.02,'#b16c5b');if(opts.mood>=70){S(-.042,1.188,.284,.016,.016,.014,'#b16c5b');S(.042,1.188,.284,.016,.016,.014,'#b16c5b')}if(main&&opts.carry){B(.36,.72,.16,.27,.36,.30,'#dabb83');B(.36,.72,.32,.055,.36,.025,'#f6df9c')}
}


// Compact sleeping pose, drawn in world coordinates (no billboard clipping through the bed).
export function sleepingRafael(m,bed,t=0){
 const {x,z}=bed.head, lift=Math.sin(t*1.85)*.012;
 m.sphere(x,1.06,z+.76,.43,.19+lift,.67,'#8291bd',10,7);
 m.sphere(x,1.17,z,.245,.19,.29,'#dfa978',11,7);
 m.sphere(x,1.18,z-.13,.255,.205,.22,'#392d2b',11,7);
 m.sphere(x,1.16,z+.14,.22,.145,.18,'#3a2b29',11,7);
 m.sphere(x,1.29,z+.075,.19,.09,.17,'#e5ad7b',10,5);
 for(const side of [-1,1]){m.sphere(x+side*.22,1.17,z+.01,.055,.075,.075,'#cb9468',7,5);m.limb([x+side*.06,1.347,z-.01],[x+side*.15,1.342,z-.018],.012,'#543938',5)}
 m.sphere(x,1.363,z+.065,.045,.036,.05,'#c88963',7,5);
 m.box(x,1.09+lift,z+.55,.72,.13,.27,'#8e9bc9');
 m.sphere(x,1.04+lift,z+1.45,.48,.21,1.05,'#b49acc',12,7);
 m.box(x,1.145+lift,z+.53,.89,.07,.15,'#d8c7e7');
}
