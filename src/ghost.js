import {FINISH,LINES} from './course.js'
import {DT} from './physics.js'

// Version, route, row count, then the exact finish time and station.
// The limits cap each optional save at 576,036 characters before decoding.
// A 72-byte row costs 96 base64 characters. A typical run uses 130–145 kB.
const VERSION=1,HEADER=20,STRIDE=4,MAX_SECONDS=360,MAX_ROWS=6000
const key=line=>'dustwake.ghost.'+VERSION+'.'+line
const lineOK=line=>Number.isInteger(line)&&line>=0&&line<LINES.length
const surfaces=['dirt','wood','loose','rock']
const landings=['','clean','heavy','sketchy']
const tricks=['','nohand','onefoot','barspin','tailwhip','extend']

// Preserve accumulated wheel and crank angles, including independently
// locked wheels. replayState interpolates those as continuous quantities.
const wide=['x','y','s','crank','wheel','frontWheel','rearWheel']
const scaled=Object.entries({
  speed:256,vy:256,airHeight:256,airTime:120,
  heading:1024,yaw:1024,pitch:1024,bodyPitch:1024,
  lean:10000,steer:20000,shift:20000,gaze:20000
})
const unit=['compression','crouch','preload','skid','frontSlide','wobble','front','rear','pedal','trickPhase']
const ROW=10+wide.length*4+scaled.length*2+unit.length
const MAX_CHARS=8+4*Math.ceil((HEADER+MAX_ROWS*ROW)/3)

function check(text){
  let n=2166136261
  for(let i=0;i<text.length;i++)n=Math.imul(n^text.charCodeAt(i),16777619)
  return (n>>>0).toString(16).padStart(8,'0')
}
function validPose(f){
  return lineOK(f.line)&&typeof f.grounded==='boolean'&&surfaces.includes(f.surface)&&
    landings.includes(f.landing)&&tricks.includes(f.trick)&&
    Math.abs(f.x)<400&&f.y>-200&&f.y<500&&f.s>=0&&f.s<=FINISH+1&&
    f.crank>=0&&f.crank<5000&&f.wheel>=0&&f.wheel<50000&&
    f.frontWheel>=0&&f.frontWheel<50000&&f.rearWheel>=0&&f.rearWheel<50000
}
function boundary(a,b){
  return a.trick!==b.trick||a.grounded!==b.grounded||a.line!==b.line||a.finished!==b.finished||
    (a.trickPhase===1)!==(b.trickPhase===1)||(a.speed===0)!==(b.speed===0)||
    a.surface!==b.surface||Math.abs(a.compression-b.compression)>.08||
    Math.abs(a.pedal-b.pedal)>.5||Math.abs(a.front-b.front)>.5||Math.abs(a.rear-b.rear)>.5
}
function encode(ride,r){
  const source=ride.frames
  if(!Array.isArray(source)||source.length<2||source.length>MAX_SECONDS/(2*DT)+2)return null
  const first=source[0],last=source.at(-1)
  if(first.time!==0||first.s!==0||!last.finished||last.line!==r.line||last.time!==r.time||
     last.s!==ride.b.s||last.s<FINISH||source.length!==1+Math.ceil(Math.round(r.time/DT)/2))return null

  // Sample spins and flips at 30 Hz. Keep both sides of a touchdown, fork
  // or change of trick so interpolation never starts a grab on the ground.
  const frames=source.filter((f,i)=>i%STRIDE===0||i===source.length-1||(!f.grounded&&i%2===0)||
    boundary(source[i-1],f)||boundary(f,source[i+1]))
  if(frames.length>MAX_ROWS)return null
  const bytes=new Uint8Array(HEADER+ROW*frames.length)
  const data=new DataView(bytes.buffer)
  data.setUint8(0,VERSION)
  data.setUint8(1,r.line)
  data.setUint16(2,frames.length)
  data.setFloat64(4,r.time)
  data.setFloat64(12,last.s)
  let pos=HEADER,previous=-1
  for(const f of frames){
    const tick=Math.round(f.time/DT),pose=f.catchPose
    if(!Number.isFinite(tick)||Math.abs(tick*DT-f.time)>1e-6||tick<=previous||tick-previous>STRIDE*2||
       !validPose(f)||f.crash||f.finished!==(f===last))return null
    previous=tick
    data.setUint16(pos,tick)
    pos+=2
    bytes[pos++]=f.line
    bytes[pos++]=Number(f.grounded)
    bytes[pos++]=surfaces.indexOf(f.surface)
    bytes[pos++]=landings.indexOf(f.landing)
    bytes[pos++]=tricks.indexOf(f.trick)
    const age=pose?Math.round((f.time-pose.time)/DT):0
    if(pose&&(!pose.name||!tricks.includes(pose.name)||!(pose.phase>=0&&pose.phase<=1)||
      !(age>=0&&age<=25&&age<=tick)))return null
    bytes[pos++]=pose?tricks.indexOf(pose.name):0
    bytes[pos++]=pose?Math.round(255*pose.phase):0
    bytes[pos++]=age
    for(const field of wide){
      data.setFloat32(pos,f[field])
      pos+=4
    }
    for(const [field,scale] of scaled){
      const value=Math.round(f[field]*scale)
      if(!Number.isFinite(value)||Math.abs(value)>32767)return null
      data.setInt16(pos,value)
      pos+=2
    }
    for(const field of unit){
      const v=f[field]
      if(!(v>=0&&v<=1))return null
      bytes[pos++]=Math.round(255*v)
    }
  }
  let binary=''
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192))
  const text=btoa(binary)
  return check(text)+text
}

