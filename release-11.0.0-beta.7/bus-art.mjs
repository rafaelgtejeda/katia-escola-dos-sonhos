import {Mesh} from './engine.mjs';
import {BUS} from './transit.mjs';
// Original rounded cartoon minibus. World geometry provides all camera angles,
// actual depth and the same lighting as the campus; no image billboards or pop-in.
const pale='#a7d98c',green='#75b876',deep='#4d8d64',cream='#edf3d7',glass='#417681',glint='#b2d4d3',rubber='#303e43',chrome='#bdc9be',amber='#f7bf63';
const cache=new Map();
function makeBody(quality){
 const m=new Mesh(quality),B=(x,y,z,w,h,d,c)=>m.box(x,y,z,w,h,d,c);
 // Rounded silhouette via layered, bevelled ends and soft roof corners.
 B(0,.65,0,4.12,.57,1.47,deep); B(-.32,1.07,0,3.48,.34,1.48,pale);
 B(-.16,2.37,0,4.03,.39,1.55,cream);B(-.16,2.58,0,3.83,.16,1.42,pale);
 B(0,2.67,0,2.6,.07,1.16,'#cce9a9');B(-.60,2.74,0,.85,.10,.72,'#e3eed6');
 for(const x of [-1.98,1.98])for(const z of [-.63,.63])m.sphere(x,2.41,z,.19,.19,.17,pale,8,5);
 for(const x of [-1.97,1.97])for(const z of [-.64,.64])m.sphere(x,.78,z,.20,.25,.15,green,8,5);
 // Outer panels and framed panoramic windows. Leave a real gap for the front door.
 for(const side of [-1,1]){
  const z=side*.755;
  B(-.68,1.20,z,2.76,.36,.09,pale);B(-.68,.95,z,2.76,.13,.105,cream);
  for(const x of [-1.55,-.70,.15]){
   B(x,1.88,z,.80,.78,.095,deep);B(x,1.91,z+side*.056,.69,.66,.028,glass);
   B(x-.20,2.10,z+side*.074,.19,.045,.018,glint);B(x+.29,1.88,z+side*.071,.022,.58,.025,'#6c9ba1');
  }
  B(-.68,2.29,z,2.78,.10,.08,green);B(-1.98,1.80,z,.14,1.10,.10,pale);B(.63,1.84,z,.13,1.08,.10,pale);
  B(-.68,.55,z,2.8,.09,.07,deep);
  if(side===1){B(1.18,1.23,z,.92,.34,.09,pale);B(1.18,1.89,z,.92,.78,.095,deep);B(1.18,1.91,z+side*.055,.78,.65,.025,glass);B(1.01,2.11,z+side*.074,.23,.045,.018,glint);B(1.75,1.2,z,.25,.84,.09,pale)}
  B(1.80,1.85,z,.13,1.10,.10,green);
  B(-1.83,.78,z+side*.054,.20,.12,.035,amber);B(1.82,.78,z+side*.054,.19,.12,.035,amber);
 }
 // Front: curved light-green nose, windscreen, headlights and smiling grille.
 B(2.03,1.22,0,.25,.84,1.46,pale);B(2.09,1.92,0,.16,.84,1.43,deep);B(2.185,1.94,0,.037,.69,1.29,glass);
 B(2.21,2.16,-.35,.035,.051,.39,glint);B(2.213,1.94,0,.033,.67,.028,'#90b2b2');
 B(2.10,2.40,0,.14,.18,1.20,cream);B(2.185,2.40,0,.025,.125,.84,'#527e67');B(2.203,2.40,0,.020,.046,.65,'#e2f1cb');
 B(2.13,.66,0,.23,.17,1.52,chrome);B(2.26,.93,0,.035,.25,.65,deep);
 for(let i=0;i<3;i++)B(2.285,.86+i*.062,0,.022,.018,.46,'#c5dbc3');
 for(const z of [-.52,.52]){B(2.185,1.05,z,.075,.25,.29,cream);B(2.229,1.05,z,.025,.18,.23,'#fff6bd');m.limb([1.85,1.88,z*1.45],[1.91,1.88,z*1.90],.034,deep,5);B(1.94,1.88,z*1.94,.17,.31,.11,deep)}
 // Rear window, bumper, tail lights and number plate.
 B(-2.06,1.39,0,.18,1.25,1.44,pale);B(-2.166,1.93,0,.027,.67,1.20,glass);B(-2.186,2.13,.32,.022,.044,.30,glint);B(-2.16,.65,0,.17,.18,1.49,chrome);B(-2.26,.99,0,.024,.15,.39,cream);
 for(const z of [-.54,.54]){B(-2.17,1.08,z,.05,.28,.20,'#a85e59');B(-2.204,1.21,z,.021,.08,.14,amber)}
 // Entry cavity, two visible steps and inner partition. Door side is truly open.
 B(1.18,.45,-.56,.91,.12,.50,'#6d8378');B(1.18,.60,-.34,.89,.16,.40,'#a1b3a2');B(1.18,1.17,.14,.89,1.18,.13,'#365958');
 B(.73,1.48,-.72,.06,1.72,.065,deep);B(1.63,1.48,-.72,.06,1.72,.065,deep);B(1.18,2.30,-.75,.96,.13,.08,green);
 m.limb([.77,.64,-.53],[.77,1.73,-.54],.026,'#e3c987',5);
 // Wheel housings and front/rear axles.
 for(const x of [-1.25,1.27])for(const z of [-.71,.71])B(x,.63,z,.86,.38,.085,deep);
 return m;
}
function body(quality){const k=Math.round(quality*10)/10;if(!cache.has(k))cache.set(k,makeBody(k));return cache.get(k)}
function transformed(out,m,x,z,yaw){const c=Math.cos(yaw),s=Math.sin(yaw),a=out.data,b=m.data;for(let i=0;i<b.length;i+=9)a.push(x+b[i]*c+b[i+2]*s,b[i+1],z-b[i]*s+b[i+2]*c,b[i+3]*c+b[i+5]*s,b[i+4],-b[i+3]*s+b[i+5]*c,b[i+6],b[i+7],b[i+8]);}
const movingParts=new Mesh();
export function drawBus(out,frame,quality=1){
 if(!frame?.vehicleVisible)return out;
 const {bus,heading,door,wheel,braking}=frame;
 transformed(out,body(quality),bus.x,bus.z,heading);
 const m=movingParts.clear(quality);m.ellipse(0,.075,0,2.22,.78,'#54685b',16);
 for(const x of [-1.25,1.27])for(const side of [-1,1]){
  const z=side*.75,face=side*.915;
  m.limb([x,.41,z-side*.12],[x,.41,z+side*.14],BUS.wheelRadius,rubber,12);
  // Flat wheel faces and five rolling spokes.
  m.limb([x,.41,face-side*.027],[x,.41,face],.225,'#8d9e96',10);m.limb([x,.41,face],[x,.41,face+side*.022],.073,cream,8);
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5+wheel*side; m.limb([x+.075*Math.cos(a),.41+.075*Math.sin(a),face+side*.024],[x+.18*Math.cos(a),.41+.18*Math.sin(a),face+side*.024],.025,'#d5dfcc',4)}
 }
 // Sliding two-leaf doors: open sideways without crossing Kátia's boarding lane.
 for(const side of [-1,1]){const x=BUS.doorX+side*(.21+door*.43),z=-.782-door*.025;
  m.box(x,1.41,z,.42,1.72,.066,deep);m.box(x,1.78,z-.045,.34,.81,.024,glass);m.box(x,.78,z-.046,.35,.36,.023,pale);m.box(x+side*.10,1.27,z-.048,.026,.14,.024,cream);
 }
 if(braking)for(const z of [-.54,.54])m.box(-2.223,1.07,z,.022,.15,.14,'#ff8572');
 transformed(out,m,bus.x,bus.z,heading);return out;
}
