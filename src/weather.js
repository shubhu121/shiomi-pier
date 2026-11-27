import * as THREE from 'three';
import { canvasTexture } from './surfaces.js';
import { random } from './geometry.js';

export const noiseGLSL = `
  float hash21(vec2 p) {
    vec3 p3=fract(vec3(p.xyx)*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float noise(vec2 p) {
    vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),
               mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);
  }`;

// Paint a seamless, overcast sky once. Longitude wraps at the back of the panorama.
export function dawnSky() {
  const r=random(546), grid=new Float32Array(256*128);
  for(let i=0;i<grid.length;i++) grid[i]=r();
  const sample=(x,y,period)=>{
    const col=Math.floor(x), row=Math.floor(y);
    const fx=x-col,fy=y-row,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
    const a=grid[(row&127)*256+(col%period)], b=grid[(row&127)*256+((col+1)%period)];
    const c=grid[((row+1)&127)*256+(col%period)], d=grid[((row+1)&127)*256+((col+1)%period)];
    return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
  };
  const map=canvasTexture(1024,512,(g,w,h)=>{
    const img=g.createImageData(w,h);
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      const u=x/w,elev=(.5-y/h)*Math.PI;
      const height=Math.max(0,Math.sin(elev));
      const east=.5+.5*Math.cos(u*Math.PI*2);
      const ambient=Math.exp(-height*3.6);
      const lift=Math.exp(-Math.pow((elev-.038)/.184,2))*(.19+.81*east**3);
      const bank=sample(u*8,32+height*13,8)*.49+sample(u*24,16+height*32,24)*.27
        +sample(u*64,39+height*67,64)*.16+sample(u*160,55+height*154,160)*.08;
      const lowerCloud=Math.min(1,Math.max(0,(bank-.37)*3.9))*Math.min(1,height*13+.19);
      const gap=Math.exp(-Math.pow((elev-.065-bank*.028)/.021,2))*east**3;
      const haze=elev<0?Math.min(1,-elev*6):0;
      const rgb=[35+ambient*69+lift*76+gap*20,51+ambient*63+lift*32+gap*7,72+ambient*62+lift*2];
      for(let k=0;k<3;k++) {
        const cloud=[54,62,76][k]+bank*22+lift*[22,12,6][k];
        const sky=rgb[k]+(cloud-rgb[k])*lowerCloud*.83;
        img.data[(y*w+x)*4+k]=sky*(1-haze)+[84,99,108][k]*haze;
      }
      img.data[(y*w+x)*4+3]=255;
    }
    g.putImageData(img,0,0);
  });
  map.wrapS=THREE.RepeatWrapping;
  map.mapping=THREE.EquirectangularReflectionMapping;
  return map;
}
