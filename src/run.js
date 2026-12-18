import {DT,spawn,step,pilot,chassisYaw} from './physics.js'
import {LINES,center,width,closest,FORK} from './course.js'
import {scoreCard,scoreStep,marks} from './judging.js'
import {clamp,wrap,mix} from './math.js'

const cachedGates=[]
// Capture legitimate roll-in speeds at a safe restart on each approach.
// Never place a gate between a lip and its landing.
export function checkpoints(line){
  if(cachedGates[line])return cachedGates[line]
  const b=spawn(line),features=LINES[line].features
  const gates=[{s:0,speed:0,index:0}]
  for(let i=0;i<180/DT&&!b.crash&&!b.finished&&gates.length<features.length;i++){
    step(b,pilot(b))
    const f=features[gates.length]
    const dist=f.knots?35:24
    const limit=Math.max(f.s-dist,features[gates.length-1].s+5)
    if(b.s>=limit&&b.grounded&&b.compression<.22){
      const speed=Math.min(b.speed,19)
      gates.push({s:b.s,index:gates.length,speed:f.preload?Math.max(speed,f.approach[0]/3.6):speed})
    }
  }
  cachedGates[line]=gates
  return gates
}

// Store only renderable state. Input samples are not needed to seek or
// change camera. Wrapped interpolation handles the reset after a full flip.
const interpolated=['x','y','s','speed','vy','crank','wheel','frontWheel','rearWheel','compression','crouch','preload','skid','frontSlide','wobble',
  'lean','steer','gaze','front','rear','pedal','shift','airHeight','airTime','crashTime']
const angular=['heading','yaw','pitch','bodyPitch']
function capture(b){
  const f={time:b.time,grounded:b.grounded,surface:b.surface,trick:b.trick,trickPhase:b.trickPhase,
    crash:b.crash,line:b.line,finished:b.finished,landing:b.landing,catchPose:b.catchPose}
  for(const k of interpolated)f[k]=b[k]
  for(const k of angular)f[k]=b[k]
  f.yaw=chassisYaw(b)
  return f
}
export function replayState(frames,t){
  let lo=0,hi=frames.length-1
  while(lo+1<hi){
    const i=(lo+hi)>>1
    if(frames[i].time<t)lo=i
    else hi=i
  }
  const a=frames[lo],b=frames[hi]
  const u=clamp((t-a.time)/Math.max(b.time-a.time,DT))
  const frame={...(u<.5?a:b),time:mix(a.time,b.time,u)}
  for(const k of interpolated)frame[k]=mix(a[k],b[k],u)
  for(const k of angular)frame[k]=a[k]+wrap(b[k]-a[k])*u
  if(a.trick===b.trick)frame.trickPhase=mix(a.trickPhase,b.trickPhase,u)
  else if(a.trick&&b.catchPose?.name===a.trick){
    // A short grab can finish between the camera's 60 Hz samples.
    // Keep both limbs moving through the actual touchdown tick.
    const c=b.catchPose
    if(frame.time<c.time){
      frame.trick=a.trick
      frame.catchPose=null
      frame.trickPhase=mix(a.trickPhase,c.phase,clamp((frame.time-a.time)/(c.time-a.time)))
    }else{
      frame.trick=''
      frame.trickPhase=0
      frame.catchPose=c
    }
  }
  return frame
}

export class Ride {
  constructor(line=0,feature=0){
    this.line=line
    this.gates=checkpoints(line)
    this.retries=0
    this.reset(feature)
  }
  reset(feature=0,restore=false){
    const gate=this.gates[clamp(feature,0,this.gates.length-1)]
    this.b=spawn(this.line,gate.s,gate.speed)
    if(restore&&gate.index>0&&this.snapshot&&this.snapshot.index===gate.index){
      this.card=structuredClone(this.snapshot.card)
      this.b.time=this.card.elapsed
      this.frames.length=this.snapshot.length
      this.retries++
    }else{
      this.frames=[]
      this.card=scoreCard(this.line,gate.s)
      this.retries=0
    }
    this.restart={s:gate.s,time:this.b.time}
    this.ticks=0
    this.gate=gate
    this.frames.push(capture(this.b))
    this.saveGate()
    return this.b
  }
  saveGate(){
    this.snapshot={index:this.gate.index,card:structuredClone(this.card),length:this.frames.length-1}
  }
  retry(){
    return this.reset(this.gate.index,true)
  }
  get nextFeature(){
    const features=LINES[this.line].features
    return features.find(f=>f.s>this.b.s)||null
  }
  practiceDone(feature){
    const {b,card}=this
    if(b.crash)return b.crashTime>=1.05
    if(b.finished)return true
    const hit=card.landings.find(e=>Math.abs(e.lip-feature.s)<1.25)
    return hit?b.time>=hit.time+.38:b.s>=feature.s+5&&b.grounded
  }
  // The signed fork shares its approach and first three checkpoints. Once
  // the trails separate, score the branch under the rider, including when
  // they change their mind about the line they picked at the summit.
  followFork(){
    const b=this.b
    if(b.s<FORK+18||b.s>FORK+25||b.crash)return
    const next=closest(b.x,b.s)
    if(next===this.line)return
    const dx=Math.abs(b.x-center(next,b.s))
    if(dx>width(next,b.s)||Math.abs(b.x-center(this.line,b.s))-dx<2.4)return
    this.line=this.card.route=b.line=next
    this.gates=checkpoints(next)
    this.gate=this.gates[this.gate.index]
    this.snapshot.card.route=next
    b.events.push({type:'branch',line:next})
  }
  advance(input) {
    const b=this.b
    const wasDone=b.finished||b.crash
    step(b,input,DT)
    if(wasDone)return b.events
    this.followFork()
    scoreStep(this.card,b,DT)
    if(++this.ticks%2===0||b.finished||b.crash)this.frames.push(capture(b))
    const next=this.gates[this.gate.index+1]
    if(next&&b.s>=next.s&&b.grounded&&!b.crash&&Math.abs(b.x-center(b.line,b.s))<width(b.line,b.s)*1.3){
      this.gate=next
      this.saveGate()
      b.events.push({type:'checkpoint',index:next.index})
    }
    return b.events
  }
  simulate(seconds,options={}){
    const count=Math.round(seconds/DT)
    for(let i=0;i<count&&!this.b.finished&&!this.b.crash;i++)
      this.advance(pilot(this.b,options))
    return this.b
  }
  result(){
    const b=this.b
    return {line:b.line,time:b.time,finished:b.finished,crashed:!!b.crash,reason:b.crash,
      partial:this.retries>0||this.card.start>0,marks:marks(this.card),moment:this.card.bestMoment,
      clean:this.card.clean,air:this.card.air,moves:this.card.landings.reduce((n,e)=>n+e.moves.length,0)}
  }
}
