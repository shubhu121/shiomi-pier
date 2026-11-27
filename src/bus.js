import * as THREE from 'three';
import { Parts, PI, smooth } from './geometry.js';
import { makeSaloon, EXIT_Z, EXIT_WIDTH, FRONT_Z, FRONT_WIDTH } from './saloon.js';
import { driver, frontBody, shellStripe } from './coachwork.js';

const halfWidth = 1.245;
const axleZ = [-3.55, 3.42];
const gasketCache = new Map();

function roundedPath(path, x, y, w, h, r) {
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
  return path;
}

function gasket(w, h, r, thickness) {
  const key = [w, h, r, thickness].join('/');
  if (gasketCache.has(key)) return gasketCache.get(key);
  const outline = roundedPath(new THREE.Shape(), -w/2, -h/2, w, h, r);
  const inset = thickness;
  outline.holes.push(roundedPath(new THREE.Path(), -w/2 + inset, -h/2 + inset,
    w - inset * 2, h - inset * 2, Math.max(.005, r - inset)));
  const geometry = new THREE.ExtrudeGeometry(outline, { depth: .017, bevelEnabled: false, curveSegments: 5 });
  gasketCache.set(key, geometry);
  return geometry;
}

function sideWindow(p, m, s, x, y, z, w, h, door = false) {
  const yaw = -s * PI / 2;
  p.add(m.rubber, gasket(w, h, door ? .093 : .075, door ? .036 : .043), x, y, z, 1, 1, 1, 0, yaw);
  p.plane(m.glass, x + s * .003, y, z, w - .045, h - .046, yaw);
  if (!door) {
    p.rod(m.alloy, [x-s*.026, y + h*.32, z-w/2+.03], [x-s*.026, y + h*.32, z+w/2-.03], .011);
    p.box(m.dark, x, y + h*.405, z+w*.12, .033, h*.13, .019);
    p.box(m.alloy, x-s*.034, y - h*.48, z, .052, .016, w - .09);
    p.box(m.dark, x-s*.029, y + h*.33, z - w*.13, .031, .032, .105);
  }
}

function sideBay(p, m, s, a, b) {
  const x = s * halfWidth, z = (a+b)*.5, w = b-a;
  p.box(m.enamel, x, .535, z, .076, .63, w);
  p.box(m.enamel, x, 2.075, z, .09, .31, w);
  p.box(m.enamel, x, 1.38, a+.052, .093, 1.08, .104);
  p.box(m.enamel, x, 1.38, b-.052, .093, 1.08, .104);
  sideWindow(p, m, s, x-s*.023, 1.386, z, w-.156, 1.116);
  p.box(m.paint, x+s*.049, .522, z, .025, .625, w-.018);
  p.box(m.green, x+s*.064, .532, z, .012, .16, w-.012);
  p.box(m.yellow, x+s*.071, .641, z, .009, .021, w-.012);
  shellStripe(p,m,s,a,b);
  p.box(m.alloy, x-s*.043, .835, z, .04, .036, w);
  p.box(m.dark, x-s*.05, 2.136, z, .012, .012, w);
  for (const end of [a+.08,b-.08]) {
    for (const y of [.81, 2.02]) {
      p.rod(m.alloy, [x-s*.054,y,end], [x-s*.061,y,end], .012, 8);
    }
  }
}

function skirt(p, m, s, a, b) {
  const shape = new THREE.Shape();
  shape.moveTo(a, -.44);
  for (const z of axleZ) {
    if (z - .56 > a && z + .56 < b) {
      shape.lineTo(z-.56,-.44);
      shape.lineTo(z-.56,-.32);
      shape.absarc(z, -.32, .56, PI, 0, true);
      shape.lineTo(z+.56,-.44);
    }
  }
  shape.lineTo(b,-.44); shape.lineTo(b,.25); shape.lineTo(a,.25); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: .04, bevelEnabled: false, curveSegments: 12 });
  p.add(m.paint, geo, s*1.26, 0, 0, 1,1,1, 0,-PI/2);
  geo.dispose();
  for (let z = a+.13; z < b-.2; z += .83) {
    if (axleZ.some(ax => Math.abs(ax-z)<.65)) continue;
    p.box(m.dark,s*1.305,-.13,z,.009,.50,.009);
    p.box(m.alloy,s*1.31,.09,z+.19,.011,.022,.105);
  }
}

