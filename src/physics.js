import {height,grade,surface,center,altitude,width,closest,FORK,FINISH,LINES} from './course.js'
import {clamp,damp,wrap,mix,smooth} from './math.js'
import {AIR_DEAD_ZONE,clearMoves,airControls,stuntPilot,unfinished} from './tricks.js'

export const DT=1/120
export const G=10.8
const heading=(line,s,d=1)=>Math.atan2(center(line,s+d)-center(line,s-d),2*d)
const turnLimit=v=>Math.min(1.28,v*.32,14/Math.max(v,1))

// Assume uninterrupted flight for t seconds. Yaw stunts leave the
// trajectory unchanged. Include the semi-implicit integrator's extra dt.
export function meetsGround(b,t){
  const d=b.flightSpeed*t
  const then=height(b.x+Math.sin(b.heading)*d,b.s+Math.cos(b.heading)*d)
  return b.y+b.vy*t-.5*G*t*(t+DT)<=then
}

function steerInput(b,input) {
  const raw=clamp(input.steer||0,-1,1)
  if(!b.grounded||!input.assist)return raw
  // At the shared fan, straighten into the lane being steered towards.
  // Keep helping toward the selected outside line while the rider is
  // pressing that way, even if the middle trail is still closer.
  const across=raw*(b.line-1)<=0
  const lane=across&&b.s>FORK+2&&b.s<FORK+25&&Math.abs(raw)>.08?
    closest(b.x+Math.sin(b.yaw)*5+raw*.52,b.s+5):b.line
  const drift=b.x-center(lane,b.s)
  const angle=heading(lane,b.s,3)-b.yaw
  // Dampen a tap and help straighten up. Limit the corrective torque so
  // following a bend (especially the fork) still takes deliberate input.
  const recovery=clamp(angle*2.9-drift*.13,-.34,.34)
  return clamp(raw*(1-.37*input.assist)+recovery*input.assist,-1,1)
}

export function spawn(line=0,s=0,speed=0) {
  const x=center(line,s), y=height(x,s), yaw=heading(line,s)
  const pitch=Math.atan(grade(x,s,yaw))
  const b={
    line,s,x,y,time:0,speed,yaw,pitch,lean:0,steer:0,gaze:0,grounded:true,surface:surface(x,s),
    skid:0,slide:0,front:0,rear:0,pedal:0,crank:0,wheel:0,shift:0,preload:0,compression:0,crouch:0,
    frontWheel:0,rearWheel:0,frontRoll:speed,rearRoll:speed,
    rebound:0,lastGrade:pitch,stuck:0,frontSlide:0,airTime:0,crash:'',crashTime:0,finished:false,
    vy:0,flightSpeed:0,heading:yaw,airHeight:0,wobble:0,launch:0,landing:'',buffer:0,lockedGrab:'',events:[]
  }
  clearMoves(b)
  return b
}

// Impact is the component into the ground, in m/s. Angles are radians.
export function landing(impact,pitch,yaw,roll,trick=0) {
  const severity=Math.max(0,impact)+Math.abs(wrap(pitch))*8+Math.abs(wrap(yaw))*7+Math.abs(roll)*5+trick*11
  if(trick>.85||severity>15||Math.abs(wrap(pitch))>.98||Math.abs(wrap(yaw))>.95||Math.abs(roll)>1.04)return 'crash'
  if(severity>11)return 'sketchy'
  if(severity>8.6)return 'heavy'
  return 'clean'
}

function bail(b,reason) {
  if(b.crash)return
  b.crash=reason
  b.events.push({type:'crash',reason})
}

// Straighten along the protected edges of the timing lane and finish
// corral. Ease the bars before the rider's shoulder reaches the posts.
// A jump keeps its sideways momentum, even here.
function guardRail(b,limit,reach,dt){
  const side=Math.sign(b.yaw)
  const cap=Math.atan2(Math.max(0,limit-b.x*side),reach)
  const outward=Math.abs(b.yaw)
  if(outward<=cap)return
  b.speed*=Math.cos(outward-cap)
  b.yaw=side*cap
  b.lean=damp(b.lean,0,22,dt)
}

