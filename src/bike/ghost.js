import * as T from 'three'
import {createBike} from '../bike.js'
import {pose} from '../camera.js'
import {number,stripe,emblem,mint,paint,lens} from './surface.js'

// One rigid joint per moving part. Merge the two wheels, frame and all the
// limbs once, preserving the livery in a single byte next to each joint ID.
function batch(parts){
  let count=0,indices=0
  for(const {geometry:g} of parts){
    count+=g.attributes.position.count
    indices+=g.index.count
  }
  const positions=new Float32Array(count*3),normals=new Float32Array(count*3)
  const suit=new Uint8Array(count*2)
  const index=count<65536?new Uint16Array(indices):new Uint32Array(indices)
  let start=0,offset=0
  parts.forEach((part,joint)=>{
    const {position,normal,color,coat}=part.geometry.attributes
    positions.set(position.array,start*3)
    normals.set(normal.array,start*3)
    for(const i of part.geometry.index.array)index[offset++]=i+start
    for(let i=0;i<position.count;i++){
      const id=coat.getZ(i)
      let dye=.11+.41*color.getY(i)
      if(id===number.slot)dye=0
      else if(id===paint.slot||id===lens.slot)dye=.7
      else if(id===stripe.slot||id===mint.slot||id===emblem.slot)dye=1
      suit[2*start]=joint
      suit[2*start+1]=Math.round(dye*255)
      start++
    }
    // Only the transforms on this private rig are used from here on.
    part.geometry=null
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(positions,3))
  geometry.setAttribute('normal',new T.BufferAttribute(normals,3))
  geometry.setAttribute('suit',new T.BufferAttribute(suit,2))
  geometry.setIndex(new T.BufferAttribute(index,1))
  geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.86,0),2.7)
  return geometry
}

// Use identical clip coordinates in both passes, including on a multisampled
// target. Joint normals account for the changing length of the limbs.
const vertex=count=>`
  invariant gl_Position;
  attribute vec2 suit;
  uniform mat4 joints[${count}];
  uniform mat3 axes[${count}];
  varying vec3 n,eye;
  varying float dye;
  void main(){
    int id=int(suit.x);
    vec4 p=modelViewMatrix*(joints[id]*vec4(position,1.));
    gl_Position=projectionMatrix*p;
    n=normalMatrix*(axes[id]*normal);
    eye=-p.xyz;
    dye=suit.y/255.;
  }`
const fragmentShader=`
  uniform float strength;
  varying vec3 n,eye;
  varying float dye;
  void main(){
    vec3 N=normalize(n);
    float glancing=1.-clamp(dot(N,normalize(eye)),0.,1.);
    float rim=smoothstep(.16,.87,glancing);
    float light=.5+.5*dot(N,vec3(-.39,.84,.37));
    vec3 cyan=mix(vec3(.001,.095,.222),vec3(.12,1.18,1.44),dye*(.54+.69*light));
    cyan+=vec3(.027,.18,.25)*light;
    cyan=mix(cyan,vec3(.64,1.72,2.),rim);
    gl_FragColor=vec4(cyan,(.61+.10*dye+.28*rim)*strength);
    #include <colorspace_fragment>
  }`

export function createGhost(patches){
  const bike=createBike(patches), root=new T.Group()
  const eye=new T.PerspectiveCamera(),inverse=new T.Matrix4()
  const parts=[]
  bike.root.traverseVisible(part=>{
    if(part.isMesh&&part.geometry.hasAttribute('coat'))parts.push(part)
  })
  const shape=batch(parts),vertexShader=vertex(parts.length)
  const joints=parts.map(()=>new T.Matrix4())
  const axes=parts.map(()=>new T.Matrix3())
  const uniforms={strength:{value:1},joints:{value:joints},axes:{value:axes}}
  // Queue both passes after opaque scenery and the live rider. Record only
  // the closest surface first, so spokes, arms and hidden wheels don't stack
  // to solid white where several transparent parts cross in the same pixel.
  const depth=new T.ShaderMaterial({
    transparent:true,blending:T.NoBlending,colorWrite:false,depthWrite:true,
    uniforms,vertexShader,fragmentShader:'void main(){gl_FragColor=vec4(0.);}'
  })
  const frost=new T.ShaderMaterial({
    transparent:true,depthWrite:false,depthFunc:T.EqualDepth,
    uniforms,vertexShader,fragmentShader
  })
  for(const material of [depth,frost]){
    const mesh=new T.Mesh(shape,material)
    mesh.name='Ghost'
    mesh.renderOrder=material===depth?1:2
    root.add(mesh)
  }
  function hide(){root.visible=false}
  function show(b,opacity=1){
    if(!b||!(opacity>.001))return hide()
    root.visible=true
    uniforms.strength.value=Math.min(1,opacity)
    // Use the same balance point, suspension and catch timing as the replay.
    pose(eye,bike,b,'chase',0,false)
    bike.root.updateMatrixWorld(true)
    root.position.copy(bike.root.position)
    root.quaternion.copy(bike.root.quaternion)
    inverse.copy(bike.root.matrixWorld).invert()
    for(let i=0;i<parts.length;i++){
      joints[i].multiplyMatrices(inverse,parts[i].matrixWorld)
      axes[i].getNormalMatrix(joints[i])
    }
  }
  hide()
  return {root,show,hide}
}
