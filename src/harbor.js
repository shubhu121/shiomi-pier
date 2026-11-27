import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { Parts, PI, luminous, random, standard } from './geometry.js';
import { canvasTexture } from './surfaces.js';
import { noiseGLSL } from './weather.js';

const WATER_LEVEL=-.78;

function hull(parts,m) {
  // Build the hull from transverse frames, with a fine bow, a hard chine and a transom.
  const frames=[[-7.25,.045,1.41],[-6.66,.67,1.32],[-5.45,1.34,1.18],[-3.8,1.70,1.09],
    [-1,1.81,1.045],[2.9,1.78,1.04],[5.40,1.57,1.09],[6.63,1.36,1.13]];
  const plates=[m.deck,m.cream,m.navy,m.redLead,m.redLead,m.navy,m.cream];
  const frame=([z,w,y])=>[
    [-w,y,z],[w,y,z],[w*.994,y-.125,z],[w*.95,.05,z],[0,-.60,z],
    [-w*.95,.05,z],[-w*.994,y-.125,z],[-w,y,z]
  ];
  const sections=frames.map(frame);
  for(let edge=0;edge<plates.length;edge++) {
    const positions=[],uv=[],index=[];
    sections.forEach((slice,i)=>{
      positions.push(...slice[edge],...slice[edge+1]);
      uv.push(0,i*.42,1,i*.42);
      if(i) {const j=i*2;index.push(j-2,j,j-1,j,j+1,j-1);}
    });
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
    parts.add(plates[edge],g,0,0,0);g.dispose();
  }
  parts.rounded(m.navy,0,.49,6.63,2.69,1.03,.087,.043);
  for(const s of [-1,1]) {
    parts.pipe(m.rubber,frames.map(([z,w,y])=>[s*w,y-.15,z]),.065,39);
    parts.pipe(m.cream,frames.map(([z,w])=>[s*w*.963,.22,z]),.017,35);
  }
}

function lifeRing(p,m,x,y,z,r) {
  const yaw=PI/2;
  p.add(m.orange,new THREE.TorusGeometry(r,.048,9,36),x,y,z,1,1,1,0,yaw);
  for(let i=0;i<4;i++) {
    const arc=new THREE.TorusGeometry(r,.050,9,6,.42);
    arc.rotateZ(i*PI/2+.28);
    p.add(m.cream,arc,x,y,z,1,1,1,0,yaw);arc.dispose();
  }
  p.add(m.rope,new THREE.TorusGeometry(r+.074,.007,5,28),x-.005,y,z,1,1,1,0,yaw);
}

