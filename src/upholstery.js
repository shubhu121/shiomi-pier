import * as THREE from 'three';
import { vec } from './geometry.js';

const pads=new Map();
const placement=new THREE.Object3D();
placement.rotation.order='YXZ';

// The crown has raised side bolsters and a shallow hollow where a passenger sits.
function cushion(width,depth,thickness,back) {
  const key=[width,depth,thickness,back].join('/');
  if(pads.has(key)) return pads.get(key);
  const positions=[],uv=[],indices=[],rim=[],n=14;
  const at=(u,v)=>{
    const u2=u*u,v2=v*v;
    const x=width*.5*u*(1-.095*v2*v2*v2);
    const z=depth*.5*v*(1-.105*u2*u2*u2);
    const bolster=.026*Math.exp(-((Math.abs(u)-.72)**2)/.045)*(1-.52*v2);
    const hollow=.021*Math.exp(-u2/.27-(v-.18)**2/.48);
    const frontRoll=.012*Math.exp(-((v+.71)**2)/.042);
    const crown=(back ? .020 : .014)*(1-u2)*(1-v2);
    return [x,thickness*.34+crown+bolster+frontRoll-hollow-.012*u2*v2,z];
  };
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    positions.push(...at(2*i/n-1,2*j/n-1));uv.push(i/n,j/n);
    if(i<n&&j<n){const a=j*(n+1)+i;indices.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2);}
  }
  for(let i=0;i<n;i++)rim.push(i);
  for(let j=0;j<n;j++)rim.push(j*(n+1)+n);
  for(let i=n;i>0;i--)rim.push(n*(n+1)+i);
  for(let j=n;j>0;j--)rim.push(j*(n+1));
  let previous=rim;
  const welt=[];
  for(const [scale,height] of [[1.025,.13],[1.03,-.10],[.99,-.39],[.91,-.48]]){
    const ring=[];
    rim.forEach((id,i)=>{
      const x=positions[3*id]*scale,z=positions[3*id+2]*scale,y=height*thickness;
      ring.push(positions.length/3);positions.push(x,y,z);uv.push(i/rim.length*3.4,.5+height);
      if(height===.13) welt.push(vec(x,y+.001,z));
    });
    for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length;
      indices.push(previous[i],previous[j],ring[i],ring[i],previous[j],ring[j]);
    }
    previous=ring;
  }
  const geo=new THREE.BufferGeometry();geo.setIndex(indices);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  const seam=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(welt,true),64,.0028,5,true);
  const pad={geo,seam};pads.set(key,pad);return pad;
}

export function fitCushion(p,m,x,y,z,width,depth,thickness,yaw=0,back=false) {
  const {geo,seam}=cushion(width,depth,thickness,back);
  placement.position.set(x,y,z);
  placement.rotation.set(back?-1.46:.039,yaw,0,'YXZ');placement.updateMatrix();
  p.put(m.jade,geo,placement.matrix);p.put(m.piping,seam,placement.matrix);
}
