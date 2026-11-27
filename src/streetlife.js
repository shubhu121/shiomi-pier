import * as THREE from 'three';
import { Parts, PI, standard } from './geometry.js';
import { canvasTexture } from './surfaces.js';
import { roadPoint, roadHeading } from './route.js';

function painted(w,h,draw,lit=false) {
  const map=canvasTexture(w,h,draw);
  return lit?new THREE.MeshBasicMaterial({map,color:0xddded1}):standard(0xd7dacd,.60,.10,{map});
}
export function shops() {
  const names=[['汐見水産','SHIOMI FISH MARKET','#42616a'],['小田珈琲','ODA COFFEE ROASTERS','#764e3f'],
    ['港町商店','MINATOMACHI STORES','#6c755a'],['青木自転車','AOKI CYCLE WORKS','#59646c']];
  const signs=names.map(([jp,en,base])=>painted(640,128,(g,w,h)=>{
    g.fillStyle=base;g.fillRect(0,0,w,h);g.fillStyle='#ece3ca';g.textAlign='center';
    g.font='bold 56px "Yu Gothic",Meiryo,sans-serif';g.fillText(jp,w/2,72);
    g.font='bold 17px Arial';g.fillText(en,w/2,106);
    for(let x=2;x<w;x+=39){g.fillStyle='rgba(22,23,19,.09)';g.fillRect(x,0,2,14+(x%17));}
  }));
  const machine=painted(256,384,(g,w,h)=>{
    g.fillStyle='#d8d7c7';g.fillRect(0,0,w,h);
    g.fillStyle='#284c57';g.fillRect(0,0,w,37);g.fillStyle='#f1edd7';
    g.font='bold 20px Arial';g.fillText('MINATO  DRINKS',16,25);
    for(let j=0;j<3;j++){
      const yy=43+j*67;g.fillStyle='#6d8487';g.fillRect(11,yy,234,58);
      for(let i=0;i<8;i++){
        const xx=17+28*i;
        g.fillStyle=['#ab5945','#667f85','#d4b77c','#87a289','#d1ceae'][(i*3+j)%5];
        g.fillRect(xx,yy+11,17,33);g.fillStyle='#d6d5c5';g.fillRect(xx+3,yy+7,11,5);
        g.fillRect(xx+2,yy+22,13,6);g.fillStyle='#d39b66';g.fillRect(xx+4,yy+50,9,3);
      }
    }
    g.fillStyle='#5c625b';g.fillRect(168,257,69,36);g.fillStyle='#202b28';g.fillRect(181,266,42,4);
    g.fillRect(25,318,198,38);g.fillStyle='#4a5753';g.fillRect(33,322,181,19);
  },true);
  const curtain=standard(0x405a60,.94);
  return {signs,machine,curtain,crate:standard(0x547d82,.70),enamel:standard(0x9eaaa7,.52,.24)};
}

export function shopfront(p,m,assets,side,face,width,kind,variant) {
  const inward=-side,yaw=inward*PI/2;
  p.box(m.damp,face,.16,.1,.84,.25,width*.89);
  p.box(m.dark,face+inward*.09,1.31,0,.23,2.19,width*.72);
  p.box(assets.enamel,face+inward*.19,2.76,0,.15,.42,width*.84);
  p.plane(assets.signs[kind],face+inward*.275,2.76,0,width*.80,.38,yaw);
  if(kind===0 || kind===1) {
    for(const z of [-.25,1.19])p.box(m.alloy,face+inward*.23,1.34,z,.043,1.96,.057);
    p.box(m.green,face+inward*.52,2.40,0,.94,.093,width*.77,0,0,inward*.09);
    for(let j=0;j<5;j++){
      const z=-1.42+j*.43;
      p.box(assets.curtain,face+inward*.80,2.16,z,.021,.41+(j%3)*.031,.405,.0,0,inward*.047);
    }
    for(let j=0;j<3;j++){
      const z=-width*.28+j*.65;
      p.rounded(assets.crate,face+inward*.65,.40+(j%2)*.12,z,.47,.25+(j%2)*.24,.58,.019);
      for(let k=0;k<4;k++)p.box(m.dark,face+inward*.893,.42+(j%2)*.14,z-.17+k*.109,.008,.047,.071);
    }
  } else {
    for(let j=0;j<18;j++)p.box(m.alloy,face+inward*.226,.37+j*.108,0,.023,.026,width*.67);
    p.box(m.damp,face+inward*.23,1.28,0,.016,1.88,.035);
  }
  if(variant) {
    const z=width*.40;
    p.rounded(assets.enamel,face+inward*.35,1.04,z,.62,1.77,.85,.050);
    p.plane(assets.machine,face+inward*.666,1.04,z,.785,1.60,yaw);
    p.box(m.dark,face+inward*.35,.18,z,.56,.14,.74);
  }
}

export function taxi(scene,m) {
  const cab=new THREE.Group(),p=new Parts(cab);
  const lacquer=new THREE.MeshPhysicalMaterial({color:0x253737,roughness:.28,metalness:.36,clearcoat:.72});
  const glass=standard(0x42565b,.13,.53);
  p.rounded(lacquer,0,.57,0,1.63,.53,4.35,.17);
  p.rounded(lacquer,0,.84,-1.38,1.54,.15,1.42,.069,-.054);
  p.rounded(glass,0,1.05,.04,1.42,.60,2.08,.19);
  p.rounded(lacquer,0,1.354,.07,1.33,.092,1.73,.041);
  for(const s of [-1,1]){
    p.box(lacquer,s*.706,1.085,.02,.043,.50,.065);
    p.box(m.pinstripe,s*.818,.678,0,.012,.045,3.97);
    p.rounded(m.white,s*.605,.642,-2.175,.30,.09,.037,.017);
    p.rounded(m.tail,s*.63,.619,2.176,.251,.105,.037,.017);
    for(const z of [-1.38,1.35]){
      p.rod(m.rubber,[s*.67,.304,z],[s*.828,.304,z],.306,24);
      p.rod(m.alloy,[s*.829,.304,z],[s*.841,.304,z],.161,18);
    }
  }
  p.rounded(m.warmTube,0,1.455,.04,.42,.125,.21,.048);
  p.finish();scene.add(cab);
  const light=new THREE.PointLight(0xffdea4,0,10,2);scene.add(light);
  return t=>{
    const station=35.5+t*5.75,point=roadPoint(station,2.12);
    cab.position.set(point.x,0,point.z);cab.rotation.y=PI+roadHeading(station);
    const nose=roadPoint(station+2,2.12);
    light.position.set(nose.x,.68,nose.z);light.intensity=t<15?8:0;
    cab.visible=t<22;
  };
}
