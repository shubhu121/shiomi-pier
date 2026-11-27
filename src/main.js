import * as THREE from 'three';
import { makeSurfaces, interiorGlass, captureCabin } from './surfaces.js';
import { dawnSky } from './weather.js';
import { makeLettering } from './lettering.js';
import { makeBus } from './bus.js';
import { makeStreet } from './street.js';
import { camcorder } from './camcorder.js';
import { BOARDING_CUT, DURATION, motion, placeCamera, tapeState } from './tape.js';
import { BusSound } from './sound.js';
import { clamp } from './geometry.js';

const byId=id=>document.getElementById(id);
const player=byId('player'), canvas=byId('scene'), finder=byId('viewfinder'), loading=byId('loading');
const controls=byId('transport'), reveal=byId('reveal'), scrub=byId('scrub');
const play=byId('play'), view=byId('view'), audio=byId('sound'), full=byId('full');
const clock=byId('clock'), timecode=byId('timecode'), meter=byId('meter'), lens=byId('lens');
const recLamp=byId('rec-lamp'), remaining=byId('remaining'), message=byId('message');
const filmMode=new URLSearchParams(location.search).get('film')==='1';
const icons={
  pause:'<path d="M8 5v14m8-14v14" stroke-width="3"/>',
  play:'<path d="m8 4 11 8-11 8z" fill="currentColor" stroke="none"/>',
  road:'<path d="m4 20 4-16m12 16L16 4m-4 1v3m0 4v3m0 4v1"/>',
  cabin:'<rect x="3" y="6" width="14" height="12" rx="2"/><path d="m17 10 4-3v10l-4-3z"/>',
  mute:'<path d="M3 10h4l5-4v12l-5-4H3zm13-1 5 6m0-6-5 6"/>',
  sound:'<path d="M3 10h4l5-4v12l-5-4H3zm13-2c3 2 3 6 0 8m2-11c5 4 5 10 0 14"/>',
  full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  small:'<path d="M9 3v6H3m12-6v6h6m0 6h-6v6m-6 0v-6H3"/>',
};
function label(button,icon,name,key) {
  button.firstElementChild.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[icon]+'</svg>';
  button.setAttribute('aria-label',name);
  button.title=name+' ('+key+')';
}
const sound=new BusSound();
const look={x:0,y:0,tx:0,ty:0};
let playing=true, roadView=false, t=0, previousTime=0, dragging=false, scrubbing=false;
let lastActivity=0, panelOpen=false, activePointer=null, lastX=0, lastY=0;
let renderFrame=()=>{};
function setControls(open,focus=false) {
  panelOpen=open; controls.hidden=!open; reveal.hidden=open;
  reveal.setAttribute('aria-expanded',String(open));
  if(focus) (open?play:reveal).focus({preventScroll:true});
}
function wake() {
  lastActivity=performance.now(); player.classList.remove('idle');
}
function togglePlay() {
  playing=!playing; previousTime=performance.now();
  label(play,playing?'pause':'play',playing?'Pause':'Play','Space');
  byId('rec-label').textContent=playing?'録画':'一時停止';
  wake(); renderFrame();
}
function changeView() {
  roadView=!roadView; look.x=look.y=look.tx=look.ty=0;
  view.setAttribute('aria-pressed',String(roadView));
  label(view,roadView?'cabin':'road',roadView?'Switch to passenger camera':'Switch to road camera','C');
  message.textContent=roadView?'Road camera':'Passenger camera';
  wake(); renderFrame();
}
async function changeSound() {
  try {
    const on=await sound.toggle();
    audio.setAttribute('aria-pressed',String(on));
    label(audio,on?'sound':'mute',on?'Turn sound off':'Turn sound on','M');
    message.textContent=on?'Sound on':'Sound off';
    wake(); renderFrame();
  } catch {
    message.textContent='Audio is unavailable in this browser.';
  }
}
async function fullscreen() {
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else await player.requestFullscreen();
  } catch { message.textContent='Fullscreen is unavailable in this browser.'; }
  wake();
}
label(play,'pause','Pause','Space'); label(view,'road','Switch to road camera','C');
label(audio,'mute','Turn sound on','M'); label(full,'full','Enter fullscreen','F');
if(!document.fullscreenEnabled) full.hidden=true;
document.addEventListener('fullscreenchange',()=>{
  label(full,document.fullscreenElement?'small':'full',document.fullscreenElement?'Exit fullscreen':'Enter fullscreen','F');
});
reveal.addEventListener('click',e=>{wake();setControls(true,e.detail===0);});
play.addEventListener('click',togglePlay); view.addEventListener('click',changeView);
audio.addEventListener('click',changeSound); full.addEventListener('click',fullscreen);
scrub.addEventListener('input',()=>{
  t=clamp(Number(scrub.value),0,DURATION-.001); previousTime=performance.now();
  wake(); renderFrame();
});
scrub.addEventListener('pointerdown',()=>{scrubbing=true;wake();});
window.addEventListener('pointerup',()=>{scrubbing=false;});
window.addEventListener('pointercancel',()=>{scrubbing=false;});
player.addEventListener('pointermove',wake);
player.addEventListener('focusin',wake);
canvas.addEventListener('pointerdown',e=>{
  if(activePointer!==null || e.button!==0) return;
  activePointer=e.pointerId; dragging=false; lastX=e.clientX; lastY=e.clientY;
  canvas.setPointerCapture(e.pointerId); wake();
});
canvas.addEventListener('pointermove',e=>{
  if(e.pointerId!==activePointer) return;
  const dx=e.clientX-lastX,dy=e.clientY-lastY;
  if(!dragging && Math.abs(dx)+Math.abs(dy)<3) return;
  dragging=true; lastX=e.clientX; lastY=e.clientY;
  look.tx=clamp(look.tx-dx*.004,-1.18,1.18); look.ty=clamp(look.ty-dy*.0035,-.64,.64);
});
canvas.addEventListener('pointerup',e=>{
  if(e.pointerId!==activePointer) return;
  if(!dragging) setControls(!panelOpen);
  canvas.releasePointerCapture(e.pointerId);
});
canvas.addEventListener('lostpointercapture',()=>{activePointer=null;look.tx=look.ty=0;dragging=false;});
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.repeat) return;
  const key=e.key.toLowerCase();
  if(key===' ' && (e.target instanceof HTMLButtonElement || e.target===scrub)) return;
  if(key===' ') {e.preventDefault();togglePlay();}
  else if(key==='c') changeView();
  else if(key==='m') void changeSound();
  else if(key==='f' && document.fullscreenEnabled) void fullscreen();
  else if(key==='r') {t=0;previousTime=performance.now();look.x=look.y=look.tx=look.ty=0;wake();renderFrame();}
  else if(key==='escape' && panelOpen) setControls(false,true);
});

