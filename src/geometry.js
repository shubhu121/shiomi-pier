import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const PI = Math.PI;
export const clamp = THREE.MathUtils.clamp;
export const mix = THREE.MathUtils.lerp;
export const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
export const vec = (x, y, z) => new THREE.Vector3(x, y, z);

export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const cube = new THREE.BoxGeometry();
const sheet = new THREE.PlaneGeometry();
const library = new Map();
const up = vec(0, 1, 0);
const stamp = new THREE.Object3D();

function shape(key, make) {
  if (!library.has(key)) library.set(key, make());
  return library.get(key);
}

// Keep the hundreds of screws, seat seams, and lengths of tubing in a few draws.
export class Parts {
  constructor(parent) {
    this.parent = parent;
    this.byMaterial = new Map();
    this.frame = null;
  }

  add(material, geometry, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
    stamp.position.set(x, y, z);
    stamp.rotation.set(rx, ry, rz);
    stamp.scale.set(sx, sy, sz);
    stamp.updateMatrix();
    this.put(material, geometry, stamp.matrix);
  }

  put(material, geometry, matrix) {
    const copy = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    copy.clearGroups();
    copy.applyMatrix4(matrix);
    if(this.frame) copy.applyMatrix4(this.frame);
    if (!this.byMaterial.has(material)) this.byMaterial.set(material, []);
    this.byMaterial.get(material).push(copy);
  }

  box(m, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    const tile=m.userData.tileMetres;
    if(!tile) {
      this.add(m,cube,x,y,z,w,h,d,rx,ry,rz);
      return;
    }
    const g=cube.clone(),uv=g.getAttribute('uv');
    for(let i=0;i<uv.count;i++) {
      const face=Math.floor(i/4), u=face<2?d:w, v=face===2||face===3?d:h;
      uv.setXY(i,uv.getX(i)*u/tile[0]+Math.round(x*2)/8,uv.getY(i)*v/tile[1]);
    }
    this.add(m,g,x,y,z,w,h,d,rx,ry,rz); g.dispose();
  }

  rounded(m, x, y, z, w, h, d, radius, rx = 0, ry = 0, rz = 0) {
    const key = [w, h, d, radius].join(',');
    this.add(m, shape(key, () => new RoundedBoxGeometry(w, h, d, radius<.019?1:2, radius)),
      x, y, z, 1, 1, 1, rx, ry, rz);
  }

  plane(m, x, y, z, w, h, yaw = 0, pitch = 0, roll = 0) {
    this.add(m, sheet, x, y, z, w, h, 1, pitch, yaw, roll);
  }

  rod(m, a, b, radius, sides = 8) {
    const start = vec(...a);
    const delta = vec(...b).sub(start);
    const length = delta.length();
    stamp.position.copy(start).addScaledVector(delta, 0.5);
    stamp.quaternion.setFromUnitVectors(up, delta.normalize());
    stamp.scale.set(radius, length, radius);
    stamp.updateMatrix();
    this.put(m, shape('rod' + sides, () => new THREE.CylinderGeometry(1, 1, 1, sides)), stamp.matrix);
  }

  pipe(m, points, radius, steps = 22) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => vec(...p)));
    const geometry = new THREE.TubeGeometry(curve, steps, radius, 8, false);
    this.add(m, geometry, 0, 0, 0);
    geometry.dispose();
  }

  finish() {
    for (const [m, pieces] of this.byMaterial) {
      const geometry = mergeGeometries(pieces);
      const mesh = new THREE.Mesh(geometry, m);
      this.parent.add(mesh);
      for (const part of pieces) part.dispose();
    }
    this.byMaterial.clear();
    return this.parent;
  }
}

export function standard(color, roughness = 0.65, metalness = 0, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

export function luminous(color, power = 1) {
  return new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) });
}
