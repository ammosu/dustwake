import assert from 'node:assert/strict'
import {Ride,replayState} from '../src/run.js'
import {clockAt} from '../src/pace.js'
import {DT,meetsGround,pilot} from '../src/physics.js'
import {LINES} from '../src/course.js'
import {wrap} from '../src/math.js'
import {assign} from '../src/bindings.js'
import {readSave,recordResult,writeSave} from '../src/storage.js'
import {readGhost,writeGhost} from '../src/ghost.js'

function memory(){
  const data=new Map()
  return {
    data,
    getItem:key=>data.get(key)??null,
    setItem:(key,value)=>data.set(key,value)
  }
}

function checkReplay(ride,ghost){
  const {frames,duration,line}=ghost
  assert.equal(line,ride.line)
  assert.equal(duration,ride.b.time)
  assert.equal(frames[0].time,0)
  assert.equal(frames.at(-1).time,duration)
  assert.equal(frames.at(-1).s,ride.b.s)
  assert.ok(frames.length<ride.frames.length/2)
  for(let i=1;i<frames.length;i++){
    const gap=frames[i].time-frames[i-1].time
    assert.ok(gap>0&&gap<=8*DT+1e-6)
  }
  for(let s=0;s<ride.b.s;s++){
    assert.ok(Math.abs(clockAt(ride.frames,s)-clockAt(frames,s))<.002)
  }
  // Compare the interpolated pose at every original 60 Hz camera sample.
  for(const f of ride.frames){
    const g=replayState(frames,f.time)
    for(const k of ['grounded','surface','line','trick','landing','finished'])assert.equal(g[k],f[k])
    for(const k of Object.keys(f))if(typeof f[k]==='number')assert.ok(Number.isFinite(g[k]),k)
    assert.ok(Math.hypot(g.x-f.x,g.y-f.y,g.s-f.s)<.05)
    for(const k of ['crank','wheel','frontWheel','rearWheel'])assert.ok(Math.abs(g[k]-f[k])<.04,k)
    for(const k of ['pitch','bodyPitch','yaw','heading'])assert.ok(Math.abs(wrap(g[k]-f[k]))<.08,k)
    for(const k of ['trickPhase','lean','compression','crouch','preload','shift','pedal'])
      assert.ok(Math.abs(g[k]-f[k])<.1,k)
  }
}

// Start on a different line, catch a late no-hander and choose Honeycomb at the fork.
function quickerRun(){
  const r=new Ride(2),b=r.b
  while(!b.finished&&!b.crash&&b.time<120){
    const u=pilot(b.s>80&&b.s<125?{...b,line:0}:b,{target:19})
    if(!b.grounded&&b.s<80&&meetsGround(b,.107))u.grab='nohand'
    r.advance(u)
  }
  assert.ok(b.finished&&r.line===0)
  assert.ok(r.frames.some(f=>f.catchPose))
  return r
}

export function runGhostTests(){
  const store=memory(),profile=readSave(store)
  assign(profile.settings.bindings.keys,'pedal','KeyS')
  profile.settings.invert=true
  const originals=LINES.map(({id})=>{
    const ride=new Ride(id)
    ride.simulate(120,{tricks:true})
    assert.ok(recordResult(profile,ride.result()).time)
    assert.ok(writeSave(profile,store))
    assert.ok(writeGhost(ride,store))
    assert.ok([...store.data.values()].at(-1).length<160000)
    return ride
  })
  assert.equal(store.data.size,LINES.length+1)
  assert.deepEqual(readSave(store),profile)
  for(const r of originals){
    const time=readSave(store).records[r.line].time
    checkReplay(r,readGhost(r.line,time,store))
    assert.equal(readGhost(r.line,time+DT,store),null)
    assert.equal(writeGhost(r,store),false)
  }

  const fast=quickerRun(),old=originals[0]
  const full={getItem:store.getItem,setItem(){throw Error('full')}}
  assert.equal(writeGhost(fast,full),false)
  assert.equal(readGhost(0,fast.b.time,store),null)
  assert.ok(readGhost(0,old.b.time,store))
  assert.ok(writeGhost(fast,store))
  assert.equal(writeGhost(old,store),false)
  assert.equal(readGhost(0,old.b.time,store),null)
  const ghost=readGhost(0,fast.b.time,store)
  assert.equal(ghost.frames[0].line,2)
  assert.equal(ghost.frames.at(-1).line,0)
  const before=fast.frames.find(f=>f.catchPose).catchPose
  const after=ghost.frames.find(f=>f.catchPose).catchPose
  assert.equal(after.name,before.name)
  assert.ok(Math.abs(after.time-before.time)<1e-6&&Math.abs(after.phase-before.phase)<.003)
  assert.deepEqual(readSave(store),profile)

  const incomplete=new Ride(),section=new Ride(0,5),retried=new Ride()
  section.simulate(110)
  retried.simulate(10)
  retried.retry()
  retried.simulate(110)
  assert.ok(section.b.finished&&retried.b.finished)
  const empty=memory()
  for(const ride of [null,{},incomplete,section,retried])assert.equal(writeGhost(ride,empty),false)
  for(let i=0;i<1200&&!incomplete.b.crash;i++)incomplete.advance({pedal:1,steer:1})
  assert.ok(incomplete.b.crash)
  assert.equal(writeGhost(incomplete,empty),false)
  assert.equal(empty.data.size,0)

  const broken={getItem(){throw Error('blocked')}}
  for(const unavailable of [broken,{}]){
    assert.equal(readGhost(0,fast.b.time,unavailable),null)
    assert.equal(writeGhost(fast,unavailable),false)
  }
  for(const bad of [undefined,null,0,-1,NaN,Infinity,'74',Symbol()])assert.equal(readGhost(0,bad,store),null)
  const one=memory()
  assert.ok(writeGhost(fast,one))
  const [[name,value]]=one.data
  assert.equal(readGhost(2,fast.b.time,{getItem:()=>value}),null)
  const damage=value.slice(0,99)+(value[99]==='A'?'B':'A')+value.slice(100)
  for(const raw of [null,{},'','corrupt',value.slice(0,-4),damage,'x'.repeat(1000000)]){
    one.setItem(name,raw)
    assert.equal(readGhost(0,fast.b.time,one),null)
  }
  assert.ok(writeGhost(fast,one))
  assert.ok(readGhost(0,fast.b.time,one))
}