function launch(materials,signs) {
  const boat=new THREE.Group(),p=new Parts(boat);
  const m=materials;
  hull(p,m);
  // Passenger saloon, open aft deck and a raised, raked wheelhouse.
  p.rounded(m.cream,0,1.31,.58,2.84,.53,7.54,.11);
  p.rounded(m.navy,0,1.26,.56,2.86,.118,7.55,.049);
  p.rounded(m.cream,0,2.40,.58,2.82,.21,7.54,.075);
  p.rounded(m.deck,0,2.53,.59,3.11,.135,7.89,.065);
  p.rounded(m.cream,0,2.592,.58,2.97,.070,7.79,.031);
  for(const s of [-1,1]) {
    for(let i=0;i<7;i++){
      const z=-2.65+i*1.055;
      p.rounded(m.cream,s*1.353,1.93,z-.48,.114,.78,.102,.025);
      p.plane(m.cabinGlass,s*1.356,1.93,z,.922,.704,s*PI/2);
      p.box(m.metal,s*1.388,2.18,z,.023,.023,.944);
      p.rounded(m.wood,s*.96,1.51,z,.47,.093,.68,.031);
      p.rounded(m.wood,s*.98,1.70,z+.29,.5,.34,.079,.022);
      if(i%2===0) p.box(m.warmTube,s*.64,2.344,z,.045,.037,.69);
    }
    p.plane(signs.boat,s*1.435,1.385,.36,2.60,.253,s*PI/2);
    for(const z of [-5.42,-4.4,4.39,5.45,6.33]) {
      const xx=s*(Math.abs(z)>5.2?1.28:1.55);
      p.rod(m.galvanized,[xx,1.13,z],[xx,1.81,z],.021);
    }
    for(const y of [1.48,1.81]){
      p.pipe(m.galvanized,[[s*.13,y+.09,-6.94],[s*1.20,y,-5.45],[s*1.54,y,-4.16],[s*1.57,y,-3.35]],.020);
      p.pipe(m.galvanized,[[s*1.58,y,3.91],[s*1.54,y,4.65],[s*1.29,y,6.35],[s*.15,y,6.40]],.020);
    }
    for(const z of [-3.35,.67,4.18]){
      const xx=s*(z>4?1.56:1.76);
      p.rod(m.rope,[xx-s*.13,1.36,z-.18],[xx+s*.085,.85,z],.012);
      p.rod(m.rope,[xx-s*.13,1.35,z+.18],[xx+s*.085,.85,z],.012);
      p.add(m.rubber,new THREE.TorusGeometry(.197,.082,9,26),xx+s*.09,.70,z,1,1,1,0,PI/2);
    }
    lifeRing(p,m,s*1.41,1.88,3.92,.234);
  }
  p.box(m.cream,0,1.58,-3.60,2.49,.93,1.31);
  for(const s of [-1,1]){
    p.box(m.cream,s*1.18,2.36,-3.62,.083,.79,.07);
    p.plane(m.cabinGlass,s*1.21,2.37,-3.57,1.18,.70,s*PI/2);
    p.box(m.cream,s*1.20,2.37,-4.18,.065,.81,.071,-.10);
  }
  p.plane(m.cabinGlass,0,2.39,-4.21,2.39,.723,PI,.10);
  for(const x of [-.46,.47])p.box(m.cream,x,2.39,-4.22,.045,.75,.043,-.10);
  p.rounded(m.cream,0,2.84,-3.55,2.69,.148,1.72,.070);
  p.rounded(m.navy,0,2.924,-3.57,2.57,.048,1.60,.021);
  p.box(m.deck,.42,1.99,-3.95,.88,.12,.45);
  p.rod(m.galvanized,[0,2.92,-3.30],[0,4.42,-3.36],.037,10);
  p.rod(m.galvanized,[-.62,3.83,-3.34],[.62,3.83,-3.34],.021);
  p.rod(m.rope,[0,4.28,-3.34],[0,2.69,.62],.009,5);
  p.box(m.white,0,4.41,-3.36,.082,.12,.076);
  p.box(m.tail,-1.26,2.94,-3.56,.073,.092,.19);
  p.box(m.starboard,1.26,2.94,-3.56,.073,.092,.19);
  p.rod(m.navy,[.56,2.64,1.83],[.56,3.37,2.01],.135,13);
  p.rod(m.dark,[.56,3.32,2.0],[.56,3.45,2.035],.14,13);
  p.rounded(m.cream,-.43,2.77,.75,.70,.29,1.50,.13);
  for(const z of [.28,1.21])p.box(m.dark,-.43,2.918,z,.69,.026,.047);
  p.rounded(m.wood,0,1.42,5.48,1.65,.11,.41,.043);
  p.finish();
  const warm=new THREE.PointLight(0xffbc75,10,7,2);
  warm.position.set(.2,2.17,-.12);boat.add(warm);
  return boat;
}

