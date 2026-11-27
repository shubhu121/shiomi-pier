import * as THREE from 'three';
import { clamp, mix, smooth } from './geometry.js';
import { motion,roadHeading,roadPoint } from './route.js';
export { motion };

export const DURATION=45;
export const BOARDING_CUT=4.6;

// Time, passenger position above the deck, then yaw, pitch, roll and lens angle in degrees.
const shots=[
  [0,     .56,1.44,4.00,    9,  .2,-.8,61],
  [4.60,  .56,1.44,4.00,    9,  .2,-.8,61],
  [6.65,  .56,1.45,4.01,    1, 2.0,-.3,62],
  [9.20,  .54,1.44,4.00,  -56, 2.1,1.2,64],
  [10.9,  .52,1.45,3.92,  -35, 1.0, .4,64],
  [12.3,  .45,1.76,3.66,   -5,-4.1,-.6,62],
  [13.6,  .05,1.77,3.65,    4,-3.2,-1.0,62],
  [16.6, -.01,1.74,2.39,    2,-1.3, .5,61],
  [17.7, -.01,1.60,1.94,   11,-2.3, .2,61],
  [19.8, -.08,1.60,1.86,   27, 3.4,-.3,61],
  [23.7,  .04,1.59, .94,   64, 1.7, .5,63],
  [26.4,  .13,1.59, .71,   82, 1.5,-.6,63],
  [29.5, -.24,1.59, .65,   87,-4.4,-.3,65],
  [30.2, -.63,1.55, .66,   93,-11.5,-.6,64],
  [30.6, -.88,1.39, .67,   94,-14.4, .9,64],
  [31.1,-1.18,1.18, .69,   94,-12.6,-.4,64],
  [31.6,-1.67,1.00, .73,   98,-10.6, .6,64],
  [32.5,-2.68, .96, .82,  101,-8.1,-1.3,64],
  [34.3,-4.17, .96,1.12,  105,-4.2, .6,62],
  [36.7,-5.92, .98,1.49,   90, 1.6,-.7,56],
  [39.4,-6.96, .96,1.49,   81,  .3,-.6,49],
  [42.2,-7.43, .96,1.40,   76,-1.6, .4,44],
  [45.0,-7.47, .96,1.38,   69,-1.1, .2,41],
];
function tangent(i,k) {
  if(i===0 || i===shots.length-1) return 0;
  const a=shots[i-1],b=shots[i],c=shots[i+1];
  const u=(b[k]-a[k])/(b[0]-a[0]), v=(c[k]-b[k])/(c[0]-b[0]);
  return u*v<=0 ? 0 : 2*u*v/(u+v);
}
const sampled=new Float64Array(8);
function interpolate(t) {
  let i=0;
  while(i<shots.length-2 && t>shots[i+1][0]) i++;
  const a=shots[i],b=shots[i+1],length=b[0]-a[0];
  const u=clamp((t-a[0])/length,0,1),u2=u*u,u3=u2*u;
  for(let k=1;k<a.length;k++) {
    sampled[k]=(2*u3-3*u2+1)*a[k] + (u3-2*u2+u)*length*tangent(i,k)
      + (-2*u3+3*u2)*b[k]+(u3-u2)*length*tangent(i+1,k);
  }
  return sampled;
}

const local=new THREE.Vector3(), camLocal=new THREE.Vector3(), aim=new THREE.Vector3();
const rad=THREE.MathUtils.degToRad;
const openingStation=motion(2.08).station;
export function placeCamera(camera,bus,m,t,movement,roadView,look) {
  const k=interpolate(t);
  const {speed}=movement;
  if(roadView || t<BOARDING_CUT) {
    if(roadView) {
      const station=movement.station-(10.9+.85*speed)*Math.cos(roadHeading(movement.station));
      const tracking=roadPoint(station,2.62+.27*Math.sin(t*.23));
      camera.position.set(tracking.x,2.09+.08*Math.cos(t*.23),tracking.z);
    } else {
      const curb=roadPoint(openingStation-1.0*smooth(0,BOARDING_CUT,t),-7.69);
      camera.position.set(curb.x,1.59+.035*Math.sin(t*2.6),curb.z);
    }
    aim.set(0,.83,roadView?-.91:-.60); bus.root.localToWorld(aim);
    camera.lookAt(aim);
    camera.rotation.y+=look.x; camera.rotation.x+=look.y;
    camera.fov=roadView?54:61+5*Math.exp(-((t-2.38)**2)/.9);
  } else {
    const walking=smooth(11,15,t)*(1-smooth(20,24,t))*.55+
      smooth(28.8,30.5,t)*(1-smooth(35,38,t));
    const aboard=1-smooth(30.9,31.6,t);
    local.set(k[1]+.013*Math.sin(t*5.15)*walking+aboard*movement.lateral*.009,
      k[2]+.015*Math.sin(t*8.2)*walking+.0028*Math.sin(t*29)*speed,
      k[3]+.006*Math.sin(t*3.6));
    camLocal.copy(local);bus.root.localToWorld(camLocal);bus.body.localToWorld(local);
    camera.position.copy(camLocal).lerp(local,aboard);
    const hand=speed*.15+.28;
    const yaw=k[4]+hand*Math.sin(t*3.33)+.16*Math.sin(t*.91);
    const pitch=k[5]+hand*.73*Math.sin(t*4.1)+walking*.43*Math.sin(t*7.8);
    camera.rotation.set(rad(pitch)+look.y+aboard*movement.pitch*.68,
      rad(yaw)+movement.yaw+look.x+aboard*movement.steer*.122,
      rad(k[6]+.24*Math.sin(t*2.27)+walking*.27*Math.sin(t*4.0))+aboard*movement.roll*.67,'YXZ');
    camera.fov=k[7];
  }
  camera.updateProjectionMatrix();
  camLocal.copy(camera.position);
  bus.body.worldToLocal(camLocal);
  m.cameraInBus.value.copy(camLocal);
}

export function tapeState(t) {
  return {door:smooth(26.60,28.95,t),stage:t>=24.7?2:t>=16.8?1:0,
    dropout:Math.max(1-smooth(0,.13,t),smooth(44.79,45,t)),
    exposure:mix(.91,1.0,smooth(29,35,t))};
}
