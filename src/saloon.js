import * as THREE from 'three';
import { Parts, PI } from './geometry.js';
import { fitCushion } from './upholstery.js';
import { seatedPassenger } from './passenger.js';

export const EXIT_Z=.64;
export const EXIT_WIDTH=1.30;
export const FRONT_Z=-4.88;
export const FRONT_WIDTH=1.36;
export const REAR_STEP=.188;

function rubberTread(p,m,x,y,z,width,length) {
  p.box(m.rubber,x,y-.031,z,width,.061,length);
  p.box(m.yellow,x-width*.5+.025,y+.005,z,.048,.012,length-.012);
  for(let i=1;i<=3;i++)p.box(m.dark,x-width*.5+.07+i*.037,y+.004,z,.012,.009,length-.04);
}

export function passengerDeck(p,m) {
  const leftWall=-1.245,well=-.624,rightWall=1.245;
  p.box(m.floor,(well+rightWall)/2,-.051,0,rightWall-well,.103,11.22);
  const frontA=FRONT_Z-FRONT_WIDTH/2,frontB=FRONT_Z+FRONT_WIDTH/2;
  const midA=EXIT_Z-EXIT_WIDTH/2,midB=EXIT_Z+EXIT_WIDTH/2;
  for(const [a,b] of [[-5.61,frontA],[frontB,midA],[midB,5.61]]) {
    p.box(m.floor,(leftWall+well)/2,-.051,(a+b)/2,well-leftWall,.103,b-a);
  }
  p.box(m.black,.145,-.226,0,1.52,.318,10.58);
  for(const [z,w] of [[FRONT_Z,FRONT_WIDTH],[EXIT_Z,EXIT_WIDTH]]) {
    rubberTread(p,m,-1.10,-.397,z,.31,w-.016);
    rubberTread(p,m,-.785,-.197,z,.32,w-.016);
    p.box(m.alloy,-.945,-.309,z,.018,.171,w-.022);
    p.box(m.alloy,well+.003,-.119,z,.018,.171,w-.022);
    p.box(m.yellow,well+.026,.007,z,.048,.013,w-.018);
    for(const end of [-1,1]) {
      p.box(m.dark,-.943,-.170,z+end*w*.5,.61,.46,.034);
      p.box(m.warmTube,-1.089,-.282,z+end*(w*.5-.020),.107,.035,.008);
    }
  }
  p.box(m.floor,0,REAR_STEP/2,3.87,2.45,REAR_STEP,3.49);
  p.box(m.dark,0,REAR_STEP*.47,2.122,2.42,REAR_STEP-.018,.022);
  p.box(m.yellow,0,REAR_STEP+.005,2.155,2.41,.012,.049);
  for(const s of [-1,1]){
    for(const z of [-3.55,3.42])p.rounded(m.dark,s*1.033,.112,z,.411,.283,1.30,.123);
  }
}

function row(p,m,s,z,count,level) {
  const pitch=.428,width=count*pitch,x=s*(1.193-width/2),base=level+.458;
  p.box(m.dark,x,level+.224,z,.129,.436,.171);
  p.rounded(m.alloy,x,level+.019,z,.228,.039,.263,.015);
  for(const side of [-1,1])p.rod(m.dark,[x+side*.081,level+.036,z-.088],[x+side*.081,level+.046,z-.088],.013,6);
  p.rounded(m.alloy,x,level+.397,z,width+.022,.057,.379,.023);
  for(let j=0;j<count;j++) {
    const at=x+(j-(count-1)/2)*pitch;
    p.rounded(m.seatShell,at,base+.304,z+.212,pitch-.012,.664,.083,.040,.075);
    fitCushion(p,m,at,base,z,pitch-.024,.449,.122);
    fitCushion(p,m,at,base+.305,z+.156,pitch-.039,.596,.105,0,true);
    // An open, molded handle on each seat back replaces the carriage-length grab rails.
    p.pipe(m.handhold,[[at-.146,base+.559,z+.231],[at-.146,base+.667,z+.245],
      [at-.108,base+.698,z+.253],[at+.108,base+.698,z+.253],
      [at+.146,base+.667,z+.245],[at+.146,base+.559,z+.231]],.019,24);
    p.box(m.dark,at,base+.373,z+.259,.176,.012,.008,.075);
  }
}

function bell(p,m,x,y,z) {
  const s=Math.sign(x);
  p.rounded(m.ivory,x,y,z,.067,.119,.084,.019);
  p.rounded(m.red,x-s*.031,y,z,.023,.059,.058,.010);
  p.box(m.led,x-s*.045,y+.030,z,.006,.010,.038);
}

