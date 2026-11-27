import * as THREE from 'three';
import { PI } from './geometry.js';

const ball=new THREE.SphereGeometry(1,20,13);
const nose=(x,y)=>-5.96+.35*Math.pow(Math.abs(x)/1.27,3.4)+.118*Math.max(0,y-.77);

function skin(p,m,y0,y1,width,offset=0) {
  const pos=[],uv=[],idx=[];
  for(let i=0;i<=24;i++){
    const u=i/24,x=(u-.5)*width;
    pos.push(x,y0,nose(x,y0)+offset,x,y1,nose(x,y1)+offset);uv.push(u,0,u,1);
    if(i){const j=i*2;idx.push(j-2,j-1,j,j,j-1,j+1);}
  }
  const g=new THREE.BufferGeometry();g.setIndex(idx);
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  p.add(m,g,0,0,0);g.dispose();
}

export function frontBody(p,m,signs) {
  skin(p,m.paint,-.28,.813,2.55);
  skin(p,m.green,.388,.570,2.55,-.003);
  skin(p,m.yellow,.585,.610,2.55,-.004);
  skin(p,m.dark,-.405,-.264,2.55,-.016);
  skin(p,m.rubber,.792,.856,2.52,-.003);
  skin(p,m.glass,.846,1.978,2.425);
  skin(p,m.black,1.972,2.190,2.51,-.012);
  skin(p,m.paint,2.182,2.277,2.52);
  for(const s of [-1,1]){
    const x=s*1.198;
    p.pipe(m.paint,[[x,.75,nose(x,.75)],[s*1.218,1.30,nose(x,1.3)],[s*1.195,2.07,nose(x,2.07)]],.066,15);
    p.rod(m.rubber,[s*1.14,.83,nose(x,.83)-.019],[s*1.14,1.99,nose(x,1.99)-.019],.017,9);
    const lx=s*.94,z=nose(lx,.17);
    const turn=-s*.20;
    p.rounded(m.dark,lx,.147,z-.017,.486,.188,.078,.049,0,turn);
    p.rounded(m.alloy,lx,.152,z-.062,.432,.141,.026,.012,0,turn);
    for(const d of [-.09,.045]){
      const xx=lx+s*d,zz=nose(xx,.15)-.091;
      p.add(m.metal,ball,xx,.154,zz+.024,.075,.058,.029);
      p.add(m.white,ball,xx,.154,zz-.002,.046,.037,.012);
      p.box(m.alloy,xx,.109,zz,.111,.009,.017,0,turn);
    }
    p.rounded(s<0?m.turnLeft:m.turnRight,s*1.145,.164,nose(1.145,.164)-.072,.068,.104,.031,.014,0,-s*.45);
    p.box(m.rubber,s*.73,-.038,nose(.73,-.038)-.004,.155,.029,.018);
    p.rounded(m.enamel,s*1.23,1.995,-5.51,.14,.44,.34,.061,-.15);
  }
  p.rod(m.rubber,[.025,.847,nose(0,.847)],[.025,1.97,nose(0,1.97)],.012,8);
  p.rounded(m.rubber,0,.056,-5.969,.737,.162,.054,.026);
  for(let i=0;i<5;i++)p.box(m.dark,0,.002+i*.027,-6.002,.645,.009,.011);
  p.rounded(m.dark,0,-.162,-5.964,.437,.171,.041,.018);
  p.plane(signs.plate,0,-.161,-5.989,.41,.146,PI);
  p.plane(signs.headsign,0,2.078,nose(0,2.078)-.028,1.55,.195,PI);
  p.box(m.paint,0,2.249,-5.59,2.29,.058,.51);
  for(const s of [-1,1])p.box(m.warmTube,s*.91,2.20,nose(.91,2.20)-.023,.11,.02,.023);
}

export function shellStripe(p,m,s,a,b) {
  const pos=[],uv=[],idx=[];
  for(let i=0;i<=12;i++){
    const z=a+(b-a)*i/12;
    const y=.33+.174*Math.tanh((z-2.5)*.78);
    pos.push(s*1.31,y,z,s*1.31,y+.061,z);uv.push(i/12,0,i/12,1);
    if(i){const j=i*2;if(s===1)idx.push(j-2,j-1,j,j,j-1,j+1);else idx.push(j-2,j,j-1,j,j+1,j-1);}
  }
  const g=new THREE.BufferGeometry();g.setIndex(idx);
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();p.add(m.pinstripe,g,0,0,0);g.dispose();
}

export function driver(parent,p,m) {
  const body=(mat,x,y,z,w,h,d,rx=0,rz=0)=>p.add(mat,ball,x,y,z,w,h,d,rx,0,rz);
  body(m.uniform,.68,.744,-4.55,.214,.339,.136,-.09);
  body(m.uniform,.68,.93,-4.57,.248,.137,.13,-.08);
  p.box(m.ivory,.68,1.041,-4.58,.150,.044,.109,-.12);
  body(m.skin,.68,1.088,-4.58,.077,.089,.074);
  body(m.skin,.68,1.209,-4.60,.099,.142,.100,-.09);
  body(m.hair,.68,1.254,-4.579,.103,.099,.092);
  body(m.skin,.68,1.201,-4.692,.031,.042,.036);
  body(m.uniform,.68,1.328,-4.61,.122,.050,.123,-.09);
  body(m.hair,.68,1.300,-4.688,.112,.014,.096,-.10);
  const sleeve=new THREE.CylinderGeometry(1,1,1,12),up=new THREE.Vector3(0,1,0);
  const fore=new THREE.Vector3(),elbow=new THREE.Vector3(),delta=new THREE.Vector3(),bend=new THREE.Vector3();
  const arms=[];
  for(const s of [-1,1]){
    body(m.uniform,.68+s*.113,.486,-4.75,.099,.082,.24);
    const upper=new THREE.Mesh(sleeve,m.uniform),lower=new THREE.Mesh(sleeve,m.uniform);
    const cuff=new THREE.Mesh(ball,m.uniform),palm=new THREE.Mesh(ball,m.skin);
    cuff.scale.set(.062,.062,.063);palm.scale.set(.040,.036,.049);
    parent.add(upper,lower,cuff,palm);
    arms.push({s,shoulder:new THREE.Vector3(.68+s*.176,.945,-4.58),upper,lower,cuff,palm});
  }
  function placeSleeve(obj,a,b,r){
    delta.subVectors(b,a);
    obj.position.copy(a).addScaledVector(delta,.5);
    obj.scale.set(r,delta.length(),r);
    obj.quaternion.setFromUnitVectors(up,delta.normalize());
  }
  function steer(angle) {
    for(const {s,shoulder,upper,lower,cuff,palm} of arms){
      const grip=(s>0?.44:Math.PI-.44)+.72*Math.sin(angle*.70);
      const rimY=Math.sin(grip)*.206;
      const hand=palm.position.set(.68+.206*Math.cos(grip),1.018+rimY*Math.cos(.76),-4.94-rimY*Math.sin(.76));
      fore.subVectors(hand,shoulder);const reach=fore.length();fore.normalize();
      bend.set(s*.52,-1,.10);bend.addScaledVector(fore,-fore.dot(bend)).normalize();
      elbow.copy(shoulder).addScaledVector(fore,reach*.50)
        .addScaledVector(bend,Math.sqrt(Math.max(.002,.248**2-(reach*.5)**2)));
      cuff.position.copy(elbow);placeSleeve(upper,shoulder,elbow,.061);placeSleeve(lower,elbow,hand,.048);
    }
  }
  steer(0);return steer;
}
