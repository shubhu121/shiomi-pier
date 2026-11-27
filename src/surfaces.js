import * as THREE from 'three';
import { luminous, random, standard, vec } from './geometry.js';

export function canvasTexture(w, h, draw, tile = false) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  if (tile) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function surface(kind) {
  const rand = random(717 + kind.length);
  const cloth = kind === 'cloth';
  const concrete = kind === 'concrete';
  const metal = kind === 'metal';
  return canvasTexture(256, 256, (g, w, h) => {
    const image = g.createImageData(w, h);
    const vertical = Array.from({ length: w }, () => rand());
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const weave = cloth ? 19 * Math.sin(x * Math.PI / 2) * Math.cos(y * Math.PI / 3) : 0;
        const stains = concrete ? 14 * Math.sin(x * 0.049 + Math.sin(y * 0.024)) + 11 * Math.sin(x * 0.11) : 0;
        const v = 198 + (rand() - 0.5) * (metal ? 13 : 36) + vertical[x] * (metal ? 27 : 14) + weave + stains;
        image.data[i] = v;
        image.data[i + 1] = v;
        image.data[i + 2] = v;
        image.data[i + 3] = 255;
      }
    }
    g.putImageData(image, 0, 0);
    for (let i = 0; i < (cloth ? 340 : 105); i++) {
      const x = rand() * w, y = rand() * h;
      g.strokeStyle = cloth ? 'rgba(203,221,196,.24)' : 'rgba(40,38,33,.13)';
      g.lineWidth = rand() * (concrete ? 3 : 0.7) + 0.35;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (cloth ? 2.5 : rand() * 2), y + rand() * (concrete ? 120 : cloth ? 2 : 34));
      g.stroke();
    }
    if (concrete) {
      for (let y = 0; y < h; y += 64) {
        g.fillStyle = 'rgba(15,20,24,.24)';
        g.fillRect(0, y, w, 1);
        for (let x = 24; x < w; x += 64) {
          g.beginPath();
          g.arc(x, y + 16, 1.7, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    if (cloth) {
      for (let i=0;i<415;i++) {
        const x=rand()*w,y=rand()*h;
        g.strokeStyle=i%3===0?'rgba(119,153,142,.30)':'rgba(45,67,65,.19)';
        g.lineWidth=.7+rand();
        g.beginPath();g.moveTo(x,y);g.lineTo(x+3,y-2);g.lineTo(x+5,y-1);g.stroke();
      }
    } else if (!concrete) {
      const shade=g.createLinearGradient(0,0,0,h);
      shade.addColorStop(0,'rgba(39,40,30,.12)');
      shade.addColorStop(.12,'transparent');shade.addColorStop(.79,'transparent');
      shade.addColorStop(1,'rgba(58,51,37,.13)');
      g.fillStyle=shade;g.fillRect(0,0,w,h);
    }
  }, true);
}

function makeEnvironment(renderer, scene) {
  // Strip lights and warm windows give brushed metal something to reflect inside the bus.
  const texture = canvasTexture(512, 256, (g, w, h) => {
    const gradient = g.createLinearGradient(0, 0, 0, h);
    [[0, '#62747b'], [.24, '#343e43'], [.47, '#182124'], [.66, '#343538'], [1, '#1b1c19']]
      .forEach(([at, col]) => gradient.addColorStop(at, col));
    g.fillStyle = gradient;
    g.fillRect(0, 0, w, h);
    for (const x of [58, 253, 314, 495]) {
      g.fillStyle = '#d6ddce';
      g.fillRect(x, 33, 7, 60);
    }
    g.fillStyle = '#cf9a65';
    for (let x = 0; x < w; x += 73) g.fillRect(x, 117, 19, 5);
  });
  texture.mapping = THREE.EquirectangularReflectionMapping;
  const generator = new THREE.PMREMGenerator(renderer);
  const environment = generator.fromEquirectangular(texture);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.42;
  generator.dispose();
  texture.dispose();
}

function moquette() {
  const r=random(903);
  return canvasTexture(384,384,(g,w,h)=>{
    const im=g.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const fibre=(r()-.5)*13+3*Math.sin(x*PI2/3)*Math.sin(y*PI2/4);
      const brushed=3*Math.sin(x*.046+Math.sin(y*.037))+2*Math.cos(y*.063);
      const i=(y*w+x)*4;
      im.data[i]=39+fibre+brushed;im.data[i+1]=73+fibre+brushed;im.data[i+2]=70+fibre+brushed;
      im.data[i+3]=255;
    }
    g.putImageData(im,0,0);
    const yarn=['#58817c','#76908a','#8c805f','#364d58'];
    for(let row=-1;row<13;row++)for(let col=-1;col<13;col++) {
      const x=col*32+(row%2)*16,y=row*32;
      for(let k=0;k<6;k++){
        g.fillStyle=yarn[(k+row+col+40)%4];g.globalAlpha=.29+r()*.27;
        const xx=x+k*1.6,yy=y+Math.abs(k-2)*1.8;
        g.fillRect(xx,yy,1.7,5.3);g.fillRect(xx+12,yy+14,1.5,2.8);
      }
    }
    g.globalAlpha=1;
  },true);
}
const PI2=Math.PI*2;

