import * as T from 'three'
import {finish} from './surface.js'

export const v = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
const up = v(0,1,0)
const direction = v(), middle = v()
const q = new T.Quaternion()
const matrix = new T.Matrix4()
const shade = new T.Color()
const white = v(1,1,1)
export const turn=2*Math.PI

export function group(parent, name, pos) {
  const child=new T.Group()
  child.name=name
  if(pos) child.position.copy(pos)
  parent.add(child)
  return child
}

// Assemble an entire moving part into one indexed draw. All dimensions are metres.
export class Part {
  constructor() {
    this.verts = []
    this.normals = []
    this.colors = []
    this.coats = []
    this.indices = []
  }
  put(geo, color, position, rotation, scale=white) {
    const offset = this.verts.length/3
    if (position) {
      matrix.compose(position, rotation?.isQuaternion ? rotation : q.setFromEuler(new T.Euler(...(rotation || []))),scale)
      geo.applyMatrix4(matrix)
    }
    const {position:p, normal:n, ambient} = geo.attributes
    shade.set(color.base??color)
    const [gloss,metal]=finish(color)
    const slot=color.slot??0
    for(let i=0;i<p.count;i++) {
      this.verts.push(p.getX(i),p.getY(i),p.getZ(i))
      this.normals.push(n.getX(i),n.getY(i),n.getZ(i))
      const a=ambient ? ambient.getX(i) : 1
      this.colors.push(shade.r*a,shade.g*a,shade.b*a)
      this.coats.push(gloss,metal,slot,a)
    }
    if(geo.index) for (let i of geo.index.array) this.indices.push(offset+i)
    else for(let i=0;i<p.count;i++) this.indices.push(offset+i)
  }
  rod(color, a,b,r, r2=r, sides=9) {
    direction.subVectors(b,a)
    const length=direction.length()
    middle.lerpVectors(a,b,.5)
    this.put(new T.CylinderGeometry(r2,r,length,sides),color,middle,q.setFromUnitVectors(up,direction.normalize()))
  }
  box(color, center, w,h,d, rotation) {
    this.put(new T.BoxGeometry(w,h,d), color,center,rotation)
  }
  oval(color, center, rx,ry,rz, rotation, sides=12) {
    this.put(new T.SphereGeometry(1,sides,Math.ceil(sides*.6)),color,center,rotation,v(rx,ry,rz))
  }
  ring(color,center,r,t, rotation, sides=48, cross=8) {
    this.put(new T.TorusGeometry(r,t,cross,sides),color,center,rotation)
  }
  tube(color, points, radius, segments=16, sides=6) {
    this.put(new T.TubeGeometry(new T.CatmullRomCurve3(points),segments,radius,sides),color)
  }
  // A sampled rectangular surface. Positive front normal follows du cross dv.
  sheet(color, nx, ny, point, {closed=false, reverse=false}={}) {
    const geo=new T.BufferGeometry()
    const pos=[],ambient=[],indices=[]
    const width=closed?nx:nx+1
    for(let j=0;j<=ny;j++) for(let i=0;i<width;i++) {
      const p=point(i/nx,j/ny,i,j)
      pos.push(p.x,p.y,p.z)
      ambient.push(p.shade ?? 1)
      if(i<nx && j<ny){
        const a=j*width+i,b=j*width+(i+1)%width,c=a+width,d=b+width
        if(reverse) indices.push(a,c,b,b,c,d)
        else indices.push(a,b,c,b,d,c)
      }
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('ambient',new T.Float32BufferAttribute(ambient,1))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    this.put(geo,color)
  }
  // Each ring is [height, xRadius, zRadius, zOffset, xOffset, occlusion].
  loft(color, sections, sides=16, shape) {
    this.sheet(color,sides,sections.length-1,(u,t,i,j)=>{
      const [y,rx,rz=rx,z=0,x=0,a=1]=sections[j]
      const angle=u*turn
      const p=v(x+rx*Math.sin(angle),y,z+rz*Math.cos(angle))
      p.shade=a
      if(shape) shape(p,angle,j)
      return p
    },{closed:true})
  }
  mesh(parent, material, name) {
    const geo=new T.BufferGeometry()
    geo.setIndex(this.indices)
    geo.setAttribute('position',new T.Float32BufferAttribute(this.verts,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    geo.setAttribute('coat',new T.Float32BufferAttribute(this.coats,4))
    const mesh=new T.Mesh(geo,material)
    mesh.name=name
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh)
    return mesh
  }
}

const axis=v(), normal=v()
export function limb(part, from, to, back) {
  direction.subVectors(to,from)
  part.position.copy(from)
  part.scale.y=direction.length()
  direction.normalize()
  if (back) {
    axis.crossVectors(direction,back).normalize()
    normal.crossVectors(axis,direction)
    part.quaternion.setFromRotationMatrix(matrix.makeBasis(axis,direction,normal))
  } else part.quaternion.setFromUnitVectors(up,direction)
}