// Two linked leaves fold against the jamb. The roller at the outer end of the
// second leaf follows a straight track while the centre hinge travels into the vestibule.
function foldingDoor(body,p,m,signs,z,width,front=false) {
  const dir=front?-1:1, x=-halfWidth, start=z-dir*width/2, span=(width-.022)/2;
  const primary=new THREE.Group(),secondary=new THREE.Group();
  primary.name=(front?'Front':'Centre')+' door hinge';secondary.name='Folding door joint';
  primary.position.set(x,0,start);secondary.position.set(0,0,dir*span);
  primary.add(secondary);body.add(primary);
  p.rounded(m.dark,x+.032,1.995,z,.175,.174,width+.09,.031);
  p.box(m.enamel,x,2.146,z,.092,.155,width+.025);
  for(const end of [-1,1]){
    p.box(m.rubber,x, .772,z+end*(width/2+.015),.111,2.35,.049);
    p.rod(m.alloy,[x+.054,-.373,z+end*width/2],[x+.054,1.908,z+end*width/2],.017,10);
  }
  for(const [i,leaf] of [primary,secondary].entries()){
    const d=new Parts(leaf),center=dir*span*.5, w=span-.017;
    d.box(m.seatShell,0,-.153,center,.069,.478,w);
    d.box(m.dark,0,1.82,center,.067,.190,w);
    for(const edge of [-1,1])d.box(m.dark,0,.906,center+edge*(w/2-.025),.068,1.66,.050);
    sideWindow(d,m,-1,.017,.914,center,w-.043,1.67,true);
    d.box(m.alloy,.032,.091,center,.024,.042,w-.019);
    d.box(m.rubber,0,.744,dir*(i===0?span-.010:span-.008),.078,2.27,.031);
    d.plane(signs.caution,.038,-.011,center,w*.78,.068,PI/2);
    d.pipe(m.handhold,[[.029,.92,center-dir*w*.31],[.080,.92,center-dir*w*.28],
      [.088,.92,center+dir*w*.23],[.030,.92,center+dir*w*.31]],.014,10);
    for(const y of [-.23,.50,1.57])d.rod(m.alloy,[.039,y,0],[.039,y+.09,0],.017,10);
    d.finish();
  }
  p.box(m.alloy,x+.079,1.950,z,.092,.032,width-.03);
  p.rod(m.dark,[x+.10,2.04,start+dir*.03],[x+.10,2.04,start+dir*.36],.039,12);
  const arm=new THREE.Group();arm.position.set(x,1.943,start);
  const linkage=new Parts(arm);
  linkage.rod(m.alloy,[0,0,0],[.066,0,dir*span*.81],.017,9);
  linkage.finish();body.add(arm);
  if(!front){
    const mapZ=z+width/2+.145;
    p.box(m.enamel,x,1.42,mapZ,.086,.99,.28);
    p.box(m.alloy,x+.049,1.43,mapZ,.018,.179,.259);
    p.plane(signs.map,x+.060,1.43,mapZ,.246,.162,PI/2);
    p.plane(signs.fleet,x+.048,1.25,mapZ,.17,.048,PI/2);
    p.plane(signs.exit,x+.121,1.995,z,.49,.097,PI/2);
  }
  return open=>{
    const theta=dir*1.448*open;
    primary.rotation.y=theta;secondary.rotation.y=-2*theta;arm.rotation.y=theta;
  };
}