const pad=n=>String(n).padStart(2,'0');
function display(t) {
  const sec=Math.floor(t);
  timecode.textContent='0:00:'+pad(sec)+':'+pad(Math.floor((t-sec)*60));
  clock.textContent='AM 05:46:'+pad(sec);
  meter.textContent=t>=31?'WB  DAYLIGHT':t>=16.8?'AF  +0.3EV':'AUTO';
  meter.style.color=t>=31?'#dbddc3':'inherit';
  remaining.textContent=sec>=29?'残41分':'残42分';
  recLamp.classList.toggle('dim',!playing || t%1.2>.88);
  lens.style.left=(15+Math.max(0,(t-37)/8)*55)+'%';
  if(!scrubbing) scrub.value=String(t);
}

function start() {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
  const scene=new THREE.Scene();
  const sky=dawnSky();scene.background=sky;
  scene.fog=new THREE.FogExp2(0x6b7175,.0130);
  const camera=new THREE.PerspectiveCamera(64,16/9,.045,218);
  camera.rotation.order='YXZ';
  const hemi=new THREE.HemisphereLight(0xc1d2e1,0x63645c,.79);
  const moon=new THREE.DirectionalLight(0xffd2ad,1.28);
  moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);
  Object.assign(moon.shadow.camera,{left:-20,right:20,top:18,bottom:-18,near:.5,far:75});
  moon.shadow.camera.updateProjectionMatrix();moon.shadow.camera.layers.enable(1);
  moon.shadow.bias=-.00027;moon.shadow.normalBias=.021;moon.shadow.radius=2.2;
  const streetFill=new THREE.DirectionalLight(0xb9c8cc,0);
  streetFill.position.set(8,8,-12);
  moon.position.set(-26,16,11);scene.add(hemi,moon,moon.target,streetFill);
  for(const light of [hemi,moon,streetFill])light.layers.enable(1);
  const materials=makeSurfaces(renderer,scene), signs=makeLettering();
  const bus=makeBus(materials,signs); scene.add(bus.root);
  bus.root.traverse(o=>{if(o.isMesh && o.material.isMeshStandardMaterial && !o.material.transparent){
    o.castShadow=true;o.receiveShadow=true;
  }});
  const probes=captureCabin(renderer,scene,bus,materials);
  scene.environment=sky;scene.environmentIntensity=.65;
  const world=new THREE.Group(); scene.add(world);
  const street=makeStreet(world,materials,signs), tape=camcorder(renderer);
  world.traverse(o=>{
    if(o.isMesh || o.isLine || o.isPoints)o.layers.set(1);
    if(o.isLight)o.layers.enable(1);
  });
  for(const obj of [...world.children]) if(obj.isLight) scene.add(obj);
  const glass=interiorGlass(materials,tape.streetTexture,probes), windows=[];
  bus.root.traverse(o=>{if(o.material===materials.glass) windows.push(o);});
  let w=0,h=0,quality=1,slowFrames=0,checkFrames=0,lastDraw=-1;
  function resize() {
    const width=Math.max(1,Math.round(finder.clientWidth)),height=Math.max(1,Math.round(finder.clientHeight));
    let scale=Math.min(window.devicePixelRatio||1,1.5,2240/width,1440/height)*quality;
    scale=Math.max(.42,scale);
    const rw=Math.round(width*scale),rh=Math.round(height*scale);
    if(rw===w && rh===h) return;
    w=rw; h=rh; renderer.setSize(w,h,false); tape.resize(w,h);
    street.height.value=h; camera.aspect=width/height; camera.updateProjectionMatrix();
  }
  function draw() {
    if(document.hidden && !filmMode) return;
    const travel=motion(t), state=tapeState(t);
    const streetCamera=roadView || t<BOARDING_CUT;
    moon.target.position.set(travel.x,1,travel.z);
    moon.position.set(travel.x-26,17,travel.z+11);
    streetFill.intensity=streetCamera ? .70 : .11;
    bus.root.position.set(travel.x,.786,travel.z);
    bus.root.rotation.y=travel.yaw;
    bus.update(t,travel,state.door);
    signs.request.color.setScalar(t>16.8 && t<28.0 ? .99 : .105);
    signs.setStage(state.stage);
    street.update(t,travel,streetCamera);
    placeCamera(camera,bus,materials,t,travel,roadView,look);
    const inside=!streetCamera && Math.abs(materials.cameraInBus.value.x)<1.26;
    for(const pane of windows) pane.material=inside?glass:materials.glass;
    glass.uniforms.worldToCabin.value.copy(bus.body.matrixWorld).invert();
    glass.uniforms.speed.value=travel.speed;
    glass.uniforms.time.value=t;
    tape.render(scene,camera,t,state,inside);
    display(t);
    sound.update(t,travel,state.door,playing&&!scrubbing,streetCamera);
    lastDraw=t;
  }
  renderFrame=draw;
  new ResizeObserver(()=>{resize();draw();}).observe(finder);
  resize(); draw(); loading.hidden=true; wake();
  if(filmMode) {
    byId('transport-zone').hidden=true;
    window.shiomiFilm={
      duration:DURATION,
      seek(seconds) {
        if(!Number.isFinite(seconds))throw new TypeError('Film time must be finite');
        t=clamp(seconds,0,DURATION);draw();
      }
    };
    return;
  }
  document.addEventListener('visibilitychange',()=>{
    previousTime=0;
    if(document.hidden) sound.silence();
  });
  renderer.setAnimationLoop(now=>{
    if(document.hidden) return;
    const delta=previousTime ? Math.max(0,(now-previousTime)/1000) : 0;
    previousTime=now;
    if(playing && !scrubbing) t=(t+delta)%DURATION;
    const smoothLook=1-Math.exp(-Math.min(delta,.2)*(activePointer===null?4.1:13.5));
    const moved=Math.abs(look.tx-look.x)+Math.abs(look.ty-look.y)>.0001;
    look.x=THREE.MathUtils.lerp(look.x,look.tx,smoothLook); look.y=THREE.MathUtils.lerp(look.y,look.ty,smoothLook);
    if(t!==lastDraw || moved) {
      draw();
      if(playing && delta>0 && delta<.4) {
        checkFrames++; if(delta>.033) slowFrames++;
        if(checkFrames===90) {
          if(slowFrames>52 && quality>.68) {quality=Math.max(.68,quality*.86);resize();}
          slowFrames=checkFrames=0;
        }
      }
    }
    if(now-lastActivity>3000 && activePointer===null && !scrubbing && !controls.matches(':focus-within,:hover')) {
      player.classList.add('idle');
      if(panelOpen) setControls(false);
    }
  });
}

try { start(); }
catch(error) {
  loading.textContent='The tape could not start. Enable WebGL 2 or hardware acceleration, then reload.';
  byId('transport-zone').hidden=true;
  console.error(error);
}
