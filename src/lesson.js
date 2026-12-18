import {LINES} from './course.js'
import {pilot} from './physics.js'

const lessons=[
  {line:0,station:26,target:15.5,move:'nohand'},
  {line:0,station:591,target:18,move:'backflip'},
  {line:2,station:886,target:18,move:'spin'}
]
export function lessonStart(index){
  const {line,station}=lessons[index]
  return {line,gate:LINES[line].features.findIndex(f=>f.s===station)}
}

// Slow the clock for each cue. At a teaching point the clock can hold
// completely, so the rider has time to look down at the controls.
export function lessonRate(stage,b,input,index=0){
  if(index===1){
    const active=[input.pump,!input.pump,input.shift<-.5,Math.abs(input.shift)<.27,true]
    return active[stage]?(b.grounded?.78:stage===4?.67:.37):0
  }
  if(index===2){
    const active=[input.pedal>.2,input.pump,input.grab==='barspin',input.steer>.5,Math.abs(input.steer)<.27,true]
    return active[stage]?(b.grounded?.73:stage===5?.58:.36):0
  }
  const engaged=[
    input.pedal>.1,Math.abs(input.steer)>.08,input.front>.1,
    input.pump,!input.pump,input.grab==='nohand',!input.grab,true
  ]
  const stop=[0,9,19,35,46,Infinity,Infinity,Infinity]
  if(!engaged[stage]&&(b.s>=stop[stage]||stage===5&&b.airTime>.08||stage===6&&b.hold>.11))return 0
  if(stage<3)return stage===0?.89:.54
  return stage===7?.56:.29
}
export function teach(stage,b,u,index=0){
  if(index===1){
    if(stage===0&&!b.grounded)return 1
    if(stage===1&&b.airTime>.07)return 2
    if(stage===2&&b.flip>5)return 3
    if(stage===3&&b.flips)return 4
    return stage
  }
  if(index===2){
    if(stage===0&&b.s>=862)return 1
    if(stage===1&&!b.grounded)return 2
    if(stage===2&&b.trickPhase>.23)return 3
    if(stage===3&&b.spin>5)return 4
    if(stage===4&&b.spins)return 5
    return stage
  }
  if(stage===0&&b.s>=7)return 1
  if(stage===1&&Math.abs(u.steer)>.08)return 2
  if(stage===2&&u.front>.1)return 3
  if(stage===3&&b.s>=33&&u.pump&&b.preload>.5)return 4
  if(stage===4&&!u.pump&&b.s>=45)return 5
  if(stage===5&&b.trick==='nohand'&&b.hold>.07)return 6
  if(stage===6&&!u.grab)return 7
  return stage
}
// During the first flight the coach takes over the unused controls. This
// keeps a long brake press or an early grab from stranding a new rider.
export function lessonInput(stage,b,input,guide,index=0){
  const u={...guide,steer:guide.steer||0}
  if(index===1){
    u.pump=stage===0&&input.pump
    u.shift=stage===2&&input.shift<-.5?-1:0
    return u
  }
  if(index===2){
    if(stage===0)u.pedal=input.pedal
    u.pump=stage===1&&input.pump
    if(stage===2)u.grab=input.grab
    if(stage===3)u.steer=Number(input.steer>.5)
    return u
  }
  if(stage===0)u.pedal=input.pedal
  if(stage===1)u.steer=input.steer
  if(stage===2)u.front=input.front
  if(stage===3)u.pump=input.pump&&b.s>=29
  if(stage===4)u.pump=b.s<45||input.pump
  if(stage===5&&!b.grounded&&input.grab==='nohand')u.grab='nohand'
  if(stage===6)u.grab=input.grab==='nohand'?'nohand':''
  return u
}

export function tutorialTick(m,input){
  const {ride,stage,lesson}=m
  const b=ride.b
  const guide=pilot(b,{target:lessons[lesson].target})
  const u=lessonInput(stage,b,input,guide,lesson)
  const events=ride.advance(u)
  m.stage=teach(stage,b,u,lesson)
  return events
}

// Recreate a live pause point for instrumentation using the same bike,
// buttons and timing as the interactive drill.
export function demonstrate(m,goal=Infinity){
  const tasks=[
    [{pedal:1},{steer:-1},{front:1},{pump:true},{},{grab:'nohand'},{},{}],
    [{pump:true},{},{shift:-1},{},{}],
    [{pedal:1},{pump:true},{grab:'barspin'},{steer:1},{},{}]
  ]
  const b=m.ride.b
  while(m.stage<goal&&!b.landing&&!b.crash&&b.time<14){
    tutorialTick(m,{shift:0,steer:0,...tasks[m.lesson][m.stage]})
  }
  return b.landing
}
