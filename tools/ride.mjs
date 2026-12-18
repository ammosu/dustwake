// Diagnostics run the same fixed-step bike and use the same input path as a human.
import {LINES,center,width} from '../src/course.js'
import {DT,step,pilot,spawn} from '../src/physics.js'
import {random,clamp} from '../src/math.js'

export function run(line,options={}) {
  const b=spawn(line), rng=random(options.seed||42)
  let bias=0, maxDev=0, maxSpeed=0,air=0,lastLip=0
  const events=[]
  for(let i=0;i<180/DT&&!b.crash&&!b.finished;i++){
    const input=pilot(b,options)
    if(options.noise){
      if(i%19===0)bias=(rng()-.5)*2*options.noise
      input.steer=clamp(input.steer+bias,-1,1)
    }
    step(b,input)
    maxDev=Math.max(maxDev,Math.abs(b.x-center(line,b.s))/width(line,b.s))
    maxSpeed=Math.max(b.speed,maxSpeed)
    for(const e of b.events) {
      if(e.type==='jump')lastLip=b.s
      if(e.type==='land')air+=e.air
      events.push({...e,time:b.time,s:b.s,v:b.speed,lip:lastLip})
    }
    options.tick?.(b,input)
  }
  return {finished:b.finished,crash:b.crash,s:b.s,time:b.time,events,maxSpeed,maxDev,air}
}

// Isolate each obstacle. Every increment is an actual simulated departure or entry.
// A run into the near wall of a gap never counts as a pass.
export function checkFeature(line,f,speed,load=0) {
  const start=f.s-(f.knots ? .1 : 12)
  const b=spawn(line,start,speed)
  const original=b.s
  let jump=false,land=false
  b.preload=load
  let result={}
  for(let i=0;i<6/DT&&!b.crash&&!b.finished;i++){
    const input=pilot(b,{target:speed})
    if(f.knots)input.pump=load>0
    step(b,input)
    for(const e of b.events){
      if(e.type==='jump')jump=true
      if(e.type==='land'){
        land=true
        result={air:e.air,impact:e.impact,grade:e.grade,landing:b.s-f.s}
      }
    }
    if(f.knots?land:b.s>f.s+11)break
  }
  const passed=!b.crash&&(f.knots?(jump&&land&&b.s>f.s+(f.span||3)):b.s>f.s+11)
  return {passed,...result,travel:b.s-original}
}

export function ranges(line,f,load=0,min=10,max=24,delta=.5) {
  const windows=[]
  let current=null
  for(let v=min;v<=max;v+=delta){
    const {passed}=checkFeature(line,f,v,load)
    if(!passed){current=null;continue}
    if(!current){current=[v,v];windows.push(current)}
    current[1]=v
  }
  return windows
}

if(process.argv[1]?.endsWith('ride.mjs')){
  const n=Number(process.argv[2]||0)
  for(const l of LINES){
    const r=run(l.id)
    console.log(l.name,r.finished?'finished':r.crash,r.time.toFixed(2)+'s','in air',r.air.toFixed(2)+'s',
      'peak',Math.round(r.maxSpeed*3.6)+'km/h','max drift',r.maxDev.toFixed(2)+' half widths')
    for(const f of l.features)console.log(f.name.padEnd(16),ranges(l.id,f).map(w=>w.join('–')).join(', '),'m/s')
    if(n>0){
      for(const noise of [.1,.25,.45]){
        const failures={}
        for(let j=0;j<n;j++){
          const sim=run(l.id,{noise,seed:j*3731+555})
          if(!sim.finished){
            const what=l.features.reduce((a,b)=>Math.abs(b.s-sim.s)<Math.abs(a.s-sim.s)?b:a).name
            failures[what]=(failures[what]||0)+1
          }
        }
        console.log('noise ±'+noise,'failures of '+n,failures)
      }
    }
  }
}
