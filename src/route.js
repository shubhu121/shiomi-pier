import { clamp, mix, smooth } from './geometry.js';

const wheelbase=6.97;
const stopLane=-2.96;

function ramp(z,start,end) {
  if(z<=start)return 0;
  if(z>=end)return z-(start+end)*.5;
  const u=(z-start)/(end-start);
  return (end-start)*(u**3-.5*u**4);
}

// A dogleg around the market block, then a right turn onto the quay approach.
export function roadCenter(z) {
  return 1.12*(ramp(z,37,61)-ramp(z,93,118))+.18*(ramp(z,141,169)-ramp(z,192,222));
}
export function roadHeading(z) {
  return Math.atan((roadCenter(z+.15)-roadCenter(z-.15))/.30);
}
export function roadPoint(z,offset) {
  const a=roadHeading(z);
  return {x:roadCenter(z)+Math.cos(a)*offset,z:z-Math.sin(a)*offset};
}

function lane(z) {
  const parking=1-smooth(5,29,z);
  const path=-1.85+(stopLane+1.85)*parking+.17*Math.exp(-Math.pow((z-133)/9,2));
  return roadPoint(z,path);
}

// Distance is measured along the tyre path, rather than along the city's Z axis.
const stations=[];
let length=0,previous=null;
for(let z=-10;z<=344;z+=.25) {
  const point=lane(z);
  if(previous)length+=Math.hypot(point.x-previous.x,point.z-previous.z);
  stations.push({...point,station:z,arc:length-10});
  previous=point;
}
function onLane(arc) {
  let lo=0,hi=stations.length-1;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(stations[mid].arc<arc)lo=mid;else hi=mid;}
  const a=stations[lo],b=stations[hi],u=clamp((arc-a.arc)/(b.arc-a.arc),0,1);
  return {x:mix(a.x,b.x,u),z:mix(a.z,b.z,u),station:mix(a.station,b.station,u),
    yaw:Math.atan2(b.x-a.x,b.z-a.z)};
}

// Speed in metres per second. The driver lifts before each bend, accelerates on
// exit, signals for the stop, and finishes braking with the bus parallel to the curb.
const speeds=[[0,8.7],[2.3,9.1],[4.2,7.35],[6.8,6.65],[8.1,7.4],[11.1,10.1],
  [13.55,9.2],[15.6,7.2],[18,6.1],[19.75,7.35],[21.25,6.4],[23.8,3.1],[25.6,0]];
const total=speeds.slice(1).reduce((sum,[t,v],i)=>sum+(t-speeds[i][0])*(v+speeds[i][1])/2,0);
function journey(t) {
  let distance=0;
  for(let i=1;i<speeds.length;i++){
    const [a,va]=speeds[i-1],[b,vb]=speeds[i],span=b-a;
    if(t>=b){distance+=span*(va+vb)/2;continue;}
    const u=clamp((t-a)/span,0,1),dv=vb-va;
    distance+=span*(va*u+dv*(u**3-.5*u**4));
    return {distance,velocity:va+dv*u*u*(3-2*u),acceleration:dv*6*u*(1-u)/span};
  }
  return {distance:total,velocity:0,acceleration:0};
}
function wheelTravel(t) {
  const drive=journey(t),arc=total-drive.distance,front=onLane(arc-wheelbase/2),rear=onLane(arc+wheelbase/2);
  const curvature=(front.yaw-rear.yaw)/wheelbase;
  return {...drive,station:(front.station+rear.station)/2,x:(front.x+rear.x)/2,z:(front.z+rear.z)/2,
    yaw:Math.atan2(rear.x-front.x,rear.z-front.z),steer:Math.atan(curvature*wheelbase),
    lateral:drive.velocity**2*curvature,speed:drive.velocity/10.4};
}
function roadHeight(distance,left) {
  const offset=left ? .28 : 0;
  let y=.005*Math.sin(distance*.63+offset)+.003*Math.sin(distance*2.11+offset*3);
  for(const joint of [17,54,88,121,158]) {
    const d=(distance-joint+offset)/.24;
    y+=.027*Math.exp(-d*d);
  }
  return y;
}
const rate=100,bodyFrames=[];
const spring=()=>({p:0,v:0});
const roll=spring(),pitch=spring(),heave=spring(),strapPitch=spring(),strapRoll=spring();
const revs={p:1530,v:0},ratios=[0,4.15,2.35,1.63,1.13];
let gear=3,shifted=-2;
function step(s,target,hz,damping) {
  const omega=2*Math.PI*hz;
  s.v+=((target-s.p)*omega*omega-2*damping*omega*s.v)/rate;
  s.p+=s.v/rate;return s.p;
}
for(let i=0;i<=45*rate;i++){
  const t=i/rate,d=wheelTravel(t),front=d.distance+wheelbase/2,rear=d.distance-wheelbase/2;
  const fl=roadHeight(front,true),fr=roadHeight(front,false),rl=roadHeight(rear,true),rr=roadHeight(rear,false);
  const kneel=smooth(25.65,26.65,t);
  if(t-shifted>.43){
    if(gear<4 && d.velocity>[0,3.60,6.55,9.18][gear]){gear++;shifted=t;}
    else if(gear>1 && d.velocity<[0,0,2.74,5.35,8.13][gear]){gear--;shifted=t;}
  }
  const load=clamp(.25+.50*d.acceleration+.012*d.velocity,.03,.92);
  const rpm=Math.max(635,d.velocity*60/(2*Math.PI*.464)*5.35*ratios[gear]+load*125);
  bodyFrames.push({
    rpm:step(revs,rpm,2.0,.83),power:load*(.50+.50*smooth(0,.23,t-shifted)),
    roll:step(roll,-d.lateral*.019+(fr-fl+rr-rl)/4.9+kneel*.014,1.20,.47),
    pitch:step(pitch,d.acceleration*.012+(rl+rr-fl-fr)/(2*wheelbase),1.39,.48),
    heave:step(heave,(fl+fr+rl+rr)/4-kneel*.071,1.73,.43),
    strapPitch:step(strapPitch,-d.acceleration*.071,1.20,.20),
    strapRoll:step(strapRoll,d.lateral*.086,1.16,.21)
  });
}
export function motion(t) {
  const d=wheelTravel(t),sample=clamp(t*rate,0,bodyFrames.length-1),i=Math.floor(sample);
  const a=bodyFrames[i],b=bodyFrames[Math.min(i+1,bodyFrames.length-1)];
  for(const k of ['roll','pitch','heave','strapPitch','strapRoll','rpm','power'])d[k]=mix(a[k],b[k],sample-i);
  d.indicator=t>=2.1&&t<8.2?-1:t>=13.5&&t<18.1?1:t>=19.6&&t<25.8?-1:0;
  d.signalOn=d.indicator!==0 && Math.floor(t/.37)%2===0;
  return d;
}