function floorFinish() {
  const r=random(405);
  const aggregate=canvasTexture(512,512,(g,w,h)=>{
    g.fillStyle='#646b68';g.fillRect(0,0,w,h);
    for(let i=0;i<42000;i++){
      const k=r(),size=.45+r()**2*2.4;
      g.fillStyle=k>.80?'rgba(177,181,167,.70)':k<.35?'rgba(42,47,44,.70)':'rgba(96,103,100,.67)';
      g.fillRect(r()*w,r()*h,size,size*(.40+r()*.57));
    }
    for(let i=0;i<170;i++){
      const x=r()*w,y=r()*h;
      g.strokeStyle='rgba(168,173,161,.26)';g.lineWidth=.58;
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+3,y+9,x-2+r()*9,y+r()*30);g.stroke();
    }
  },true);
  // This mask covers the whole deck. Each sole print has a separate heel and tread.
  const damp=canvasTexture(256,1024,(g,w,h)=>{
    g.fillStyle='#363636';g.fillRect(0,0,w,h);
    for(let i=0;i<260;i++){
      const x=w*(.25+.5*r()),y=r()*h,rad=4+r()*27;
      const smudge=g.createRadialGradient(x,y,0,x,y,rad);
      smudge.addColorStop(0,'rgba(204,204,204,.31)');smudge.addColorStop(1,'rgba(173,173,173,0)');
      g.fillStyle=smudge;g.fillRect(x-rad,y-rad,rad*2,rad*2);
    }
    for(let i=0;i<19;i++) {
      const x=w*(.51+.058*Math.sin(i*.69)+(i%2?.058:-.058)),y=53+i*49;
      g.save();g.translate(x,y);g.rotate((i%2?.13:-.11)+(r()-.5)*.28);
      for(let j=0;j<8;j++){
        const heel=j>5;if(j===5)continue;
        g.fillStyle='rgba(212,212,212,'+(.18+r()*.34)+')';
        const half=heel?3.9:4.8-Math.abs(j-2)*.44;
        g.fillRect(-half,j*3-10,half-.5,1.74);g.fillRect(.63,j*3-9.3,half-.5,1.67);
      }
      g.restore();
    }
  });
  damp.colorSpace=THREE.NoColorSpace;
  return {aggregate,damp};
}

