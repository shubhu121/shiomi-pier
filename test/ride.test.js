import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { makeBus } from '../src/bus.js';
import { EXIT_Z,FRONT_Z } from '../src/saloon.js';
import { motion,placeCamera,tapeState } from '../src/tape.js';

const surface=new THREE.MeshStandardMaterial({side:THREE.DoubleSide});
const materials=new Proxy({cameraInBus:{value:new THREE.Vector3()}},{get:(o,k)=>o[k]??surface});
const signs=new Proxy({ads:[surface,surface]},{get:(o,k)=>o[k]??surface});
const bus=makeBus(materials,signs);
const camera=new THREE.PerspectiveCamera(64,16/9,.045,218);

function move(t) {
  const travel=motion(t);
  bus.root.position.set(travel.x,.786,travel.z);bus.root.rotation.y=travel.yaw;
  bus.update(t,travel,tapeState(t).door);bus.root.updateMatrixWorld(true);
  return travel;
}

function hitsBetween(a,b,object) {
  const delta=b.clone().sub(a),length=delta.length();
  return new THREE.Raycaster(a,delta.normalize(),0,length).intersectObject(object,true).length>0;
}

test('both curbside doors keep the stepwells closed in motion and clear when parked',()=>{
  for(const [t,closed] of [[24.8,true],[29.1,false]]){
    const travel=move(t);
    assert.equal(travel.velocity>0,closed);
    for(const door of [EXIT_Z,FRONT_Z])for(const y of [.27,.85,1.50]){
      for(const z of [door-.21,door,door+.21]){
        const a=bus.body.localToWorld(new THREE.Vector3(-.58,y,z));
        const b=bus.body.localToWorld(new THREE.Vector3(-1.38,y,z));
        assert.equal(hitsBetween(a,b,bus.body),closed,`blocked passage at ${t} s, height ${y}, station ${z}`);
      }
    }
  }
  const hinge=bus.body.getObjectByName('Centre door hinge');
  const straps=bus.body.children.filter(o=>o.name==='Exit hand strap');
  assert(straps.length>0);
  for(let i=0;i<=40;i++){
    const travel=move(26.6+i*.06);
    assert.equal(travel.velocity,0);
    const doorBounds=new THREE.Box3().setFromObject(hinge,true);
    for(const strap of straps){
      const strapBounds=new THREE.Box3().setFromObject(strap,true);
      assert(strapBounds.min.x>doorBounds.max.x+.035,'door swing reaches a hand strap');
    }
  }
});

test('the passenger can stand, walk down the aisle and step through the centre exit',()=>{
  const directions=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  const p=new THREE.Vector3();
  for(let i=0;i<=75;i++) {
    const t=4.62+i*.37,travel=move(t);
    placeCamera(camera,bus,materials,t,travel,false,{x:0,y:0});
    for(const [dy,reach] of t<12.3?[[0,.115]]:[[0,.115],[-.235,.159],[-.62,.149]]){
      p.copy(camera.position);p.y+=dy;
      for(const xyz of directions){
        const end=new THREE.Vector3(...xyz).multiplyScalar(reach).add(p);
        assert.equal(hitsBetween(p,end,bus.body),false,`cabin obstructs passenger at ${t} s`);
      }
    }
  }
});