function cab(parent,p,m,signs) {
  p.rounded(m.dark,.444,.839,-5.27,1.50,.25,.65,.085);
  p.box(m.enamel,.444,.42,-5.49,1.50,.84,.22);
  p.rounded(m.dark,-.730,.815,-5.684,.78,.103,.123,.034);
  for(let i=0;i<8;i++)p.box(m.black,-1.01+i*.079,.868,-5.686,.050,.006,.052);
  p.rounded(m.dark,.71,.987,-5.20,.80,.135,.43,.054,-.12);
  for (let j=0;j<9;j++) p.box(j%3===0?m.led:m.green,.40+j*.074,1.06,-5.20,.028,.012,.034);
  p.rod(m.black,[.68,.64,-5.15],[.68,.989,-4.94],.048);
  const column=new THREE.Group(),steering=new THREE.Group(),rim=new Parts(steering);
  column.position.set(.68,1.018,-4.94);column.rotation.x=-.76;column.add(steering);parent.add(column);
  rim.add(m.rubber,new THREE.TorusGeometry(.209,.021,12,48),0,0,0);
  rim.rounded(m.dark,0,0,.006,.135,.095,.042,.018);
  for(const [x,y] of [[-.191,.058],[.191,.058],[0,-.194]])rim.rod(m.dark,[0,0,-.007],[x,y,0],.016);
  rim.finish();
  p.rounded(m.jade,.68,.77,-4.43,.496,.64,.128,.054,.095);
  p.rounded(m.jade,.68,.449,-4.56,.51,.137,.50,.05);
  p.rod(m.black,[.68,0,-4.55],[.68,.4,-4.55],.076);
  p.rounded(m.alloy,-.31,.55,-4.74,.45,1.06,.35,.055);
  p.rounded(m.dark,-.31,1.087,-4.74,.43,.084,.33,.031,-.07);
  p.box(m.green,-.31,1.132,-4.73,.20,.009,.077);
  p.box(m.rubber,-.31,1.137,-4.86,.18,.01,.015);
  p.rod(m.alloy,[.09,.06,-4.13],[.09,1.11,-4.13],.024);
  p.pipe(m.metal,[[.09,1.06,-4.13],[.09,1.15,-4.13],[.19,1.19,-4.13],[1.17,1.19,-4.13]],.023);
  p.box(m.enamel,.65,.544,-4.13,1.06,.91,.044);
  p.plane(signs.map,.64,.69,-4.105,.50,.267);
  p.rounded(m.black,0,1.917,-5.29,.91,.231,.108,.034);
  p.plane(signs.headsign,0,1.917,-5.231,.864,.164);
  p.rod(m.dark,[.62,2.18,-5.00],[.59,1.99,-4.945],.012);
  p.rounded(m.black,.57,1.958,-4.939,.325,.129,.055,.023,0,-.21);
  p.box(m.metal,.56,1.962,-4.907,.29,.092,.012,0,-.21);
  return steering;
}