export function makeSurfaces(renderer, scene) {
  makeEnvironment(renderer, scene);
  const grain = surface('enamel'), brush = surface('metal'), cloth = surface('cloth');
  const stone = surface('concrete');
  const cameraInBus = { value: vec(0, 1.5, 4) };
  const {aggregate,damp}=floorFinish();
  const floor = standard(0x838e87,.49,.07,{map:aggregate});
  floor.onBeforeCompile = shader => {
    shader.uniforms.cameraInBus = cameraInBus;
    shader.uniforms.dampDeck={value:damp};
    shader.vertexShader = 'varying vec3 vDeck;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vDeck = position;');
    shader.fragmentShader = 'uniform vec3 cameraInBus; uniform sampler2D dampDeck; varying vec3 vDeck;\n' + shader.fragmentShader
      .replace('#include <map_fragment>',`float wet=texture2D(dampDeck,vec2(vDeck.x/2.49+.5,vDeck.z/11.22+.5)).r;
        vec3 aggregate=texture2D(map,vDeck.xz*1.90).rgb;
        diffuseColor.rgb*=aggregate*mix(1.18,.66,wet);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(.64,.19,smoothstep(.18,.78,wet));`).replace(
      '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec2 reflected = vDeck.xz + (vDeck.xz - cameraInBus.xz) * (2.24 / max(.32, cameraInBus.y));
      float breakup = texture2D(map, vDeck.xz * vec2(2.4,1.9)).r;
      float streak = abs(abs(reflected.x + .75*(breakup-.15)+.038*sin(vDeck.z*24.)) - .62);
      float lane = 1.0 - smoothstep(.42, 1.10, abs(vDeck.x));
      float along = reflected.y - (reflected.x > 0. ? .20 : 0.);
      float nearest = min(min(abs(along+4.02),abs(along+1.01)),min(abs(along-1.89),abs(along-4.67)));
      float bulbs = 1.-smoothstep(.27,.99,nearest);
      float reflection = (.049 * exp(-streak*streak*3.) + .36 * exp(-streak*streak*mix(18.,125.,wet))) * bulbs;
      totalEmissiveRadiance += vec3(.80,.88,.83) * reflection * wet * (.40+breakup*1.7) * lane;
      diffuseColor.rgb *= mix(.40, 1.0, lane);`);
  };
  const glassMap = canvasTexture(512, 512, (g, w, h) => {
    const rand = random(772);
    g.fillStyle = '#242b2c';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 740; i++) {
      const x = rand() * w, y = rand() * h, r = .25 + rand() ** 3 * 2;
      g.fillStyle = 'rgba(182,205,202,' + (.07 + rand() * .32) + ')';
      g.beginPath();
      g.ellipse(x, y, r * .76, r * 1.25, -.17, 0, Math.PI * 2);
      g.fill();
      if (r > 1.45) {
        g.strokeStyle = 'rgba(172,193,190,.13)';
        g.lineWidth = .55;
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x + 1, y + 7, x - 2, y + 14, x - 1, y + 30 * rand());
        g.stroke();
      }
    }
  });
  const glass = standard(0x9aaaa6, .12, .32, {
    map: glassMap, transparent: true, opacity: .18, side: THREE.DoubleSide, depthWrite: false,
  });
  glass.forceSinglePass = true;
  glass.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float bead = texture2D(map, vMapUv).r;
      float grazing = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0);
      float stripe = exp(-100.0 * abs(vMapUv.y - .80 + .09 * normalize(vViewPosition).y));
      diffuseColor.a = .075 + .22 * grazing + min(.47,bead*1.6);
      totalEmissiveRadiance += vec3(.40,.49,.48)*(bead*.79 + stripe*grazing*.5);`);
  };
  const mat = {
    cameraInBus, floor, glass,
    enamel: standard(0xa7aca0, .52, .16, { map: grain }),
    ceiling: standard(0x93978a, .69, .11, { map: grain }),
    ivory: standard(0xc5c7ae, .46, .09, { map: grain }),
    metal: standard(0xb7c1be, .28, .78, { map: brush }),
    alloy: standard(0x989e9a, .4, .57, { map: brush }),
    galvanized: standard(0x8a9693,.47,.58,{map:brush}),
    paint: new THREE.MeshPhysicalMaterial({color:0xbec8c1,roughness:.37,metalness:.21,map:brush,clearcoat:.57,clearcoatRoughness:.25}),
    green: standard(0x215867, .36, .28, { map: brush }),
    pinstripe: standard(0x478981,.44,.15,{map:brush}),
    seatShell: standard(0x475b5e,.59,.06,{map:grain}),
    handhold: new THREE.MeshPhysicalMaterial({color:0xc89b53,roughness:.49,metalness:.055,clearcoat:.21,clearcoatRoughness:.41}),
    bellCord: standard(0xc6b171,.85),
    jade: new THREE.MeshPhysicalMaterial({map:moquette(),roughness:.96,metalness:0,
      bumpMap:cloth,bumpScale:.002,sheen:.64,sheenRoughness:.86,sheenColor:0x779a92}),
    piping: standard(0x3a5c58, .81, .01),
    uniform:standard(0x253440,.88),skin:standard(0xa47d65,.78),hair:standard(0x272620,.93),
    coat:standard(0x515a50,.86,.015,{bumpMap:cloth,bumpScale:.0015}),
    knit:standard(0x9d8061,.96,0,{map:cloth,bumpMap:cloth,bumpScale:.0014}),
    rubber: standard(0x202420, .83, .02, { map: grain }),
    dark: standard(0x333b39, .56, .35, { map: brush }),
    black: standard(0x151c1d, .43, .27),
    strap: standard(0xcacaba, .49, .02, { map: cloth }),
    yellow: standard(0xb69959, .47, .3, { map: brush }),
    red: standard(0x67372a, .45, .15),
    tube: luminous(0xe7f5ed, 4.3), warmTube: luminous(0xffe6a2, 2.0),
    amber: luminous(0xffa65c, 4.3), tail: luminous(0xff4633, 3.0),
    turnLeft: standard(0xb07538,.25,.15,{emissive:0xff9c36,emissiveIntensity:.13}),
    turnRight: standard(0xb07538,.25,.15,{emissive:0xff9c36,emissiveIntensity:.13}),
    brakeLens: standard(0x9a332a,.32,.16,{emissive:0xf24b33,emissiveIntensity:.67}),
    led: luminous(0xf08f42, 1.55), white: luminous(0xe0eff6, 5),
    concrete: standard(0x59615f, .68, .16, { map: stone, bumpMap: stone, bumpScale: .09 }),
    paving: standard(0x90918a,.55,.12,{map:stone}),
    damp: standard(0x343d3c, .37, .31, { map: stone }),
    curb: standard(0x777a70, .62, .16, { map: stone }),
    rust: standard(0x634331, .65, .48, { map: stone }),
    tactile: standard(0xaf8f58, .55, .12, { map: grain }),
  };
  mat.paving.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 vPave;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vPave=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader='varying vec2 vPave;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 seams=abs(fract(vPave/vec2(1.26,.82))-.5);
      float grooves=1.-smoothstep(.005,.022,min(.5-seams.x,.5-seams.y));
      float grain=texture2D(map,vPave*.74).r, fleck=texture2D(map,vPave*4.2).r;
      diffuseColor.rgb*=mix(.44,.87,grain)*mix(.82,1.13,fleck)*(1.-.44*grooves);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=.29+.33*grain+.16*grooves;`);
  };
  mat.ceiling.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 vCeiling;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vCeiling=position.xz;');
    s.fragmentShader='varying vec2 vCeiling;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float gap=abs(abs(vCeiling.x)-.612);
       float along=vCeiling.y-(vCeiling.x>0.?.20:0.);
       float nearLamp=min(min(abs(along+4.02),abs(along+1.01)),min(abs(along-1.89),abs(along-4.67)));
       float bounce=(.016+.094*exp(-gap*gap*8.-nearLamp*nearLamp*2.))*texture2D(map,vMapUv).r;
       totalEmissiveRadiance+=vec3(.78,.82,.72)*bounce;`);
  };
  return mat;
}

