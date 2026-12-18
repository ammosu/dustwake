import * as T from 'three'
import {height} from '../course.js'
import {sampler} from '../habitat.js'
import {clamp,mix,smooth,wrap} from '../math.js'
import {v,turn} from './geometry.js'
import {rockSurface} from './rocks.js'

const {sin,cos,PI,max,min,abs}=Math
const up=v(0,1,0),axis=v(1,0,0)
const tread=Array.from({length:14},(_,i)=>v(0,.327*cos(i*turn/14),.327*sin(i*turn/14)))

// A crash is a short, seekable piece of animation. Resolve each body
// independently against the height field so a rider thrown across a berm
// or into a gap wall does not end up on the takeoff's tangent plane.
export function createBail(root,bike,rider,rig,pairs,lid,belt,chest,patches) {
  const normal=v(),across=v(),back=v(),downhill=v(),origin=v()
  const target=v(),point=v(),pivot=v(),machine=v(),body=v(),outward=v()
  const delta=v(),face=v()
  const slope=new T.Quaternion(),start=new T.Quaternion(),inverse=new T.Quaternion()
  const q=new T.Quaternion(),pointRotation=new T.Quaternion(),euler=new T.Euler(),frame=new T.Matrix4()
  const probes=new Float64Array(4*40)
  let count=0,dir=1,cliff=0,wall=0,inWorld=false,reach=.3,momentum=0
  const throwSide=1.09,throwForward=2.12

  // The actual mesh and the analytical field can disagree on steep scree.
  // Keep just the two strips that can meet under a single crash.
  const cache=new Map()
  const rocks=rockSurface(patches)
  function ground(x,s){
    if(!inWorld)return 0
    const strip=Math.floor(s/64),patch=patches?.[strip+4]
    if(!patch)return height(x,s)
    if(!cache.has(strip)){
      if(cache.size>=2)cache.delete(cache.keys().next().value)
      cache.set(strip,sampler(patch,strip*64))
    }
    return rocks.height(x,s,cache.get(strip)(x,s)?.y??height(x,s))
  }

  // Contact spheres allow for tyre, padding, sole and helmet thickness.
  function sample(part,position,radius){
    point.copy(position).applyMatrix4(part.matrixWorld)
    probes[count++]=point.x
    probes[count++]=point.y
    probes[count++]=point.z
    probes[count++]=radius
  }
  function at(part,x,y,z,radius){
    sample(part,point.set(x,y,z),radius)
  }
  function riderContacts(){
    count=0
    sample(rig,lid.position,.171)
    at(lid,0,.107,.099,.05)
    at(lid,0,-.036,.121,.047)
    at(lid,0,-.104,-.155,.061)
    at(lid,0,.124,-.239,.032)
    at(chest,0,.59,.01,.131)
    sample(rig,belt.position,.134)
    for(const arm of pairs){
      at(lid,arm.side*.092,.004,.049,.055)
      sample(rig,arm.shoulder,.099)
      sample(rig,arm.elbow,.071)
      sample(rig,arm.wrist,.041)
      sample(rig,arm.hand.position,.055)
      at(arm.hand,-arm.side*.043,-.017,-.068,.019)
      sample(rig,arm.hip,.098)
      sample(rig,arm.knee,.08)
      sample(rig,arm.ankle,.063)
      at(arm.shoe,0,.052,-.062,.056)
      at(arm.shoe,0,.055,.114,.055)
    }
  }
  function bikeContacts(){
    count=0
    for(const p of tread){
      sample(bike.frontTire,p,.034)
      sample(bike.rearTire,p,.034)
    }
    at(bike.bars,.402,.064,-.04,.022)
    at(bike.bars,-.402,.064,-.04,.022)
    at(bike.triangle,0,.793,.334,.046)
    at(bike.shoes[0],.04,0,0,.018)
    at(bike.shoes[1],-.04,0,0,.018)
  }

  // Step along the outward normal. On a plane the required displacement
  // follows directly from the vertical miss projected onto the normal.
  // Bracket the solution on ledges where its slope changes under a limb.
  function depth(move){
    let push=-Infinity
    const dx=normal.x*move,dy=normal.y*move,dz=normal.z*move
    for(let i=0;i<count;i+=4){
      const y=ground(probes[i]+dx,-probes[i+2]-dz)
      push=max(push,(y-probes[i+1]-dy)*normal.y+probes[i+3])
    }
    return push
  }
  function support(t){
    const miss=depth(0)
    // Between two walls the contact profile can have several roots.
    // Weigh possible displacements by the height after clearing the
    // rock. This favours a low contact without snapping across the slot.
    const bend=smooth(0,.19,t)*smooth(-.53,-.12,depth(.3)-depth(-.52))
    if(!bend)return bracket(miss)
    let weight=0,sum=0
    for(let i=0;i<=18;i++){
      const d=mix(-1.3,reach,i/18)
      const cost=max(0,depth(d))+(.06+.23*normal.y)*d+.19*d*d
      const w=Math.exp(-6*cost)
      weight+=w
      sum+=d*w
    }
    if(!weight)return bracket(miss)
    return bend===1?sum/weight:mix(bracket(miss),sum/weight,bend)
  }
  function bracket(miss){
    if(abs(miss)<.004)return miss
    let lo=clamp(miss,-1.3,0),hi=clamp(miss,0,reach)
    let a=lo?depth(lo):miss,b=hi?depth(hi):miss
    if(abs(lo?a:b)<.005)return lo||hi
    if(a<0){
      lo=-1.3
      a=depth(lo)
      if(a<0)return lo
    }
    // A rounded lip may still be converging beyond the first estimate.
    for(let step=0;step<2&&b>.005&&hi<reach;step++){
      const next=min(reach,hi+.25)
      const push=depth(next)
      if(push>=b)break
      hi=next
      b=push
    }
    if(b>0)return hi
    for(let pass=0;pass<8;pass++){
      const next=mix(lo,hi,clamp(a/(a-b),.16,.84))
      const push=depth(next)
      if(abs(push)<.003)return next
      if(push>0){lo=next;a=push}
      else{hi=next;b=push}
    }
    return hi
  }

  function slopeAt(p,n,span){
    const x=p.x,s=-p.z
    const dx=(ground(x+span,s)-ground(x-span,s))/(2*span)
    const ds=(ground(x,s+span)-ground(x,s-span))/(2*span)
    n.set(-dx,1,ds).normalize()
  }

  // A narrow draw may turn up again within two metres of the crash.
  // Follow the concave part of the ground instead of crossing its wall.
  function travel(p,t,side,forward){
    const exit=1-(1-clamp(t/1.13))**2.85
    const distance=exit*momentum*(1-.81*wall)
    const slide=cliff*min(t*t*1.48,2.34)
    delta.copy(across).multiplyScalar(dir*side*exit).addScaledVector(back,-forward*distance)
    delta.addScaledVector(downhill,slide)
    const steps=8
    delta.multiplyScalar(1/steps)
    p.copy(origin)
    for(let i=0;i<steps;i++){
      p.add(delta)
      const hit=ground(p.x,-p.z)-p.y
      if(hit>.05){
        slopeAt(p,face,.32)
        p.addScaledVector(face,min((hit-.05)*face.y,.46))
      }
    }
  }

  // Match dust to the supported path. Reconstruct the second impact at
  // its timestamp even when seeking into a frozen replay.
  function impact(b,t){
    travel(point,t,throwSide,throwForward)
    point.y=ground(point.x,-point.z)
    slopeAt(point,face,.32)
    const heading=b.heading??b.yaw??0
    const sign=face.x*sin(heading)-face.z*cos(heading)>=0?1:-1
    const yaw=face.y>.997?heading:Math.atan2(sign*face.x,-sign*face.z)
    return {x:point.x,y:point.y,s:-point.z,yaw,slope:-sign*Math.acos(clamp(face.y))}
  }

  function update(b){
    const t=clamp(b.crashTime||0,0,1.5)
    const heading=b.heading??b.yaw??0
    const {pitch=0,yaw=heading,lean=0,x,y,s}=b
    dir=(lean||b.steer||1)<0?-1:1
    inWorld=Number.isFinite(x+y+s)
    // The riding camera levels out as the crash starts. Work in a frame
    // that follows both the lengthwise grade and the drop across the trail.
    origin.copy(root.position)
    if(inWorld){
      rocks.prepare(x,s)
      origin.set(x,ground(x,s),-s)
    }
    slopeAt(origin,normal,.45)
    // At a gully bottom the immediate tangent can be almost level while
    // the front wheel and helmet are already striking the opposite bank.
    let along=(-normal.x*sin(heading)+normal.z*cos(heading))/normal.y
    const approach=ground(origin.x+sin(heading),-origin.z+cos(heading))-origin.y
    if(approach>along+.4&&approach>.65){
      const extra=(approach-along)*smooth(.65,1.86,approach)*smooth(.4,1.3,approach-along)
      normal.divideScalar(normal.y).addScaledVector(back.set(-sin(heading),0,cos(heading)),extra).normalize()
      along+=extra
    }
    back.set(-sin(heading),-along,cos(heading)).normalize()
    across.crossVectors(normal,back).normalize()
    slope.setFromRotationMatrix(frame.makeBasis(across,normal,back))
    downhill.copy(up).negate().addScaledVector(normal,normal.y)
    cliff=1-smooth(.39,.78,normal.y)
    wall=smooth(.32,1.45,along)
    inverse.copy(root.quaternion).invert()
    const error=wrap(pitch-Math.atan(along))
    start.setFromEuler(euler.set(pitch,-yaw,-lean,'YXZ'))
    const split=smooth(0,.19,t)
    reach=.3+1.79*(1-smooth(.1,.54,t))
    momentum=.75+.25*clamp((b.speed||0)/12)
    const yawHit=wrap(heading-yaw)

    function place(node,centre,side,forward,endYaw,endPitch,roll,rotation){
      // Keep the orientation at contact, including a failed flip or spin.
      // Remove its pitch before blending out the residual yaw and bank.
      pivot.set(0,centre,0).applyQuaternion(start)
      travel(point,t,side,forward)
      point.addScaledVector(pivot,1-split).addScaledVector(normal,centre*split)
      node.position.copy(point).sub(root.position).applyQuaternion(inverse)
      node.quaternion.copy(start).multiply(q.setFromAxisAngle(axis,-error))
      q.copy(slope).multiply(pointRotation.setFromAxisAngle(up,endYaw))
      node.quaternion.slerp(q,smooth(.01,.72,t))
      node.quaternion.multiply(q.setFromEuler(euler.set(mix(error,endPitch,rotation),0,roll)))
      node.quaternion.premultiply(inverse)
    }
    const roll=1-(1-clamp(t/1.02))**1.72
    const tumble=1-(1-clamp(t/.99))**1.58
    const rebound=sin(PI*clamp((t-.63)/.31))
    const twist=abs(yawHit)>1?Math.sign(yawHit):dir
    place(bike.tumble,.547,-.95,.78,-twist*.85,error>1.5?PI-.265:-PI-.265,
      -dir*(1.57*tumble+.14*rebound),tumble)
    place(rider,.969,throwSide,throwForward,twist*.96,error>1.5?PI*1.5:-PI*1.5,
      dir*(.63*sin(PI*roll)+.09*roll-.083*rebound),roll)
    root.updateMatrixWorld(true)
    // Stay together for the first hit, then separate into different
    // ballistic arcs, followed by a shorter rebound and a sliding stop.
    bikeContacts()
    const frameSupport=support(t)
    riderContacts()
    const bodySupport=support(t)
    const first=max(frameSupport,bodySupport)
    const free=smooth(.02,.18,t)*(1-smooth(.36,.61,t))
    const lift=cliff*.027
    outward.copy(normal).applyQuaternion(inverse)
    pivot.copy(up).applyQuaternion(inverse)
    function land(node,base,flight,bounce) {
      const floor=mix(first,base,split)
      let move=lift+mix(floor+max(0,flight),max(floor,flight),free)+bounce
      // If the rider hits the opposite wall of a narrow gully, project
      // out vertically instead of pushing farther along the first normal.
      let miss=depth(move),rise=0
      if(miss>0&&move>floor+.01){
        const turned=(move-floor)*smooth(0,.4,miss)*smooth(-.38,.12,miss-depth(floor))
        move-=turned
        rise=turned*normal.y
        miss=depth(move)
      }
      rise=max(rise,miss/normal.y)
      node.position.addScaledVector(outward,move).addScaledVector(pivot,rise)
    }
    land(rider,bodySupport,t*(2.68-5.15*t),.145*rebound)
    bikeContacts()
    land(bike.tumble,frameSupport,t*(3.62-6.83*t),.097*sin(PI*clamp((t-.52)/.3)))
    machine.copy(bike.tumble.position).applyQuaternion(root.quaternion).add(root.position)
    body.copy(rider.position).applyQuaternion(root.quaternion).add(root.position)
  }

  function camera(eye,b){
    const time=b.crashTime||0
    const t=smooth(0,1.24,time)
    // Follow the separated bodies. From a cliff, shoot back towards the
    // wall from open space, clear of the shoulder and the edge spectators.
    const heading=b.heading??b.yaw??0
    const lateral=normal.x*cos(heading)+normal.z*sin(heading)
    const behind=ground(origin.x-3.6*sin(heading),-origin.z-3.6*cos(heading))-origin.y
    const steep=max(cliff,smooth(2.7,4.3,behind))
    const gully=steep*smooth(.8,3.5,ground(origin.x+5*normal.x,-origin.z-5*normal.z)-origin.y)
    // Atop a high outcrop the camera must also clear its near rim.
    const ledge=inWorld?smooth(.51,1.61,origin.y-b.y):0
    const side=steep>.1&&abs(lateral)>.13?Math.sign(lateral):dir
    target.lerpVectors(machine,body,.524)
    point.set(-sin(heading),0,cos(heading))
    eye.position.copy(target)
      .addScaledVector(across,side*(1.31+1.35*t)*(1-.5*steep))
      .addScaledVector(point,(3.59-1.02*t)*(1-.95*steep))
      .addScaledVector(normal,1.64+.29*t+steep*(2.35-.36*t)-1.82*gully)
      .addScaledVector(up,.87+.72*t+2.05*gully+1.68*ledge)
    const p=eye.position
    function aim(){
      if(inWorld){
        for(const subject of [body,machine]){
          for(let j=1;j<=8;j++){
            const u=j/8
            point.lerpVectors(subject,p,u)
            p.y+=max(0,(ground(point.x,-point.z)+u-point.y)/u)
          }
        }
      }
      eye.lookAt(target)
      eye.rotateZ(.08*(1-t)*sin(time*14))
      // Leave space for the retry choices as the shot settles.
      eye.rotateY(.192*smooth(1.12,1.7,eye.aspect)*smooth(.52,1.05,time))
    }
    aim()
    // Keep the wheels and limbs in view when the pair split vertically
    // down a cliff, including on narrow phone displays.
    const fov=60-8*t+max(0,.92-eye.aspect)*19
    const y=.926*Math.tan(fov*PI/360)*clamp(.7/eye.aspect,1,1.58)
    const x=y*eye.aspect
    q.copy(eye.quaternion).invert()
    function pull(centre,r){
      point.subVectors(centre,p).applyQuaternion(q)
      return point.z+max((abs(point.y)+r*Math.hypot(1,y))/y,(abs(point.x)+r*Math.hypot(1,x))/x)
    }
    const room=max(0,pull(machine,1.01),pull(body,.977))
    if(room>0){
      point.subVectors(p,target).normalize()
      p.addScaledVector(point,room)
      aim()
    }
    return fov
  }
  return {update,camera,impact}
}
