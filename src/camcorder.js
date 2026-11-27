import * as THREE from 'three';

const vertex=`varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

function pass(fragment,uniforms) {
  return new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,
    depthTest:false,depthWrite:false,blending:THREE.NoBlending});
}
function target(depth=false) {
  return new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:depth,
    minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false});
}

export function camcorder(renderer) {
  const capture=target(true), street=target(true), bright=target(), horizontal=target(), glow=target();
  capture.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
  const gl=renderer.getContext(),samples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES);
  capture.samples=Array.from(samples).filter(n=>n>=2 && n<=4).pop()||0;
  const shade=target();
  const stage=new THREE.Scene(), camera=new THREE.Camera();
  const triangle=new THREE.BufferGeometry();
  triangle.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  triangle.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,2,0,0,2],2));
  const uniforms={frame:{value:capture.texture},bloom:{value:glow.texture},shade:{value:shade.texture},
    depth:{value:capture.depthTexture},clip:{value:new THREE.Vector2()},
    pixels:{value:new THREE.Vector2(1280,720)},time:{value:0},exposure:{value:1},dropout:{value:0}};
  const prefilter=pass(`varying vec2 vUv;uniform sampler2D source;uniform vec2 texel;
    void main(){
      vec3 c=texture2D(source,vUv+texel).rgb+texture2D(source,vUv-texel).rgb;
      c+=texture2D(source,vUv+vec2(texel.x,-texel.y)).rgb+texture2D(source,vUv+vec2(-texel.x,texel.y)).rgb;
      c*=.25; gl_FragColor=vec4(c*smoothstep(.58,1.6,max(c.r,max(c.g,c.b))),1.);
    }`,{source:{value:capture.texture},texel:{value:new THREE.Vector2()}});
  const blur=pass(`varying vec2 vUv; uniform sampler2D source; uniform vec2 stride;
    vec3 sampleLight(vec2 uv){return texture2D(source,uv).rgb;}
    void main(){
      vec3 c=sampleLight(vUv)*.227027;
      c+=(sampleLight(vUv+stride*1.384615)+sampleLight(vUv-stride*1.384615))*.316216;
      c+=(sampleLight(vUv+stride*3.230769)+sampleLight(vUv-stride*3.230769))*.070270;
      gl_FragColor=vec4(c,1.);
    }`,{source:{value:null},stride:{value:new THREE.Vector2()}});
  const occlusion=pass(`varying vec2 vUv;uniform sampler2D depth;
    uniform vec2 texel,focal;uniform mat4 inverseLens;
    vec3 viewPoint(vec2 uv){
      vec4 p=inverseLens*vec4(uv*2.-1.,texture2D(depth,uv).r*2.-1.,1.);return p.xyz/p.w;
    }
    void main(){
      vec3 p=viewPoint(vUv);float z=-p.z;
      if(z>32.){gl_FragColor=vec4(1.,z,0.,1.);return;}
      vec3 l=p-viewPoint(vUv-vec2(texel.x,0.)),r=viewPoint(vUv+vec2(texel.x,0.))-p;
      vec3 d=p-viewPoint(vUv-vec2(0.,texel.y)),u=viewPoint(vUv+vec2(0.,texel.y))-p;
      vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(u.z)?d:u));
      float phase=6.283185*fract(dot(floor(gl_FragCoord.xy),vec2(.7548777,.5698403)));
      vec2 radius=min(focal*(.32/max(.24,z)),vec2(.13));float sum=0.;
      for(int i=0;i<10;i++){
        float j=float(i),a=2.399963*j+phase;
        vec3 v=viewPoint(clamp(vUv+vec2(cos(a),sin(a))*radius*sqrt((j+.65)/10.),.0005,.9995))-p;
        float len=length(v);
        sum+=max(0.,(dot(n,v)-.013)/max(.005,len))*(1.-smoothstep(.09,.41,len));
      }
      gl_FragColor=vec4(1.-min(.38,sum*.145),z,0.,1.);
    }`,{depth:{value:capture.depthTexture},texel:{value:new THREE.Vector2()},focal:{value:new THREE.Vector2()},
      inverseLens:{value:new THREE.Matrix4()}});
  const finish=pass(`varying vec2 vUv;
    uniform sampler2D frame,bloom,shade,depth; uniform vec2 pixels,clip; uniform float time,exposure,dropout;
    float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    void main(){
      vec2 p=vUv*2.-1., uv=.5+.5*p*(.993+.007*dot(p,p));
      uv=clamp(uv,0.0005,.9995);
      float tick=floor(time*30.), row=floor(vUv.y*373.);
      float jitter=(hash(vec2(row,tick))-.5)*(.00022+.005*dropout);
      uv.x+=jitter;
      vec2 fringe=vec2((.27+.62*dot(p,p))/pixels.x,0.);
      vec3 central=texture2D(frame,uv).rgb;
      vec3 rgb=vec3(texture2D(frame,uv+fringe).r,central.g,texture2D(frame,uv-fringe).b);
      vec2 contact=texture2D(shade,uv).rg;
      float z=clip.x*clip.y/(clip.y-texture2D(depth,uv).r*(clip.y-clip.x));
      rgb*=mix(contact.r,1.,smoothstep(.042,.17,abs(z-contact.g)));
      rgb+=texture2D(bloom,uv).rgb*.44;
      rgb=mix(vec3(dot(rgb,vec3(.239,.635,.126))),rgb,.85)*exposure;
      rgb*=1.-.43*pow(clamp(dot(p*vec2(.78,.88),p*vec2(.78,.88)),0.,1.),1.25);
      rgb=clamp((rgb*(2.51*rgb+.03))/(rgb*(2.43*rgb+.59)+.14),0.,1.);
      rgb=mix(12.92*rgb,1.055*pow(rgb,vec3(1./2.4))-.055,step(vec3(.0031308),rgb));
      float noise=hash(floor(vUv*pixels)+vec2(tick*9.,tick*1.4))-.5;
      float chroma=hash(floor(vUv*pixels/vec2(3.,2.))+tick)-.5;
      rgb+=noise*(.018+.013*(1.-rgb.g))+chroma*vec3(.005,-.002,.006);
      rgb+=.003*sin(vUv.y*pixels.y*3.14159)+.003*(hash(vec2(row,tick))-.5);
      rgb*=1.-dropout*.93;
      rgb+=dropout*noise*.12;
      gl_FragColor=vec4(rgb,1.);
    }`,uniforms);
  const mesh=new THREE.Mesh(triangle,blur);
  mesh.frustumCulled=false; stage.add(mesh);
  let lastShadow=-1;
  return {
    streetTexture:street.texture,
    resize(w,h) {
      capture.setSize(w,h);
      shade.setSize(Math.max(2,Math.round(w*.5)),Math.max(2,Math.round(h*.5)));
      occlusion.uniforms.texel.value.set(1/w,1/h);
      street.setSize(Math.max(2,Math.round(w*.63)),Math.max(2,Math.round(h*.63)));
      horizontal.setSize(Math.max(2,Math.round(w/4)),Math.max(2,Math.round(h/4)));
      bright.setSize(horizontal.width,horizontal.height);
      glow.setSize(horizontal.width,horizontal.height);
      prefilter.uniforms.texel.value.set(1/w,1/h);
      uniforms.pixels.value.set(w,h);
    },
    render(scene,view,t,state,inside) {
      const sky=scene.background;
      view.layers.enable(1);
      const shadowsMoved=lastShadow<29.05 || t<29.05;
      renderer.shadowMap.needsUpdate=t<lastShadow || (shadowsMoved && t-lastShadow>=1/30);
      if(renderer.shadowMap.needsUpdate)lastShadow=t;
      if(inside) {
        view.layers.disable(0);
        renderer.setRenderTarget(street); renderer.render(scene,view);
        view.layers.set(0);scene.background=street.texture;
      }
      renderer.setRenderTarget(capture); renderer.render(scene,view);
      view.layers.enable(0);scene.background=sky;
      uniforms.clip.value.set(view.near,view.far);
      occlusion.uniforms.inverseLens.value.copy(view.projectionMatrixInverse);
      const lens=view.projectionMatrix.elements;
      occlusion.uniforms.focal.value.set(lens[0]*.5,lens[5]*.5);
      mesh.material=occlusion;
      renderer.setRenderTarget(shade);renderer.render(stage,camera);
      mesh.material=prefilter;
      renderer.setRenderTarget(bright); renderer.render(stage,camera);
      mesh.material=blur;
      blur.uniforms.source.value=bright.texture;
      blur.uniforms.stride.value.set(1.08/horizontal.width,0);
      renderer.setRenderTarget(horizontal); renderer.render(stage,camera);
      blur.uniforms.source.value=horizontal.texture;
      blur.uniforms.stride.value.set(0,1.08/glow.height);
      renderer.setRenderTarget(glow); renderer.render(stage,camera);
      uniforms.time.value=t; uniforms.exposure.value=state.exposure; uniforms.dropout.value=state.dropout;
      mesh.material=finish;
      renderer.setRenderTarget(null); renderer.render(stage,camera);
    }
  };
}