function vestibule(p,m,signs) {
  const poles=[[-.698,-4.026],[-.693,-.19],[-.707,1.485],[1.115,1.23]];
  for(const [x,z] of poles) {
    p.rod(m.handhold,[x,.035,z],[x,2.188,z],.021,12);
    p.rod(m.alloy,[x,.012,z],[x,.048,z],.046,12);
    p.rod(m.alloy,[x,2.161,z],[x,2.208,z],.038,12);
    bell(p,m,x,1.16,z);
  }
  // The flip-up cushions stay against the wall in the wheelchair bay.
  for(const z of [.18,.68]) {
    p.rounded(m.seatShell,1.171,.676,z,.094,.539,.439,.039);
    p.rounded(m.jade,1.103,.692,z,.107,.463,.416,.049,0,0,-.071);
    p.rod(m.alloy,[1.115,.458,z-.19],[1.115,.458,z+.19],.021,10);
  }
  p.pipe(m.handhold,[[1.178,1.07,-.24],[1.094,1.07,-.20],[1.082,1.07,-.07],
    [1.082,1.07,.93],[1.13,1.07,1.02],[1.177,1.07,1.02]],.023,19);
  p.box(m.enamel,1.182,1.35,-.31,.056,.75,.206);
  p.plane(signs.accessible,1.150,1.53,-.31,.134,.154,-PI/2);
  for(const s of [-1,1]) {
    for(const [a,b] of s<0?[[-3.91,-.28],[1.56,5.24]]:[[-3.88,-.53],[1.52,5.24]]) {
      p.rod(m.bellCord,[s*1.15,1.51,a],[s*1.15,1.51,b],.006,7);
      for(const z of [a,b])p.rod(m.alloy,[s*1.15,1.51,z],[s*1.213,1.51,z],.012,8);
    }
  }
}

function roof(p,m,signs) {
  p.rounded(m.paint,0,2.273,0,2.52,.108,11.36,.047);
  for(let i=0;i<9;i++){
    const z=-4.99+i*1.246;
    p.box(m.ceiling,0,2.207,z,2.40,.042,1.235);
  }
  for(const z of [-4.54,-1.88,.88,3.66]) {
    p.rounded(m.ivory,.043,2.169,z,.66,.045,.44,.022);
    for(let k=0;k<9;k++)p.box(m.dark,.044,2.142,z-.146+k*.037,.465,.007,.015);
  }
  for(const s of [-1,1]) {
    p.rounded(m.ceiling,s*1.126,2.107,0,.218,.192,11.06,.071,0,0,s*.12);
    for(const z of [-4.02,-1.01,1.89,4.67]) {
      const at=z+(s>0?.20:0);
      p.rounded(m.alloy,s*.67,2.155,at,.182,.060,.91,.029);
      p.rounded(z===1.89&&s<0?m.warmTube:m.tube,s*.67,2.127,at,.132,.035,.797,.016);
      for(const end of [-1,1])p.box(m.ivory,s*.67,2.137,at+end*.426,.151,.043,.054);
    }
    for(const [i,z] of [-3.13,2.72].entries()){
      const x=s*1.177;
      p.box(m.alloy,x,2.038,z,.022,.194,.63);
      p.plane(signs.ads[i],x-s*.013,2.038,z,.606,.176,-s*PI/2);
    }
  }
}

export function makeSaloon(parent,p,m,signs) {
  passengerDeck(p,m);roof(p,m,signs);vestibule(p,m,signs);
  for(const z of [-3.34,-2.46,-1.58])row(p,m,-1,z,1,0);
  for(const z of [-3.38,-2.51,-1.64,-.79])row(p,m,1,z,2,0);
  for(const s of [-1,1]){
    for(const z of [2.38,3.20,4.02,4.98])row(p,m,s,z,2,REAR_STEP);
  }
  p.rounded(m.enamel,0,.497,5.384,2.35,.59,.38,.069);
  p.box(m.damp,0,.802,5.39,2.25,.026,.32);
  const passenger=seatedPassenger(parent,m);
  const straps=[];
  p.pipe(m.handhold,[[-.693,2.03,-.19],[-.537,2.03,-.19],[-.459,2.03,-.143],[-.436,2.03,-.045]],.019,12);
  p.rod(m.handhold,[-.436,2.03,-.045],[-.436,2.03,1.336],.019,12);
  p.pipe(m.handhold,[[-.436,2.03,1.336],[-.459,2.03,1.438],[-.537,2.03,1.485],[-.707,2.03,1.485]],.019,12);
  for(const z of [.12,1.15]){
    const strap=new THREE.Group();strap.name='Exit hand strap';strap.position.set(-.436,2.021,z);
    const parts=new Parts(strap);
    parts.box(m.strap,0,-.066,0,.026,.136,.009);
    parts.box(m.alloy,0,-.114,0,.036,.023,.019);
    parts.pipe(m.ivory,[[0,-.125,0],[-.020,-.139,0],[-.075,-.226,0],[-.067,-.247,0],
      [.067,-.247,0],[.075,-.226,0],[.020,-.139,0],[0,-.125,0]],.011,22);
    parts.finish();parent.add(strap);straps.push(strap);
  }
  return (movement,time)=>{
    passenger(movement,time);
    straps.forEach((strap,i)=>strap.rotation.set(movement.strapPitch*(1+i*.028),.18+i*.29,movement.strapRoll,'ZXY'));
  };
}