function ends(p,m,signs) {
  frontBody(p,m,signs);
  {
    const z=5.594;
    p.rounded(m.paint,0,.273,z,2.49,1.12,.157,.073);
    p.rounded(m.paint,0,2.1,z,2.49,.261,.167,.065);
    p.box(m.green,0,.526,z+.081,2.43,.166,.015);
    p.box(m.yellow,0,.637,z+.09,2.43,.021,.012);
    p.rounded(m.dark,0,-.32,z,2.43,.145,.22,.044);
    for (const x of [-1.185,1.185]) {
      p.rounded(m.enamel,x,1.39,z,.139,1.30,.163,.045);
      p.rounded(m.black,x*.851,.238,z+.088,.279,.153,.042,.035);
      p.rounded(m.brakeLens,x*.851,.24,z+.114,.21,.083,.015,.018);
      p.box(x<0?m.turnLeft:m.turnRight,x*.96,.244,z+.087,.038,.071,.012);
    }
    p.add(m.rubber,gasket(2.32,1.22,.112,.044),0,1.396,z+.03);
    p.plane(m.glass,0,1.396,z,2.27,1.156);
    p.box(m.dark,0,1.397,z,.021,1.15,.04);
    p.box(m.rubber,0,-.058,z+.087,.47,.16,.014);
    p.plane(signs.plate,0,-.057,z+.098,.405,.139);
  }
  for(const s of [-1,1]) {
    p.pipe(m.dark,[[s*1.18,1.97,-5.26],[s*1.48,1.955,-5.31],[s*1.53,1.79,-5.39]],.021);
    p.rounded(m.black,s*1.51,1.66,-5.38,.125,.27,.185,.043);
    p.rounded(m.metal,s*1.51,1.66,-5.283,.087,.214,.012,.006);
  }
  for(let i=0;i<9;i++) p.box(m.dark,.68,-.18+i*.042,5.691,.69,.016,.012);
}

function wheel(parent,m,s,z) {
  const pivot=new THREE.Group(),hub=new THREE.Group();
  pivot.name=(z<0?'Front':'Rear')+(s<0?' left':' right')+' wheel';
  pivot.position.set(s*1.16,-.315,z);pivot.add(hub);
  const p=new Parts(hub);
  p.rod(m.rubber,[-.125,0,0],[.125,0,0],.464,32);
  p.add(m.rubber,new THREE.TorusGeometry(.335,.113,10,36),s*.10,0,0,1,1,1,0,PI/2);
  p.rod(m.alloy,[s*.12,0,0],[s*.204,0,0],.277,32);
  p.rod(m.dark,[s*.205,0,0],[s*.212,0,0],.208,24);
  p.rod(m.alloy,[s*.214,0,0],[s*.245,0,0],.126,20);
  for(const radius of [.352,.395,.429])
    p.add(m.rubber,new THREE.TorusGeometry(radius,.0035,5,48),s*(.195-(radius-.352)*.50),0,0,1,1,1,0,PI/2);
  p.add(m.metal,new THREE.TorusGeometry(.257,.010,6,32),s*.204,0,0,1,1,1,0,PI/2);
  for(let i=0;i<8;i++) {
    const a=2*PI*i/8, y=.17*Math.sin(a), zz=.17*Math.cos(a);
    p.rod(m.metal,[s*.209,y,zz],[s*.226,y,zz],.023,6);
  }
  p.finish(); parent.add(pivot);
  return {hub,pivot,front:z<0,side:s};
}


