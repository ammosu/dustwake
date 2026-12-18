import * as THREE from 'three';
import { height } from '../course.js';

// Broad contact darkening for objects in the level paddock. Split every
// half metre to follow the low rollers without hovering or slicing through.
export class ContactShade {
  constructor() {
    this.positions=[];
    this.color=[];
    this.uv=[];
    this.indices=[];
  }
  patch(x,s,yaw,halfX,halfZ,strength) {
    const c=Math.cos(yaw),d=Math.sin(yaw);
    const w=Math.abs(c)*halfX+Math.abs(d)*halfZ;
    const l=Math.abs(d)*halfX+Math.abs(c)*halfZ;
    const start=this.positions.length/3;
    const a=Math.floor((s-l)*2),b=Math.ceil((s+l)*2);
    for(let i=a;i<=b;i++) {
      for(const j of [-1,1]) {
        const dx=j*w, dz=s-i*.5;
        this.positions.push(x+dx,height(x+dx,i*.5)+.012,-i*.5);
        this.uv.push(.5+.5*(dx*c-dz*d)/halfX,.5+.5*(dz*c+dx*d)/halfZ);
        this.color.push(.067,.038,.029,strength);
      }
      if(i>a) {
        const k=start+(i-a)*2;
        this.indices.push(k-2,k-1,k,k,k-1,k+1);
      }
    }
  }
  mesh() {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(this.color,4));
    geo.setIndex(this.indices);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=128;
    const ctx=canvas.getContext('2d');
    const gradient=ctx.createRadialGradient(64,64,0,64,64,61);
    gradient.addColorStop(0,'#fff');
    gradient.addColorStop(.32,'#dddddd');
    gradient.addColorStop(.68,'#555555');
    gradient.addColorStop(1,'#000');
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,128,128);
    const mat=new THREE.MeshBasicMaterial({alphaMap:new THREE.CanvasTexture(canvas),vertexColors:true,
      transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    const mesh=new THREE.Mesh(geo,mat);
    mesh.name='Paddock contact shade';
    return mesh;
  }
}

export function windMaterial(mat,riderTime) {
  const cloth=mat.clone();
  const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
  cloth.onBeforeCompile=depth.onBeforeCompile=shader=>{
    shader.uniforms.riderTime=riderTime;
    shader.vertexShader='attribute float flutter; uniform vec3 riderTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float phase=position.x*0.74+position.y*3.7+position.z*0.15;
      float t=riderTime.z;
      transformed.xz+=vec2(0.064,0.116)*flutter*(sin(phase+t*5.7)+0.46*sin(phase*2.4+t*9.3));
    `);
  };
  return {cloth,depth};
}