function basin(scene, time, vessel) {
  const shader={
    uniforms:{tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null},time:{value:0},vessel:{value:null}},
    vertexShader:`uniform mat4 textureMatrix;varying vec4 vMirror;varying vec3 vWorld;
      void main(){vMirror=textureMatrix*vec4(position,1.);vWorld=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:noiseGLSL+`
      uniform sampler2D tDiffuse;uniform float time;uniform vec2 vessel;
      varying vec4 vMirror;varying vec3 vWorld;
      vec2 wave(vec2 p,vec2 dir,float k,float rate,float a){
        return dir*a*cos(dot(p,dir)*k+time*rate);
      }
      void main(){
        vec2 p=vWorld.xz;vec3 eye=normalize(cameraPosition-vWorld);
        float d=length(cameraPosition-vWorld);
        vec2 slope=wave(p,vec2(.96,.28),1.94,-1.74,.046)
          +wave(p,vec2(-.60,.80),3.65,-2.12,.029)+wave(p,vec2(.42,.91),6.92,-3.15,.017);
        float small=noise(p*vec2(4.8,9.3)+vec2(time*.32,-time*.41));
        slope+=(small-.5)*vec2(.034,.043)*exp(-d*.012);
        vec2 rel=p-vessel;
        float stern=rel.y-5.6;
        float wakeEdge=abs(rel.x)-1.16-max(stern,0.)*.247;
        float trail=smoothstep(-1.6,1.7,stern)*exp(-max(stern,0.)*.068);
        float ridge=exp(-abs(wakeEdge)*1.52)*trail;
        slope.x+=sin(wakeEdge*7.-time*2.3)*ridge*.15*sign(rel.x);
        vec2 uv=vMirror.xy/vMirror.w+slope*vec2(.37,.53);
        vec3 reflection=texture2D(tDiffuse,clamp(uv,.002,.998)).rgb*.54;
        reflection+=texture2D(tDiffuse,clamp(uv+vec2(.002,.003),.002,.998)).rgb*.24;
        reflection+=texture2D(tDiffuse,clamp(uv-vec2(.002,.003),.002,.998)).rgb*.22;
        vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
        float fresnel=.077+.90*pow(1.-max(0.,dot(normal,eye)),3.2);
        vec3 col=mix(vec3(.022,.052,.063),reflection,fresnel);
        vec3 dawn=normalize(vec3(-.96,.11,.25));
        col+=vec3(1.,.57,.34)*pow(max(0.,dot(normal,normalize(dawn+eye))),102.)*.25;
        float churn=exp(-abs(rel.x)*1.06)*trail*.82+ridge*.72;
        float foam=smoothstep(.34,.74,small*.75+.25*noise(p*19.-time*.83))*churn;
        col=mix(col,vec3(.30,.38,.38),min(.8,foam));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  };
  const water=new Reflector(new THREE.PlaneGeometry(151,208),{
    textureWidth:768,textureHeight:432,clipBias:.002,multisample:0,shader
  });
  water.rotation.x=-PI/2;water.position.set(-87.65,WATER_LEVEL,-10);
  water.material.uniforms.time=time;water.material.uniforms.vessel=vessel;scene.add(water);
  return water;
}

function crane(p,m,x,z,scale,hand) {
  const position=([dx,y,dz])=>[x+dx*scale,y*scale,z+dz*scale*hand];
  const truss=(a,b,r)=>p.rod(m.crane,position(a),position(b),r*scale,7);
  for(const side of [-1,1]) {
    for(const fore of [-1,1])truss([side*2,0,fore*2.1],[side*.91,16.4,fore*.91],.19);
    for(let i=0;i<4;i++){
      const a=1.94-i*.26,b=a-.26,y=i*4.0;
      truss([side*a,y,-a],[side*b,y+4,b],.071);
      truss([side*a,y,a],[side*b,y+4,-b],.071);
    }
    truss([side*.8,12.1,-4.7],[side*.78,13.9,17.5],.17);
    truss([side*.8,14.0,-4.7],[side*.78,15.0,17.5],.12);
    for(let j=0;j<8;j++){
      const at=-4.6+j*2.68;
      truss([side*.8,12.18+j*.20,at],[side*.80,14.0+(j+1)*.12,at+2.68],.064);
    }
    truss([side*.83,17.85,-.9],[side*.78,14.9,17.4],.034);
  }
  const at=position([0,13.0,-3.1]);p.box(m.crane,...at,2.9*scale,2.55*scale,3.1*scale);
  const lamp=position([0,17.95,-.7]);p.box(m.tail,...lamp,.15,.15,.15);
  const a=position([0,15,16.9]),b=position([0,7.9,16.9]);p.rod(m.dark,a,b,.031*scale,6);
}