// Two local radiance probes record the finished cabin. Correcting the ray to the
// cabin bounds keeps reflections attached to the opposite seat or rail as the camera moves.
export function captureCabin(renderer,scene,bus,m) {
  const panes=[];
  bus.root.traverse(o=>{if(o.material===m.glass)panes.push(o);});
  const background=scene.background,fog=scene.fog;
  const originalEye=m.cameraInBus.value.clone();
  scene.fog=null;scene.background=new THREE.Color(0x273237);
  panes.forEach(p=>p.visible=false);
  const textures=[];
  for(const z of [-2.66,2.66]) {
    const target=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType,generateMipmaps:true,
      minFilter:THREE.LinearMipmapLinearFilter});
    const probe=new THREE.CubeCamera(.035,16,target);
    probe.position.set(0,1.37,z);m.cameraInBus.value.copy(probe.position);
    probe.update(renderer,scene);textures.push(target.texture);
  }
  scene.fog=fog;scene.background=background;panes.forEach(p=>p.visible=true);
  m.cameraInBus.value.copy(originalEye);
  const pmrem=new THREE.PMREMGenerator(renderer), metalEnvironment=pmrem.fromCubemap(textures[1]);
  for(const material of [m.metal,m.alloy]){
    material.envMap=metalEnvironment.texture;material.envMapIntensity=.84;
  }
  pmrem.dispose();
  return textures;
}

function dropletNormals() {
  const size=512,r=random(177),data=new Uint8Array(size*size*4);
  for(let i=0;i<data.length;i+=4) {data[i]=128;data[i+1]=128;data[i+3]=255;}
  for(let i=0;i<1150;i++) {
    const cx=r()*size,cy=r()*size,rx=.6+Math.pow(r(),3.4)*4.4,ry=rx*(1+r()*.69);
    for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){
      const v=(y+.5-cy)/ry,u=(x+.5-cx)/rx+.10*v*v;
      const d=u*u+v*v;if(d>=1)continue;
      const p=4*(((y+size)%size)*size+((x+size)%size));
      const edge=Math.min(1,(1-d)*3.5),height=Math.sqrt(1-d);
      data[p]=128+Math.round(110*u*edge);data[p+1]=128+Math.round(110*v*edge);
      data[p+2]=Math.round(255*height*edge);
    }
  }
  const tex=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.generateMipmaps=true;
  tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.needsUpdate=true;
  return tex;
}

