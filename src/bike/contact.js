import * as T from 'three'
import {v} from './geometry.js'
import {LINES,height,surface} from '../course.js'
import {clamp,smooth} from '../math.js'

const {sin,cos,abs}=Math
const atAngle=a=>[.36*cos(a),.36*sin(a)]
const rim=[-.43,-.19,0,.19,.43].map(atAngle)
const steepRim=[...rim,atAngle(-.7),atAngle(.7)]

// Small soft occlusion under each tread joins the long sun shadow to the
// tyre, including in shaded gullies. Both patches use a single draw.
function contactShade(root){
  const colors=[],indices=[]
  for(let k=0;k<2;k++)for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
    const a=colors.length/4
    colors.push(1,1,1,Math.max(0,1-.25*(i*i+j*j))**2)
    if(i<2&&j<2)indices.push(a,a+1,a+5,a+1,a+6,a+5)
  }
  const points=new T.BufferAttribute(new Float32Array(50*3),3).setUsage(T.DynamicDrawUsage)
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',points)
  shape.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  shape.setIndex(indices)
  shape.boundingSphere=new T.Sphere(v(),1.3)
  const material=new T.MeshBasicMaterial({color:0x160d09,vertexColors:true,transparent:true,
    opacity:.74,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
  const mesh=new T.Mesh(shape,material)
  mesh.name='Tread shade'
  mesh.renderOrder=-1
  root.add(mesh)
  const inverse=new T.Matrix4(),point=v()
  const ground=(x,s)=>height(x,s)+(surface(x,s)==='wood'?.022:0)

  function patch(offset,centre,direction,edge,load){
    const x=centre.x,s=-centre.z
    if(s>edge || centre.y-ground(x,s)>.055){
      points.array.fill(0,offset*3,(offset+25)*3)
      return
    }
    const inv=1/Math.max(.3,Math.hypot(direction.x,direction.z))
    const dx=direction.x*inv,ds=-direction.z*inv
    const radius=.106+.012*load
    const right=ground(x+radius*ds,Math.min(edge,s-radius*dx))
    const left=ground(x-radius*ds,Math.min(edge,s+radius*dx))
    const across=clamp((right-left)*.5,-.12,.12)
    for(let j=-2;j<=2;j++){
      const x0=x+direction.x*j*.111, s0=Math.min(edge,s-direction.z*j*.111)
      const y=ground(x0,s0)+.004
      for(let i=-2;i<=2;i++){
        const u=.5*i
        point.set(x0+radius*ds*u,y+across*u,-Math.min(edge,s0-radius*dx*u)).applyMatrix4(inverse)
        points.setXYZ(offset++,point.x,point.y,point.z)
      }
    }
  }
  function show(enabled){
    mesh.visible=enabled
    if(enabled){
      inverse.copy(root.matrixWorld).invert()
      points.needsUpdate=true
    }
  }
  return {show,patch}
}

// The simulation follows the midpoint and carries some pitch inertia. The
// tyres, however, touch two different bits of trail. Let the suspension take
// up that difference before passing the rest through to the frame. The eye
// stays on the simulation pose, so a plank edge can't pitch the camera.
export function suspension(root,chassis,rearEnd,lower,frontWheel,rearWheel) {
  const fork=lower.position.clone()
  const hub=v(),axis=v(),down=v(),forward=v(),point=v()
  const shade=contactShade(root)
  let edge,extension,sink,timber,minRise

  function seat(front,rear,lift,angle) {
    // On an off-axis landing the first wheel takes the hit. Leave the
    // other wheel up until pitch recovers and keep the bars clear of the eye.
    const pitch=(rear-front)/(1.26-front*.437)+angle
    const tilt=clamp(pitch,-.185,.12)
    const heave=lift-.5*(front+rear)+.61*abs(pitch-tilt)
    chassis.position.y=-.547+clamp(heave,-.157,.14)
    chassis.rotation.x=tilt
    rearEnd.rotation.x=-Math.asin(rear/rearWheel.position.z)
    lower.position.set(0,fork.y+front,fork.z+front*.437)
  }

  function axes(wheel){
    wheel.updateWorldMatrix(true,false)
    hub.setFromMatrixPosition(wheel.matrixWorld)
    axis.setFromMatrixColumn(wheel.matrixWorld,0)
    down.set(0,-1,0).applyQuaternion(root.quaternion)
    down.addScaledVector(axis,-down.dot(axis)).normalize()
    forward.crossVectors(axis,down)
  }
  function support(wheel,samples=rim){
    axes(wheel)
    let rise=-1e4
    // Test the lower arc, not the vertical below the axle. This matters on
    // steep faces, where the actual patch can be 20 cm farther up the trail.
    for(const [radial,along] of samples){
      point.copy(hub).addScaledVector(down,radial).addScaledVector(forward,along)
      const s=Math.min(edge,-point.z)
      const wood=surface(point.x,s)==='wood'
      const y=height(point.x,s)+(-point.z-s)*extension
      // The planks are 22 mm proud. Rubber yields less there than on dirt.
      rise=Math.max(rise,y+(wood?timber:-sink)-point.y)
    }
    return clamp(rise,minRise,.31)
  }

  return function settle(state,helmet){
    shade.show(false)
    const {compression=0,preload=0,grounded=true,front=0,rear=0,shift=0,skid=0,
      speed=0,s=0,pitch=0,lean=0,airTime=.15,surface:kind}=state
    const rough=kind==='rock'?.014:kind==='loose'?.009:kind==='wood'?.0018:.0026
    const ripple=grounded?Math.min(speed*.09,1)*rough:0
    const travel=.114*compression+.034*preload-(grounded?0:.033*Math.min(1,airTime*9))
    let f=clamp(travel+.033*front+.013*shift+ripple*sin(6.4*(s+.63)),-.043,.143)
    let r=clamp(travel+.013*rear-.011*shift+ripple*sin(6.4*(s-.63))+.004*skid*sin(13*s),-.038,.105)
    seat(f,r,0,0)
    if(state.crash||!Number.isFinite(state.x)||!Number.isFinite(state.y)||
       abs(root.position.y-state.y)>.75)return
    // A wheel can touch a landing a frame or two ahead of the midpoint.
    // Until then the wheels can rise over a crest but cannot be pulled down.
    if(!grounded && !(airTime>.18 && state.airHeight<.38 && cos(pitch)>.3 &&
       abs(lean)<1 && state.trick!=='tailwhip' && state.trick!=='barspin'))return
    minRise=grounded?-.31:0

    // A lip ends between the wheels. Follow its tangent until the rear
    // comes off instead of steering the front of the bike down into a gap.
    edge=Infinity
    extension=0
    for(const feature of LINES[state.line??0].features){
      if(feature.knots && feature.s>=s-.11 && feature.s<s+1.2){
        edge=feature.s
        extension=(height(state.x,edge)-height(state.x,edge-.23))/.23
        break
      }
    }
    sink=(kind==='loose'?.016:kind==='rock'?.008:.010)+.005*compression+.0015*preload
    timber=.017-.003*compression
    const scale=clamp(cos(pitch)/Math.max(.61,cos(lean)),.42,1.48)
    const release=.025*(1-smooth(.06,.63,edge-s))
    const df=support(frontWheel)*scale-release,dr=support(rearWheel)*scale
    f=clamp(f+df*.89,-.068,.143)
    r=clamp(r+dr*.89,-.059,.115)
    const lift=(df+dr)*.5,angle=(df-dr)/1.26
    seat(f,r,lift,angle)

    // The fork moves along its rake and the swingarm scribes an arc.
    // Correct the small horizontal displacement at the new compression.
    if(abs(df-dr)>.038 || abs(lean)>.22 || abs(df+dr)>.09){
      const a=support(frontWheel)*scale-release,b=support(rearWheel)*scale
      seat(f,r,lift+.5*(a+b),angle+(a-b)/1.26)
    }
    // If travel runs out on a one-wheel hit, carry the rider up with the
    // frame. A second small correction accounts for the tilted lift axis.
    if(abs(chassis.rotation.x)>.095){
      let room=.365
      for(let i=0;i<3 && room>0;i++){
        const extra=Math.min(room,Math.max(support(frontWheel,steepRim)-release,support(rearWheel,steepRim)))
        if(extra<.004)break
        chassis.position.y+=extra
        room-=extra
      }
    }
    if(grounded&&!helmet){
      shade.show(true)
      axes(frontWheel)
      shade.patch(0,point.copy(hub).addScaledVector(down,.36),forward,edge,compression)
      axes(rearWheel)
      shade.patch(25,point.copy(hub).addScaledVector(down,.36),forward,edge,compression)
    }
  }
}
