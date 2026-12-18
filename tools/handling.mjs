// node tools/handling.mjs [trials per route] [steering assist]
// These are repeatable input experiments. They measure sensitivity to a
// finite field of view, delayed decisions and errors in observed headings.
// A simulation cannot tell us what fraction of real players would finish.
import {LINES,center,width} from '../src/course.js'
import {Ride} from '../src/run.js'
import {DT,pilot,spawn,step} from '../src/physics.js'
import {clamp,random} from '../src/math.js'

const trials=Math.min(500,Math.max(1,Math.trunc(+process.argv[2])||10))
const assist=clamp(Number(process.argv[3]||.9))
const deg=180/Math.PI
const profiles={
  'late taps':{look:.54,threshold:3.6,period:.167,lag:.15,anticipate:0,yaw:.85,x:.21,target:99},
  'no brake':{look:.69,threshold:3.1,period:.143,lag:.119,anticipate:.106,yaw:.64,x:.14,target:99},
  'braking':{look:.76,threshold:2.75,period:.118,lag:.1,anticipate:.142,yaw:.45,x:.106,target:19.2},
  'gap boards':{look:.76,threshold:2.75,period:.118,lag:.1,anticipate:.142,yaw:.45,x:.106,target:19.2,boards:true}
}

function keyboard(line,p,seed){
  const rng=random(seed*9577+line*9127)
  const noise=sigma=>(rng()+rng()+rng()+rng()-2)*1.73205*sigma
  const ride=new Ride(line)
  const b=ride.b,queue=[]
  let next=0,presses=0,wide=0,old=0,steering=0
  let input={pedal:1,assist}
  for(let i=0;i<145/DT&&!b.crash&&!b.finished;i++){
    if(i>=next){
      const distance=clamp(b.speed*(p.look+noise(.06)),5,24)
      const x=center(b.line,b.s+distance)+noise(p.x)
      const f=ride.nextFeature
      const near=p.boards&&f?.span&&f.s-b.s<28
      const target=(near?(f.approach[0]+f.approach[1])/7.2:p.target)+noise(.3)
      const turn=Math.min(1.28,14/Math.max(1,b.speed))
      const error=Math.atan2(x-b.x,distance)-b.heading-b.steer*turn*p.anticipate+noise(p.yaw)/deg
      const lag=Math.max(2,Math.round((p.lag+noise(p.lag*.18))/DT))
      queue.push({time:i+lag,input:{
        steer:b.grounded&&Math.abs(error*deg)>p.threshold?Math.sign(error):0,
        pedal:Number(b.speed<target-.37),front:Number(b.speed>target+.41),assist,
        pump:near&&f.preload
      }})
      next=i+Math.max(6,Math.round((p.period+noise(p.period*.2))/DT))
    }
    while(queue.length&&queue[0].time<=i)input=queue.shift().input
    if(input.steer){
      if(input.steer!==old)presses++
      steering+=DT
    }
    old=input.steer
    if(b.grounded&&Math.abs(b.x-center(b.line,b.s))>width(b.line,b.s))wide+=DT
    ride.advance(input)
  }
  return {finished:b.finished,rerouted:b.line!==line,at:b.s,cause:b.crash||'timeout',
    presses,wide,steering,duration:b.time,feature:LINES[b.line].features.reduce((a,f)=>
      Math.abs(f.s-(b.contact?.s||b.s))<Math.abs(a.s-(b.contact?.s||b.s))?f:a).name}
}

console.log('Steering at the summit, time to 50% of full response and yaw after a 150 ms tap')
for(const speed of [6,12,18,24]){
  const b=spawn(0,1,speed)
  let half
  for(let i=0;i<48;i++){
    step(b,{steer:i<18?1:0,assist})
    if(!half&&b.steer>=.5*(1-.37*assist))half=b.time
  }
  console.log(speed+' m/s',Math.round(half*1000)+' ms',(b.heading*deg).toFixed(1)+'°')
}
for(const {id,name} of LINES){
  console.log('\n'+name+'  trials per profile '+trials+'  assist '+assist)
  for(const [key,p] of Object.entries(profiles)){
    const runs=Array.from({length:trials},(_,i)=>keyboard(id,p,i))
    const failures={}
    for(const r of runs)if(!r.finished){
      const label=r.feature+' / '+r.cause
      failures[label]=(failures[label]||0)+1
    }
    const average=field=>(runs.reduce((a,r)=>a+r[field],0)/trials).toFixed(1)
    console.log(key,'finished',runs.filter(r=>r.finished).length,'other fork',runs.filter(r=>r.rerouted).length,
      'mean presses',average('presses'),'off trail (s)',average('wide'),'failures',failures)
  }
  for(const mode of ['coast','hold','release']){
    const r=new Ride(id),b=r.b
    let air=0
    const marks=[]
    while(!b.finished&&!b.crash&&b.time<145){
      const u=pilot(b),f=r.nextFeature
      u.pump=mode!=='coast'&&!!f?.knots&&f.s-b.s<10&&f.s-b.s>(mode==='hold'?0:2)
      for(const e of r.advance(u)){
        if(e.type==='land'){
          air+=e.air
          marks.push([Math.round(b.launch),e.air.toFixed(2),e.grade].join('/'))
        }
      }
    }
    console.log(mode,b.crash||'finished',air.toFixed(2)+' s in air',marks.join(' '))
  }
}