function waterfront(p,m,halos) {
  const r=random(157);
  p.box(m.damp,-97,-.20,-11,38,1.67,177);
  for(let i=0;i<12;i++){
    const z=-81+i*13.2,h=4.4+r()*6.2,x=-101-r()*7;
    p.box(m.shed,x,h/2+.55,z,12+r()*7,h,10+r()*6);
    p.box(m.deck,x,h+.63,z,15,.18,14);
    for(let j=0;j<3;j++)p.box(j===1?m.harborLamp:m.warmTube,x+7.6,h*.71+.55,z-4+j*3.9,.067,.33,.93);
  }
  for(let i=0;i<26;i++){
    const z=-62+Math.floor(i/2)*8.5,x=-84.7-(i%2)*2.85;
    const tiers=1+Math.floor(r()*3);
    for(let j=0;j<tiers;j++){
      const metal=[m.boxRed,m.boxBlue,m.shed][Math.floor(r()*3)];
      p.box(metal,x,.69+j*2.37+1.15,z,2.52,2.29,6.5);
      for(let k=0;k<16;k++)p.box(metal,x+1.27,1.78+j*2.37,z-3.09+k*.407,.078,2.04,.11);
    }
  }
  crane(p,m,-78.6,-26.5,.94,1);crane(p,m,-89.4,32.4,1.27,-1);crane(p,m,-103.1,-60.3,.71,1);
  for(let z=-68;z<81;z+=16.5){
    p.rod(m.galvanized,[-79.3,.52,z],[-79.3,6.8,z],.082);
    p.box(m.harborLamp,-79.15,6.8,z,.32,.18,.47);
    halos.push([-78.95,6.8,z,2.5,1,.59,.32]);
  }
}

function quay(p,m,signs,halos) {
  p.box(m.concrete,-9.35,-.52,-5,5.83,1.32,62);
  p.box(m.paving,-9.31,.141,-5,5.77,.023,62);
  p.box(m.damp,-11.98,-.47,-5,.46,1.09,61.9);
  for(let z=-35;z<25;z+=1.2) {
    p.box(m.curb,-11.86,.136,z,.78,.105,1.184);
    p.box(m.yellow,-11.72,.192,z,.078,.009,1.15);
  }
  for(let z=-33;z<=24;z+=4.8) {
    p.rod(m.galvanized,[-11.73,.16,z],[-11.73,.97,z],.036,10);
    p.rod(m.rust,[-11.73,.16,z],[-11.73,.23,z],.085);
    p.pipe(m.chain,[[-11.73,.88,z],[-11.74,.70,z+1.2],[-11.74,.65,z+2.4],[-11.74,.70,z+3.6],[-11.73,.88,z+4.8]],.018,17);
  }
  for(const z of [-18.8,-4.1,11.8,20.4]){
    p.rounded(m.rust,-11.25,.209,z,.43,.12,.61,.05);
    p.rod(m.navy,[-11.25,.23,z],[-11.25,.57,z-.034],.128,18);
    p.rounded(m.navy,-11.25,.58,z-.06,.30,.113,.38,.05);
    p.add(m.rubber,new THREE.TorusGeometry(.345,.13,10,28),-12.28,-.22,z,1,1,1,0,PI/2);
  }
  // The stop occupies the landward half of the quay. Leave a clear path to the rail.
  const stopX=-5.23,stopZ=-1.66,yaw=1.04,nx=Math.sin(yaw),nz=Math.cos(yaw);
  p.rounded(m.curb,stopX,.204,stopZ,.47,.145,.42,.044);
  p.rod(m.galvanized,[stopX,.265,stopZ],[stopX,2.41,stopZ],.037,16);
  p.rod(m.cream,[stopX-nx*.030,2.32,stopZ-nz*.030],[stopX+nx*.030,2.32,stopZ+nz*.030],.305,48);
  const disc=new THREE.CircleGeometry(.297,64);
  for(const s of [-1,1])p.add(signs.stopFlag,disc,stopX+s*nx*.032,2.32,stopZ+s*nz*.032,1,1,1,0,yaw+(s<0?PI:0));
  disc.dispose();
  p.rounded(m.galvanized,stopX,1.35,stopZ,.318,.509,.082,.016,0,yaw);
  p.plane(signs.timetable,stopX+nx*.044,1.35,stopZ+nz*.044,.293,.474,yaw);
  const sx=-7.94,sz=4.56;
  for(const z of [sz-1.35,sz+1.35]){
    p.rounded(m.galvanized,sx,.99,z,.080,1.78,.080,.019);
    p.box(m.rust,sx,.16,z,.205,.084,.17);
  }
  p.rounded(m.pierBlue,sx,1.61,sz,.109,1.08,2.90,.036);
  p.plane(signs.station,sx+.058,1.61,sz,2.77,.982,PI/2);
  p.box(m.galvanized,sx,2.179,sz,.21,.045,3.02);
  for(const z of [5.89,8.77]){
    p.rod(m.galvanized,[-8.40,.16,z],[-8.40,2.91,z],.054);
    p.rod(m.galvanized,[-8.40,2.51,z],[-7.24,2.91,z],.038);
  }
  p.rounded(m.pierBlue,-7.95,2.96,7.33,2.42,.12,3.92,.047,0,0,-.035);
  p.box(m.warmTube,-8.12,2.875,7.34,.055,.041,1.15);
  for(let k=0;k<4;k++)p.rounded(m.wood,-8.11+k*.099,.63,7.27,.081,.067,2.42,.022);
  for(const z of [6.40,8.16])p.box(m.galvanized,-7.95,.37,z,.31,.46,.096);
  lifeRing(p,m,-11.70,1.08,5.13,.25);
  for(const z of [-12.1,5.76,22.4]){
    p.rod(m.galvanized,[-10.32,.15,z],[-10.32,3.83,z],.047);
    p.pipe(m.galvanized,[[-10.32,3.72,z],[-10.32,4.04,z],[-10.15,4.19,z],[-9.87,4.16,z],[-9.84,4.03,z]],.034,15);
    p.rounded(m.pierBlue,-9.84,4.0,z,.39,.11,.34,.04);
    p.box(m.harborLamp,-9.84,3.938,z,.24,.017,.22);
    halos.push([-9.84,3.91,z,1.62,1,.53,.25]);
  }
  for(const z of [-5.7,13.1]){
    for(let j=0;j<7;j++) {
      const r=.17+j*.017;
      p.add(m.rope,new THREE.TorusGeometry(r,.010,5,29),-11.05,.165+j*.004,z,1,.83,1,PI/2);
    }
    p.pipe(m.rope,[[-11.22,.165,z+.13],[-11.35,.158,z+.38],[-11.21,.158,z+.64],[-11.37,.16,z+.92]],.010);
  }
}

