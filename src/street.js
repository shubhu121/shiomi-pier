import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { Parts, PI, random, smooth, standard } from './geometry.js';
import { canvasTexture } from './surfaces.js';
import { makeHarbor } from './harbor.js';
import { noiseGLSL } from './weather.js';
import { roadCenter, roadHeading, roadPoint } from './route.js';
import { shops, shopfront, taxi } from './streetlife.js';

function road(scene, uniforms) {
  const vertices=[], uvs=[], indices=[];
  for(let z=-100,i=0;z<=316;z+=2,i++) {
    const left=roadPoint(z,-4.35),right=roadPoint(z,4.35);
    vertices.push(left.x,-left.z,0,right.x,-right.z,0);
    uvs.push(-4.35,z,4.35,z);
    if (i) {
      const a=2*i;
      indices.push(a-2,a,a-1,a,a+1,a-1);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geo.setIndex(indices);
  const shader={
    uniforms:{...uniforms,tDiffuse:{value:null},color:{value:null},textureMatrix:{value:null}},
    vertexShader:`uniform mat4 textureMatrix; varying vec4 vMirror; varying vec2 vRoad; varying vec3 vWorld;
      void main(){ vRoad=uv; vWorld=(modelMatrix*vec4(position,1.)).xyz; vMirror=textureMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:noiseGLSL+`
      uniform vec2 busXZ; uniform float busYaw,mirrorOn; uniform sampler2D tDiffuse;
      varying vec4 vMirror; varying vec2 vRoad; varying vec3 vWorld;
      void main() {
        float x=vRoad.x,z=vRoad.y;
        float tyreTrack=exp(-pow((mod(x+1.08,2.15)-1.075)/.28,2.));
        float wetField=noise(vRoad*vec2(.91,.33))*.54+noise(vRoad*2.1)*.30+noise(vRoad*8.2)*.16;
        float puddles=smoothstep(.36,.64,wetField-tyreTrack*.068);
        float grit=noise(vRoad*vec2(112.,76.));
        vec3 col=vec3(.036,.040,.040)*(.59+grit*.56-puddles*.30);
        if(mirrorOn>.5){
          vec2 reflUV=vMirror.xy/vMirror.w+vec2((grit-.5)*.003,(wetField-.5)*.017);
          vec2 spread=(1.-puddles)*vec2(.0015,.0045);
          vec3 reflected=texture2D(tDiffuse,reflUV).rgb*.52
            +.24*(texture2D(tDiffuse,reflUV+spread).rgb+texture2D(tDiffuse,reflUV-spread).rgb);
          col+=reflected*(.048+.40*puddles)*(.74+.26*grit);
        }
        float footprint=max(.007,fwidth(x));
        float center=(1.-smoothstep(.041,.041+footprint,abs(x)))*step(mod(z+3.,8.),3.5);
        float verge=1.-smoothstep(.04,.04+footprint,abs(abs(x)-4.05));
        float cross=(1.-smoothstep(1.42,1.48,abs(mod(z+24.,97.)-46.)))*step(.38,mod(x+4.35,.84));
        float chips=smoothstep(.16,.47,.42*noise(vRoad*28.)+.58*grit);
        float paint=max(max(center,verge),cross)*(.37+.63*chips);
        col=mix(col,vec3(.30,.31,.276),paint*.72);
        for (int side=0;side<2;side++) {
          float s=float(side)*2.-1.;
          float lz=mod(z+12.-float(side)*11.,24.)-12.;
          float spill=exp(-abs(lz)*.32)*exp(-abs(x-s*4.2)*.54);
          float smear=exp(-abs(lz)*.205)*exp(-abs(x-s*2.92)*1.3);
          col+=vec3(1.,.42,.143)*(spill*.14+smear*puddles*.15);
        }
        vec2 offset=vWorld.xz-busXZ;
        vec2 local=vec2(cos(busYaw)*offset.x-sin(busYaw)*offset.y,sin(busYaw)*offset.x+cos(busYaw)*offset.y);
        float ahead=-local.y;
        float width=.49+max(ahead-5.,0.)*.15;
        float beam=0.;
        for(int i=0;i<2;i++) {
          float side=float(i)*2.-1.;
          beam+=exp(-pow((local.x-side*(.94+.044*max(ahead-5.,0.)))/width,2.));
        }
        beam*=smoothstep(5.2,7.8,ahead)*(1.-smoothstep(7.,32.,ahead));
        col+=vec3(.41,.43,.36)*beam*(.13+.17*puddles+.53*paint);
        float chassis=(1.-smoothstep(.59,1.60,abs(local.x)))*(1.-smoothstep(4.86,6.09,abs(local.y)));
        float tyre=length(vec2((abs(local.x)-1.18)*2.,min(abs(local.y+3.55),abs(local.y-3.42))));
        col*=1.-max(chassis*.76,(1.-smoothstep(.07,.70,tyre))*.90);
        float d=length(vWorld-cameraPosition);
        col=mix(col,vec3(.147,.165,.178),1.-exp(-d*d*.000169));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  };
  const mesh=new Reflector(geo,{textureWidth:512,textureHeight:320,multisample:0,clipBias:.003,shader});
  mesh.rotation.x=-PI/2;
  for(const key of Object.keys(uniforms)) mesh.material.uniforms[key]=uniforms[key];
  const reflect=mesh.onBeforeRender;
  mesh.onBeforeRender=function(...args) { if(uniforms.mirrorOn.value>.5) reflect.apply(this,args); };
  scene.add(mesh);
}

function facade(seed) {
  function draw(g,w,h,emission) {
    const r=random(seed);
    g.fillStyle=emission?'black':['#545959','#676459','#4e585c'][seed%3];
    g.fillRect(0,0,w,h);
    for(let row=0;row<6;row++) {
      const y=row*88;
      if(!emission) {
        g.fillStyle='#3f4746'; g.fillRect(0,y,w,5);
        g.fillStyle='#82837b'; g.fillRect(0,y+6,w,2);
      }
      for(let j=0;j<8;j++) {
        const x=j*80+10, glow=r(), shutter=r(), blind=r();
        if(!emission) {
          g.fillStyle='#252b2c'; g.fillRect(x-4,y+19,58,47);
          g.fillStyle='#98998e'; g.fillRect(x-4,y+62,59,4);
        }
        g.fillStyle=glow>.78 ? (emission?'#a69264':'#d4c29c') :
          glow>.64?(emission?'#6e827e':'#a5b7ad'):(emission?'#000':'#283335');
        g.fillRect(x,y+22,51,38);
        if(shutter>.32) {
          g.fillStyle=emission?'rgba(0,0,0,.66)':'rgba(46,45,36,.57)';
          g.fillRect(x,y+22,51,4+blind*22);
        }
        g.fillStyle=emission?'black':'#363d3e'; g.fillRect(x+24,y+22,3,39);
        if(!emission) {
          g.fillStyle='rgba(18,22,22,.18)'; g.fillRect(x+36,y+66,3,18);
          if(blind>.72) {
            g.fillStyle='#838780'; g.fillRect(x+41,y+68,21,12);
            g.fillStyle='#404747'; g.fillRect(x+45,y+72,14,4);
          }
        }
      }
    }
  }
  const map=canvasTexture(640,528,(g,w,h)=>draw(g,w,h,false),true);
  const emissiveMap=canvasTexture(640,528,(g,w,h)=>draw(g,w,h,true),true);
  const wall=standard(0xb1b8b8,.66,.12,{map,emissiveMap,emissive:0xffead0,emissiveIntensity:.56});
  wall.userData.tileMetres=[18,17.1];
  return wall;
}

function blockFrame(station) {
  return new THREE.Matrix4().makeRotationY(roadHeading(station)).setPosition(roadCenter(station),0,station);
}
function ribbon(scene,m,a,b,yA,yB) {
  const pos=[],uv=[],index=[];
  for(let z=-100,i=0;z<=316;z+=2,i++){
    const l=roadPoint(z,a),r=roadPoint(z,b);
    pos.push(l.x,yA,l.z,r.x,yB,r.z);uv.push(a,z*.5,b,z*.5);
    if(i){const j=i*2;index.push(j-2,j,j-1,j,j+1,j-1);}
  }
  const g=new THREE.BufferGeometry();g.setIndex(index);
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();const mesh=new THREE.Mesh(g,m);mesh.receiveShadow=true;scene.add(mesh);
}
function town(scene,m,halos) {
  const walls=[facade(13),facade(101),facade(27),facade(38)],stores=shops(),rand=random(773);
  // Continuous land under the streets also closes the alleys behind the foreground buildings.
  const ground=new Parts(scene);
  ground.box(m.damp,91,-.40,104,206,.68,448);
  ground.box(m.damp,-55,-.40,198,111,.68,326);
  for(const z of [-94,309]){
    const x=roadCenter(z);
    for(let j=-2;j<=2;j++)ground.box(walls[(j+2)%4],x+j*11,4.38,z+1.31*j,10.4,8.8,8.3);
  }
  ground.finish();
  for(const side of [-1,1]){
    ribbon(scene,m.curb,side*4.35,side*4.35,side<0?.141:.0,side<0?.0:.141);
    ribbon(scene,m.curb,side<0?-4.62:4.35,side<0?-4.35:4.62,.143,.143);
    ribbon(scene,m.paving,side<0?-8.85:4.62,side<0?-4.62:8.85,.133,.133);
  }
  for(let block=-3;block<8;block++) {
    const group=new THREE.Group();scene.add(group);const p=new Parts(group);
    for(let j=0;j<4;j++){
      const z=block*40+j*10;
      p.frame=blockFrame(z+5);
      const span=Math.hypot(10,roadCenter(z+10)-roadCenter(z));
      for(const s of [-1,1]){
        if(s<0 && z<32 && z>-85)continue;
        const w=span*(.73+rand()*.20),height=6+Math.floor(rand()*4)*2.85,depth=5.5+rand()*3;
        const x=s*(8.80+depth/2+rand()*.94),face=x-s*(depth/2+.018);
        p.box(walls[Math.floor(rand()*walls.length)],x,height*.5,0,depth,height,w);
        p.box(m.damp,x,height+.10,0,depth+.28,.20,w+.29);
        for(let y=3.18;y<height-.35;y+=2.85){
          p.box(m.curb,face-s*.12,y,0,.39,.116,w+.077);
          if((j+block+9)%3===0) {
            p.box(m.damp,face-s*.41,y+.15,0,.85,.25,w*.82);
            p.rod(m.galvanized,[face-s*.82,y+.83,-w*.39],[face-s*.82,y+.83,w*.39],.022,7);
            for(let zz=-w*.38;zz<w*.39;zz+=.72)p.box(m.galvanized,face-s*.82,y+.54,zz,.023,.60,.023);
          }
        }
        const kind=(j+block*3+(s>0?2:0)+24)%4;
        if(j!==2 || block%2===0)shopfront(p,m,stores,s,face,w,kind,j===1);
        if(j===2){
          p.rod(m.rust,[face-s*.09,.18,w*.42],[face-s*.09,height-.25,w*.42],.041);
          p.box(m.alloy,face-s*.15,1.01,-w*.31,.28,1.10,.52);
        }
      }
    }
    p.finish();
    group.traverse(o=>{if(o.isMesh && o.material.isMeshStandardMaterial && !o.material.transparent){
      o.castShadow=true;o.receiveShadow=true;
    }});
  }
  const p=new Parts(scene);
  for(const s of [-1,1]) {
    for(let base=-72;base<290;base+=24){
      const z=base+(s>0?11:0),x=s*4.98;
      if(s<0 && z===0)continue;
      p.frame=blockFrame(z);
      p.rod(m.damp,[x,.13,0],[x,.67,0],.104);
      p.rod(m.galvanized,[x,.56,0],[x,4.90,0],.056);
      p.pipe(m.galvanized,[[x,4.70,0],[x,4.99,0],[x-s*.17,5.14,0],[x-s*.92,5.14,0]],.045,10);
      p.rounded(m.dark,x-s*.92,5.10,0,.55,.127,.28,.051);
      p.box(m.amber,x-s*.93,5.024,0,.423,.027,.192);
      const pt=roadPoint(z,x-s*.93);halos.push([pt.x,4.99,pt.z,2.08,1,.48,.21]);
      if(z>25){
        p.box(m.dark,s*4.57,.151,.65,.26,.029,.48);
        for(let k=0;k<6;k++)p.box(m.alloy,s*4.57,.170,.48+k*.063,.212,.011,.015);
      }
    }
    p.frame=null;
    for(let z=36;z<294;z+=18){
      const pole=roadPoint(z,s*6.89),next=roadPoint(z+18,s*6.89);
      p.rod(m.curb,[pole.x,.13,pole.z],[pole.x,7.3,pole.z],.090);
      p.box(m.dark,pole.x,6.94,pole.z,1.10,.073,.068);
      for(const w of [-.39,0,.39])p.pipe(m.black,[[pole.x+w,7.03,pole.z],
        [(pole.x+next.x)*.5+w,6.56,(pole.z+next.z)*.5],[next.x+w,7.03,next.z]],.012,10);
    }
  }
  p.finish();
}


function glows(scene,data,height) {
  const positions=[], colors=[], radius=[];
  for(const [x,y,z,r,red,green,blue] of data) {
    positions.push(x,y,z); colors.push(red,green,blue); radius.push(r);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('tint',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('radius',new THREE.Float32BufferAttribute(radius,1));
  const mat=new THREE.ShaderMaterial({
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,uniforms:{height},
    vertexShader:`attribute float radius; attribute vec3 tint; varying vec3 vTint; uniform float height;
      void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vTint=tint*exp(-max(0.,-mv.z)*.023);
        gl_Position=projectionMatrix*mv;gl_PointSize=clamp(radius*height*.5*projectionMatrix[1][1]/max(.1,-mv.z),1.,200.);}`,
    fragmentShader:`varying vec3 vTint;
      void main(){float r=length(gl_PointCoord-.5)*2.; if(r>=1.) discard;
        float glow=(exp(-r*5.9)-.00274)*.66;
        gl_FragColor=vec4(vTint,glow);
        #include <colorspace_fragment>
      }`
  });
  scene.add(new THREE.Points(geo,mat));
}

function rainfall(scene,uniforms) {
  const seeds=[], ends=[], r=random(26);
  for(let i=0;i<1800;i++) {
    const point=[r()*32,r()*14,r()*36];
    seeds.push(...point,...point); ends.push(0,.52+r()*.59);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(seeds,3));
  geo.setAttribute('end',new THREE.Float32BufferAttribute(ends,1));
  const mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:`attribute float end; uniform float time,busYaw; uniform vec2 busXZ; varying float vLight;
      void main(){
        vec3 span=vec3(32.,14.,36.);
        vec3 falling=position+vec3(time*.70,-time*10.5,time*.16);
        vec3 p=mod(falling-cameraPosition+span*.5,span)-span*.5+cameraPosition;
        p+=end*vec3(-.027,.31,-.006);
        vec2 offset=p.xz-busXZ;
        vec2 cabin=vec2(cos(busYaw)*offset.x-sin(busYaw)*offset.y,sin(busYaw)*offset.x+cos(busYaw)*offset.y);
        float outside=max(abs(cabin.x)-1.46,abs(cabin.y)-5.87);
        vLight=step(.07,p.y)*max(step(3.17,p.y),step(0.,outside))*(1.-smoothstep(9.,19.,length(p-cameraPosition)));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying float vLight;void main(){gl_FragColor=vec4(.43,.55,.60,vLight*.115);
      #include <colorspace_fragment>
    }`
  });
  const mesh=new THREE.LineSegments(geo,mat); mesh.frustumCulled=false; scene.add(mesh);
}

export function makeStreet(scene,m,signs) {
  const time={value:0}, busXZ={value:new THREE.Vector2()}, height={value:720};
  const mirrorOn={value:0},busYaw={value:0};
  const halo=[];
  road(scene,{busXZ,busYaw,mirrorOn});
  town(scene,m,halo);
  const updateHarbor=makeHarbor(scene,m,signs,halo,time);
  const updateTaxi=taxi(scene,m);
  glows(scene,halo,height); rainfall(scene,{time,busXZ,busYaw});
  const passing=new THREE.SpotLight(0xffb075,0,16,1.12,.72,2);
  passing.castShadow=true; passing.shadow.mapSize.set(512,512);
  passing.shadow.camera.layers.enable(1);
  passing.shadow.camera.near=.3; passing.shadow.camera.far=16;
  passing.shadow.bias=-.0006; passing.shadow.normalBias=.012;
  scene.add(passing,passing.target);
  return {height,
    update(t,travel,roadView) {
      time.value=t; busXZ.value.set(travel.x,travel.z);
      mirrorOn.value=roadView && travel.station>34 ? 1 : 0;
      busYaw.value=travel.yaw;
      updateHarbor(t,travel.station); updateTaxi(t);
      const lampZ=Math.round(travel.station/24)*24;
      const bulb=roadPoint(lampZ,-4.05), centre=roadPoint(lampZ,-1.42);
      passing.position.set(bulb.x,4.97,bulb.z);
      passing.target.position.set(centre.x,.53,centre.z);
      passing.target.updateMatrixWorld();
      passing.intensity=lampZ===0?0:54*(1-smooth(8.9,12,Math.abs(travel.station-lampZ)));
    }
  };
}