function decode(raw,line,expected){
  if(typeof raw!=='string'||raw.length<8||raw.length>MAX_CHARS)return null
  const text=raw.slice(8)
  if(check(text)!==raw.slice(0,8))return null
  let binary
  try{binary=atob(text)}catch{return null}
  if(binary.length<HEADER)return null
  const bytes=new Uint8Array(binary.length)
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i)
  const data=new DataView(bytes.buffer)
  const count=data.getUint16(2),duration=data.getFloat64(4),end=data.getFloat64(12)
  if(bytes[0]!==VERSION||bytes[1]!==line||count<2||count>MAX_ROWS||HEADER+ROW*count!==bytes.length||
     !(duration>0&&duration<=MAX_SECONDS)||!(end>=FINISH&&end<=FINISH+1)||
     (expected!==undefined&&duration!==expected))return null
  let pos=HEADER,previous=-1
  const frames=[]
  for(let i=0;i<count;i++){
    const tick=data.getUint16(pos)
    if(i===0?tick!==0:tick<=previous||tick-previous>2*STRIDE)return null
    previous=tick
    pos+=2
    const route=bytes[pos++],ground=bytes[pos++]
    const surface=surfaces[bytes[pos++]],landing=landings[bytes[pos++]],trick=tricks[bytes[pos++]]
    const caught=tricks[bytes[pos++]],phase=bytes[pos++]/255,age=bytes[pos++]
    if(ground>1||caught===undefined||age>25||age>tick)return null
    const f={time:tick*DT,line:route,grounded:!!ground,surface,landing,trick,
      catchPose:caught?{name:caught,phase,time:(tick-age)*DT}:null,crash:'',crashTime:0,finished:i===count-1}
    for(const field of wide){
      f[field]=data.getFloat32(pos)
      pos+=4
    }
    for(const [field,scale] of scaled){
      f[field]=data.getInt16(pos)/scale
      pos+=2
    }
    for(const field of unit)f[field]=bytes[pos++]/255
    if(!validPose(f))return null
    frames.push(f)
  }
  const last=frames.at(-1)
  if(frames[0].s!==0||last.line!==line||Math.abs(last.s-end)>.001||Math.abs(last.time-duration)>1e-6)return null
  last.s=end
  last.time=duration
  return {line,frames,duration}
}

// Use the exact unrounded time from the main record. A missing recording
// or a failed quota write must never pair a stale ghost with a faster time.
export function readGhost(line,recordTimeSeconds,storage){
  if(!lineOK(line)||!Number.isFinite(recordTimeSeconds)||recordTimeSeconds<=0||recordTimeSeconds>MAX_SECONDS)return null
  try{return decode((storage??globalThis.localStorage).getItem(key(line)),line,recordTimeSeconds)}
  catch{return null}
}

export function writeGhost(ride,storage){
  try{
    const r=ride.result()
    if(!lineOK(r.line)||!r.finished||r.crashed||r.partial||!(r.time>0&&r.time<=MAX_SECONDS))return false
    const store=storage??globalThis.localStorage
    const name=key(r.line),existing=decode(store.getItem(name),r.line)
    if(existing&&existing.duration<=r.time)return false
    const value=encode(ride,r)
    if(!value)return false
    store.setItem(name,value)
    return true
  }catch{return false}
}