export function makeHarbor(world,base,signs,halos,time) {
  const group=new THREE.Group();world.add(group);
  const m={...base,deck:standard(0x616c66,.68,.22,{map:base.paint.map}),
    cream:standard(0xd5cdb8,.48,.26,{map:base.paint.map}),navy:standard(0x234450,.37,.47,{map:base.paint.map}),
    redLead:standard(0x733f32,.61,.21),rope:standard(0x937e5d,.85),
    chain:standard(0x514d45,.51,.66),orange:standard(0xd96d37,.48,.12),
    galvanized:standard(0x8e9c9b,.36,.68,{map:base.alloy.map}),
    pierBlue:standard(0x375a64,.47,.48,{map:base.paint.map}),wood:standard(0x907755,.65,.04,{map:base.enamel.map}),
    cabinGlass:standard(0x627472,.17,.38,{side:THREE.DoubleSide,transparent:true,opacity:.28,depthWrite:false}),
    crane:standard(0x915c4b,.64,.38,{map:base.concrete.map}),shed:standard(0x677b7b,.69,.33,{map:base.concrete.map}),
    boxRed:standard(0x85594b,.62,.35),boxBlue:standard(0x526572,.66,.31),
    starboard:luminous(0x75d1a1,2.7),harborLamp:luminous(0xffb574,3.8)};
  const parts=new Parts(group);
  waterfront(parts,m,halos);quay(parts,m,signs,halos);parts.finish();
  const boat=launch(m,signs);group.add(boat);
  const vessel={value:new THREE.Vector2()},sea=basin(group,time,vessel);
  const lamp=new THREE.PointLight(0xffbe83,15,13,2);
  lamp.position.set(-9.72,3.69,5.7);world.add(lamp);
  return function updateHarbor(t,busZ) {
    group.visible=busZ<112;
    sea.visible=busZ<33;
    boat.position.set(-32.4+(t-32)*.037,WATER_LEVEL+.041*Math.sin(t*1.24),6.3-(t-30)*.91);
    boat.rotation.set(.008*Math.sin(t*1.13),-.041,.013*Math.sin(t*.86+.9));
    vessel.value.set(boat.position.x,boat.position.z);
  };
}
