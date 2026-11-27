import * as THREE from 'three';
import { Parts, smooth, vec } from './geometry.js';

const clothForm=new THREE.SphereGeometry(1,20,14);
const up=vec(0,1,0),stamp=new THREE.Object3D(),axis=new THREE.Vector3();

function sleeve(parts,material,a,b,radius,depth=radius) {
  axis.subVectors(b,a);
  stamp.position.copy(a).addScaledVector(axis,.5);
  stamp.scale.set(radius,axis.length()*.5+radius*.39,depth);
  stamp.quaternion.setFromUnitVectors(up,axis.normalize());stamp.updateMatrix();
  parts.put(material,clothForm,stamp.matrix);
}

function jacket(parts,m) {
  const rings=[[.00,.142,.080,-.019],[.033,.170,.112,-.019],[.141,.184,.121,-.018],
    [.31,.193,.133,-.028],[.439,.212,.119,-.047],[.492,.184,.096,-.055],[.528,.089,.069,-.054]];
  const pos=[],uv=[],indices=[],sides=26;
  for(const [j,[y,w,d,z]] of rings.entries())for(let i=0;i<=sides;i++){
    const u=i/sides,angle=u*Math.PI*2,fold=1+.027*Math.cos(angle*9+y*7);
    pos.push(Math.sin(angle)*w*fold,y,z+Math.cos(angle)*d*fold);uv.push(u,j/(rings.length-1));
    if(i && j){const v=j*(sides+1)+i;indices.push(v-sides-2,v-sides-1,v-1,v-sides-1,v,v-1);}
  }
  const g=new THREE.BufferGeometry();g.setIndex(indices);
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();parts.add(m.coat,g,0,0,0);g.dispose();
}

export function seatedPassenger(parent,m) {
  const seat=new THREE.Group(),upper=new THREE.Group(),head=new THREE.Group();
  seat.name='Window passenger';seat.position.set(.969,0,-1.64);seat.rotation.y=-.075;
  upper.position.set(0,.52,0);head.position.set(0,.55,-.062);
  parent.add(seat);seat.add(upper);upper.add(head);
  const legs=new Parts(seat),coat=new Parts(upper),face=new Parts(head);
  jacket(coat,m);
  for(const s of [-1,1]){
    const hip=vec(s*.095,.573,-.022),knee=vec(s*.106,.522,-.307),ankle=vec(s*.122,.12,-.339);
    sleeve(legs,m.uniform,hip,knee,.087,.082);sleeve(legs,m.uniform,knee,ankle,.064,.065);
    legs.rounded(m.black,s*.122,.069,-.391,.125,.100,.234,.044);
    legs.rounded(m.rubber,s*.122,.023,-.391,.129,.035,.240,.014);
    const elbow=vec(s*.180,.249,-.067),wrist=vec(s*.079,.136,-.239);
    sleeve(coat,m.coat,vec(s*.164,.435,-.046),elbow,.063);
    sleeve(coat,m.coat,elbow,wrist,.054);
    coat.add(m.skin,clothForm,s*.061,.135,-.247,.049,.031,.050);
    face.add(m.skin,clothForm,s*.086,.105,.005,.020,.032,.021);
  }
  coat.add(m.coat,clothForm,0,.52,-.055,.110,.052,.091);
  face.add(m.skin,clothForm,0,.035,0,.056,.076,.061);
  face.add(m.skin,clothForm,0,.127,-.010,.092,.124,.087,-.08);
  face.add(m.skin,clothForm,0,.117,-.089,.024,.029,.023);
  face.add(m.knit,clothForm,0,.195,.004,.101,.089,.096,-.09);
  face.add(m.knit,clothForm,0,.172,.003,.102,.043,.096,-.09);
  for(const s of [-1,1])face.rod(m.hair,[s*.029,.141,-.093],[s*.061,.143,-.075],.004,7);
  legs.finish();coat.finish();face.finish();
  return (movement,time)=>{
    upper.rotation.set(-.035+movement.pitch*.22,-.073,-movement.roll*.22);
    head.rotation.set(.047+.013*Math.sin(time*1.07),-.20-.34*smooth(7,9.5,time)+.24*smooth(14,17,time),.047);
  };
}