export function makeBus(m,signs) {
  const root=new THREE.Group(), body=new THREE.Group(), p=new Parts(body);
  root.add(body);
  p.rounded(m.paint,0,2.405,-.89,1.36,.205,2.54,.09);
  for(let i=0;i<12;i++) p.box(m.dark,0,2.51,-1.80+i*.137,1.06,.012,.035);
  const doorA=EXIT_Z-EXIT_WIDTH/2, doorB=EXIT_Z+EXIT_WIDTH/2;
  for(const [a,b] of [[-4.20,-2.34],[-2.34,doorA],[doorB,3.51],[3.51,5.56]]) sideBay(p,m,-1,a,b);
  for(const [a,b] of [[-5.56,-4.05],[-4.05,-2.31],[-2.31,-.39],[-.39,1.54],[1.54,3.53],[3.53,5.56]]) sideBay(p,m,1,a,b);
  for(const [a,b] of [[-4.20,doorA],[doorB,5.56]]) skirt(p,m,-1,a,b);
  skirt(p,m,1,-5.56,5.56);
  const exitDoor=foldingDoor(body,p,m,signs,EXIT_Z,EXIT_WIDTH);
  const frontDoor=foldingDoor(body,p,m,signs,FRONT_Z,FRONT_WIDTH,true);
  const sway=makeSaloon(body,p,m,signs);
  ends(p,m,signs);
  const steering=cab(body,p,m,signs), steerArms=driver(body,p,m);
  p.rounded(m.dark,.72,1.713,-4.15,.56,.128,.045,.017);
  p.plane(signs.request,.72,1.713,-4.125,.523,.096);
  p.rounded(m.dark,-.34,1.82,-4.84,.74,.17,.079,.031,.088);
  p.plane(signs.destination,-.34,1.82,-4.793,.701,.124,0,.088);
  p.plane(signs.fleet,1.19,2.08,-2.63,.24,.059,-PI/2);
  p.plane(signs.fleet,1.316,.721,-1.79,.49,.123,PI/2);
  p.plane(signs.fleet,-1.318,.721,2.67,.49,.123,-PI/2);
  for (const z of axleZ) {
    p.rod(m.dark,[-1.13,-.315,z],[1.13,-.315,z],.096,12);
    p.rounded(m.black,0,-.27,z,.47,.28,.29,.075);
  }
  for (const s of [-1,1]) {
    p.rounded(s<0?m.turnLeft:m.turnRight,s*1.292,.703,-3.95,.023,.054,.153,.011);
    p.rod(m.dark,[s*.71,-.37,-3.43],[s*.71,-.37,3.31],.072,8);
    p.box(m.tail,s*1.289,1.842,5.46,.016,.099,.047);
    p.box(m.tail,s*1.29,-.27,5.44,.025,.064,.079);
  }
  p.rounded(m.dark,-.64,-.40,4.26,.34,.235,1.16,.08);
  p.finish();
  const wheels=[];
  for(const s of [-1,1]) for(const z of axleZ) wheels.push(wheel(root,m,s,z));
  const wiper=new THREE.Group();
  wiper.position.set(-.83,.854,-5.944);
  const wp=new Parts(wiper);
  wp.rod(m.black,[0,0,0],[.385,.20,0],.011);
  wp.rod(m.rubber,[.205,.17,-.005],[.825,.34,-.005],.014);
  wp.finish(); body.add(wiper);
  const otherWiper=wiper.clone();otherWiper.position.set(.27,.854,-5.982);body.add(otherWiper);
  const lampPositions=[-3.74,-.03,3.60];
  const lamps=lampPositions.map((z,i)=>{
    const lamp=new THREE.SpotLight(i===1?0xf1edd6:0xe3efe6,4.4,7.4,1.39,.63,1.7);
    lamp.position.set(i===1?-.20:.06,2.35,z);
    lamp.target.position.set(0,.15,z);
    body.add(lamp,lamp.target);
    return lamp;
  });
  return {root,body,lamps,
    update(time,movement,open) {
      body.rotation.z=movement.roll;body.rotation.x=movement.pitch;body.position.y=movement.heave;
      m.turnLeft.emissiveIntensity=movement.signalOn && movement.indicator<0?4.6:.12;
      m.turnRight.emissiveIntensity=movement.signalOn && movement.indicator>0?4.6:.12;
      m.brakeLens.emissiveIntensity=movement.acceleration<-.4||time>=25.6?2.9:.64;
      steering.rotation.z=movement.steer*15.7;steerArms(steering.rotation.z);
      for(const {hub,pivot,front,side} of wheels) {
        hub.rotation.x=-movement.distance/.464;
        if(front) pivot.rotation.y=Math.atan2(Math.tan(movement.steer),1+side*1.16*Math.tan(movement.steer)/6.97);
      }
      exitDoor(open);frontDoor(smooth(.19,1,open));
      const sweep=Math.min(1,(time%3.62)/1.57);
      wiper.rotation.set(.108,0,.10+(.5-.5*Math.cos(sweep*2*PI))*1.33,'XYZ');
      otherWiper.rotation.copy(wiper.rotation);
      sway(movement,time);
    }
  };
}