function launch(b,pop,slope) {
  b.catchPose=null
  b.contactSlip=null
  clearMoves(b)
  b.takeoffSpeed=b.speed
  b.pop=pop
  b.grounded=false
  b.buffer=0
  b.preload=0
  b.airTime=0
  b.flightSpeed=b.speed/Math.hypot(1,slope)
  b.vy=b.flightSpeed*slope+pop
  b.launch=b.s
  b.heading=b.yaw
  b.airLock=Math.abs(b.rawSteer)>=AIR_DEAD_ZONE
  b.events.push({type:'jump',speed:b.speed,pop})
}
function insideCut(line,s){
  return LINES[line].features.find(f=>s>f.s&&(f.span||f.fall)&&s<f.s+(f.span||3))
}
// A rear wheel slightly across the direction of travel scrubs sideways
// on contact. Keep the yaw used for steering separate from that short
// slide, so a save does not immediately send the rider off the ridge.
export function chassisYaw(b){
  const slip=b.contactSlip
  return slip?b.yaw+slip.angle*(1-smooth(0,.195,b.time-slip.time)):b.yaw
}

function touchDown(b,y) {
  const angle=Math.atan(grade(b.x,b.s,b.heading))
  const impact=Math.max(0,b.flightSpeed*Math.sin(angle)-b.vy*Math.cos(angle))
  const left=unfinished(b)
  const pitchError=wrap(b.pitch-angle), yawError=wrap(b.yaw-b.heading)
  // A glancing blow against a steep wall has little normal velocity.
  // Both wheels still have to make it across to the actual landing.
  const wall=insideCut(b.line,b.s)
  const gradeHit=wall?'crash':landing(impact,pitchError,yawError,b.lean,left)
  const hit={type:'land',impact,grade:gradeHit,air:b.airTime,length:b.s-b.launch,range:b.flightSpeed*b.airTime,
    rise:b.peakAir,drop:b.takeoffY-y,moves:b.airTricks.slice(),pitchError,yawError,takeoffSpeed:b.takeoffSpeed}
  b.events.push(hit)
  b.landing=gradeHit
  if(gradeHit==='crash'){
    b.crashHit=hit
    const lip=wall||LINES[b.line].features.find(f=>f.knots&&Math.abs(b.launch-f.s)<1)
    const short=lip?.span&&b.s<=lip.s+lip.span+.5
    b.contact=lip
    bail(b,short?'Cased the gap':wall?'Short drop':left>.45?'Unfinished trick':
      Math.abs(yawError)>.8?'Sideways':Math.abs(pitchError)>.8?'Over-rotated':
      Math.abs(b.lean)>.86?'Banked':lip&&b.s-lip.s>36?'Overshot':'Impact')
  }
  if(gradeHit==='sketchy')b.wobble=1
  b.speed=Math.max(1,b.flightSpeed*Math.cos(angle)+b.vy*Math.sin(angle))*
    ({clean:.99,heavy:.9,sketchy:.76,crash:.52}[gradeHit])
  b.grounded=true
  b.y=y
  b.airHeight=0
  b.lastGrade=angle
  // The wheels hit before the rider sinks into the bike. A long flight
  // unloads the springs fully, adding a little more travel on contact.
  b.rebound=Math.min(34,impact*4.12+2.15*clamp(b.airTime*1.6))
  b.vy=0
  if(!b.crash){
    b.contactSlip={angle:yawError,time:b.time}
    b.yaw=b.heading
    b.pitch=angle+pitchError
    if(b.trick)b.catchPose={name:b.trick,phase:b.trickPhase,time:b.time}
    b.trick=''
    b.trickPhase=0
  }
  b.airTime=0
}