export function interiorGlass(m,streetTexture,probes) {
  return new THREE.ShaderMaterial({
    side:THREE.DoubleSide,
    uniforms:{street:{value:streetTexture},beads:{value:dropletNormals()},front:{value:probes[0]},rear:{value:probes[1]},
      worldToCabin:{value:new THREE.Matrix4()},cameraInBus:m.cameraInBus,speed:{value:1},time:{value:0}},
    vertexShader:`uniform mat4 worldToCabin;varying vec2 vPane;varying vec3 vLocal,vNormal;varying vec4 vClip;
      void main(){vec4 world=modelMatrix*vec4(position,1.);vLocal=(worldToCabin*world).xyz;
        vNormal=normalize(mat3(worldToCabin)*mat3(modelMatrix)*normal);
        vPane=uv;vClip=projectionMatrix*viewMatrix*world;gl_Position=vClip;}`,
    fragmentShader:`uniform sampler2D street,beads;uniform samplerCube front,rear;
      uniform float speed,time;uniform vec3 cameraInBus;
      varying vec2 vPane;varying vec3 vLocal,vNormal;varying vec4 vClip;
      float rand(float x){return fract(sin(x*129.3)*1742.84);}
      vec3 rivulet(vec2 uv){
        float col=floor(uv.x*6.8), f=rand(col+15.);
        float cycle=fract(time*(.12+f*.18)+f*3.7);
        float y=fract(uv.y*.87+cycle*cycle+rand(col+8.));
        float x=fract(uv.x*6.8)-(.25+.43*f+.06*sin(uv.y*13.+col)+speed*.08*y);
        float trail=(1.-smoothstep(.006,.021,abs(x)))*smoothstep(.01,.07,y)*(1.-smoothstep(.08,.30,y));
        vec2 cell=vec2(x/.044,(min(y,1.-y))/.012);float shape=1.-smoothstep(.33,1.,length(cell));
        return vec3(vec2(cell.x,cell.y*sign(.50-y))*shape+.18*vec2(sign(x)*trail,0.),max(shape,trail*.41));
      }
      void main(){
        vec2 uv=vClip.xy/vClip.w*.5+.5;
        vec3 n=normalize(vNormal),eyeRay=normalize(vLocal-cameraInBus);
        bool side=abs(n.x)>.76;
        vec2 metres=vec2(side?vLocal.z:vLocal.x,vLocal.y);
        vec3 wet=texture2D(beads,metres*vec2(1.52,1.57)).rgb;
        vec3 drops=vec3((wet.rg-.502)*2.,wet.b)+rivulet(metres);
        if(!side && vLocal.z<0.){
          float clean=0.;
          for(int i=0;i<2;i++){
            vec2 p=vLocal.xy-vec2(-.83+float(i)*1.10,.854);
            float a=atan(p.y,p.x),len=length(p);
            clean=max(clean,smoothstep(.26,.33,len)*(1.-smoothstep(.89,.95,len))*
              smoothstep(.40,.47,a)*(1.-smoothstep(1.80,1.87,a)));
          }
          drops*=1.-clean*(.98-.18*fract(time/3.62));
        }
        float fresnel=.039+.79*pow(1.-abs(dot(n,eyeRay)),4.);
        vec2 pane=clamp(vPane,0.,1.);
        float edge=1.-smoothstep(.0,.083,min(min(pane.x,pane.y),min(1.-pane.x,1.-pane.y)));
        uv+=drops.xy*vec2(.024,.034);
        float smear=.00065+(side?.0044:.0005)*speed+edge*.0014;
        vec3 through=texture2D(street,uv).rgb*.52;
        through+=texture2D(street,uv+vec2(smear,.0004)).rgb*.28;
        through+=texture2D(street,uv-vec2(smear*1.4,.0005)).rgb*.20;
        vec3 ray=reflect(eyeRay,n);
        vec3 safe=sign(ray+1e-7)*max(abs(ray),vec3(.0001));
        vec3 farPlane=mix(vec3(-1.24,.01,-5.70),vec3(1.24,2.20,5.57),step(vec3(0.),ray));
        vec3 hitT=(farPlane-clamp(vLocal,vec3(-1.235,.02,-5.69),vec3(1.235,2.19,5.56)))/safe;
        vec3 hit=vLocal+ray*min(hitT.x,min(hitT.y,hitT.z));
        vec3 reflectF=textureCube(front,hit-vec3(0,1.37,-2.66)).rgb;
        vec3 reflectR=textureCube(rear,hit-vec3(0,1.37,2.66)).rgb;
        vec3 reflected=mix(reflectF,reflectR,smoothstep(-1.40,1.40,vLocal.z));
        vec3 color=through*vec3(.88,.94,.92)*(1.-fresnel)*(1.-edge*.085)+reflected*fresnel*.86;
        color+=vec3(.50,.58,.57)*max(0.,drops.x*.60-drops.y*.72)*drops.z*(.09+.63*max(through.r,through.g));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  });
}