export function step(b,input={},dt=DT) {
  b.events.length=0
  if(b.crash){ b.crashTime+=dt; return }
  if(b.finished)return
  b.time+=dt
  if(b.contactSlip&&b.time-b.contactSlip.time>.195)b.contactSlip=null
  if(b.catchPose&&b.time-b.catchPose.time>.205)b.catchPose=null
  const x=b.x, s=b.s, l=b.line, v=b.speed
  b.surface=surface(x,s)
  const grip={wood:.91,dirt:1,loose:.6,rock:.38}[b.surface]
  b.front=clamp(input.front||0)
  b.rear=clamp(input.rear||0)
  b.pedal=clamp(input.pedal||0)
  // One press commits to one barspin or whip, even across two jumps.
  if(b.lockedGrab&&b.lockedGrab!==input.grab)b.lockedGrab=''
  b.rawSteer=input.steer||0
  b.steer=damp(b.steer,steerInput(b,input),16,dt)
  b.shift=damp(b.shift,input.shift||0,7,dt)
  b.wobble*=Math.exp(-dt*(1.55+Math.max(0,-b.rawSteer*Math.sin(b.time*14))*3))
  b.rebound+=(-300*b.compression-21*b.rebound)*dt
  b.compression=clamp(b.compression+b.rebound*dt)
  b.crouch=damp(b.crouch,b.compression,b.compression>b.crouch?13:8.2,dt)
  if(b.grounded) {
    const load=b.preload
    const up=load>.1 && !input.pump
    b.preload=up?0:damp(b.preload,input.pump?1:0,5,dt)
    const slope=grade(x,s,b.yaw)
    const angle=Math.atan(slope)
    const c=1/Math.hypot(1,slope)
    const roughness=1-grip
    const loadShift=b.shift*.18+clamp(-slope,0,1)*.12+b.front*.16
    b.skid=damp(b.skid,clamp((b.rear*.94+b.front*.12-(.63-loadShift)*grip)*2.5)*clamp(v*.2),14,dt)
    b.frontSlide=damp(b.frontSlide,clamp((b.front-(.94+loadShift)*grip)*1.9)*clamp(v*.2),12,dt)
    // An increasing grade loads both springs in the bottom of a transition.
    const curvature=clamp(angle-b.lastGrade,-.12,.12)
    const force=clamp(curvature*v/dt*.008,0,.54)
    const rumble=(.024+roughness*.23)*clamp(v/10)*(.5+.5*Math.sin(s*5.1))
    b.rebound+=(force+rumble)*300*dt
    b.lastGrade=angle
    const power=b.pedal*4.7*clamp(1-v/20)
    const resistance=.32+.0064*v*v*(1-b.shift*.085)+roughness*v*.62
    const brakes=grip*(b.front*(8.2-b.frontSlide*3.3)+b.rear*(4.6-b.skid*.8))
    const pump=load*clamp(curvature*v/dt*.08)*1.45
    b.speed=clamp(v+(-G*slope*c+power-resistance-brakes+pump)*dt,0,32)
    const slip=1-b.skid*.34-b.frontSlide*.55
    const steer=b.steer*grip*slip+(b.wobble*.48+b.skid*.08)*Math.sin(b.time*14)
    const leanAngle=clamp(v*.07,.08,.78)
    b.lean=damp(b.lean,steer*leanAngle,13,dt)
    // Loose shoulders can shed a tyre sideways even when heading across the
    // slope. The component of gravity beyond available grip starts a slide.
    const cross=grip<.8?grade(x,s,b.yaw+Math.PI/2):0
    const side=Math.max(0,Math.abs(cross)-grip*1.6*slip)
    const pull=-Math.sign(cross)*G*side/Math.hypot(1,cross,slope)
    b.slide=damp(b.slide+pull*dt,0,side>0?1.3:7,dt)
    const yawRate=mix(steer,b.lean/leanAngle,.62)*turnLimit(v)+b.slide*.11
    b.yaw=clamp(b.yaw+yawRate*dt,-1.35,1.35)
    if(s<8)guardRail(b,1.08+1.27*smooth(5.9,8,s),1.65,dt)
    if(s>FINISH-37)guardRail(b,4.15,3.5,dt)
    b.heading=b.yaw
    b.pitch=damp(b.pitch,angle-b.shift*.073-b.front*.038,16,dt)
    const travel=b.speed*dt*c
    const sideways=b.slide*dt/Math.hypot(1,cross)
    b.s+=travel*Math.cos(b.yaw)-sideways*Math.sin(b.yaw)
    b.x+=travel*Math.sin(b.yaw)+sideways*Math.cos(b.yaw)
    const lip=LINES[l].features.find(f=>f.knots&&s<=f.s&&b.s>f.s)
    if(up && LINES[l].features.some(f=>f.knots&&f.s>=s&&f.s-s<v*.32))b.buffer=load
    if(lip && Math.abs(x-center(l,s))<=width(l,s)*1.32) {
      const lipSlope=(altitude(l,lip.s)-altitude(l,lip.s-.3))/.3*Math.cos(b.yaw)
      b.y=altitude(l,lip.s)+lipSlope*(b.s-lip.s)
      launch(b,.45+b.buffer*2.4+load*Number(!up)*1.15,lipSlope)
    } else {
      const y=height(b.x,b.s)
      if(up&&!b.buffer&&v>2) launch(b,.8+load*1.8,slope)
      else if(y<b.y+travel*(slope-.45) && travel>0)launch(b,.1,slope)
      else b.y=y
    }
    const path=s>FORK&&s<FORK+26?closest(x,s):l
    const offset=Math.abs(x-center(path,s))
    if(Math.abs(b.slide)>2.25||offset>width(path,s)+2 &&
      (Math.abs(slope)>1.45||offset>10))bail(b,'Off the ridge')
    if(b.grounded&&insideCut(l,b.s))bail(b,'Off the ridge')
    b.stuck=v<.6&&b.pedal>.7&&b.front+b.rear<.1?b.stuck+dt:0
    if(b.stuck>1.25)bail(b,'Stalled')
    b.crank+=dt*(b.pedal*clamp(v*.83,3,9))
  } else {
    b.airTime+=dt
    b.vy-=G*dt
    b.y+=b.vy*dt
    b.s+=b.flightSpeed*Math.cos(b.heading)*dt
    b.x+=b.flightSpeed*Math.sin(b.heading)*dt
    b.speed=Math.hypot(b.vy,b.flightSpeed)
    // A fresh turn just before touchdown is usually preparation for the
    // next bend. Assist only absorbs the start of a turn, never a spin
    // already in progress. Predict contact along the current trajectory.
    if(input.assist&&b.vy<0&&!b.airLock&&Math.abs(input.steer||0)>=AIR_DEAD_ZONE&&
       Math.abs(wrap(b.spin))<.09&&Math.abs(b.spinRate)<.22){
      if(meetsGround(b,.60*input.assist))b.airLock=true
    }
    airControls(b,input,dt)
    const y=height(b.x,b.s)
    b.airHeight=b.y-y
    b.peakAir=Math.max(b.peakAir,b.airHeight)
    if(b.y<=y)touchDown(b,y)
  }
  if((b.s>FINISH-36.5&&Math.abs(b.x)>4.45)||
     (b.s<7.5&&Math.abs(b.x)>1.23+1.25*smooth(5.9,7.5,b.s)))bail(b,'Fence')
  // A free wheel conserves its rotation in flight. On the ground the
  // contact patch drives it until the corresponding brake locks the rim.
  if(b.grounded){
    // Raise the eyes to the next transition before the tyres start
    // climbing it. On cliff edges keep looking across the cut.
    const far=15+b.speed*.2
    const rise=(altitude(l,b.s+far)-altitude(l,b.s+5))/(far-5)
    const up=Math.atan(rise)-Math.sin(b.pitch)
    b.gaze=damp(b.gaze,clamp(up*.45,-.045,.18)*clamp(b.speed/9),10,dt)
    b.bodyPitch=b.pitch
    b.frontRoll=b.speed*(1-b.frontSlide)
    b.rearRoll=b.speed*(1-b.skid)
  }else{
    b.gaze=damp(b.gaze,0,8,dt)
    b.frontRoll=Math.max(0,b.frontRoll-(b.front*52+.13)*dt)
    b.rearRoll=Math.max(0,b.rearRoll-(b.rear*48+.24)*dt)
  }
  b.frontWheel+=dt*b.frontRoll/.36
  b.rearWheel+=dt*b.rearRoll/.36
  b.wheel=b.frontWheel
  if(b.s>=FINISH&&!b.crash) {
    b.finished=true
    b.events.push({type:'finish'})
  }
}

// Steer for a future point on the track. This pilot only produces player inputs.
export function pilot(b,opts={}) {
  if(!b.grounded && opts.tricks)return stuntPilot(b)
  const l=b.line, s=b.s, v=b.speed
  const d=clamp(v*.66,3,16)
  const dx=center(l,s+d)-b.x
  const error=Math.atan2(dx,d)-b.yaw
  const steer=clamp(2*error*Math.max(v,4)/(d*Math.min(1.28,14/Math.max(v,1))),-1,1)
  const target=opts.target||18
  const pump=LINES[l].features.some(f=>(f.preload||opts.tricks&&f.rise>.4)&&f.s>s&&f.s-s<10)
  return {steer:b.grounded?steer:0,pedal:clamp((target-v)*.7),front:clamp((v-target)*.48),pump}
}

