// Full browser descent using only menu presses and keyboard events.
// Decisions use delayed, coarsely sampled observations of the trail ahead.
// node tools/keyboard.mjs 1 --dist    or    node tools/keyboard.mjs 0 --roll
import {LINES,center,width,FINISH} from '../src/course.js'
import {renderJob} from './host.mjs'

const args=process.argv.slice(2)
const line=+args[0]||0,dist=args.includes('--dist'),roll=args.includes('--roll')
const output='out/keyboard/'+line+(roll?'-roll':'')
const route=Array.from({length:FINISH+24},(_,s)=>[+center(line,s).toFixed(4),+width(line,s).toFixed(3)])

// This entire function runs inside the render host page.
function rider(path,roll){
  const held=new Set()
  const report={keyDowns:{},maxSpeed:0,wide:0,drift:0,decisions:0,landings:[],farthest:0}
  const codeFor={pedal:'KeyW',front:'KeyS',left:'KeyA',right:'KeyD',pump:'Space',grab:'KeyJ',spin:'KeyL'}
  function key(code,on){
    if(held.has(code)===on)return
    if(on){
      held.add(code)
      report.keyDowns[code]=(report.keyDowns[code]||0)+1
    }else held.delete(code)
    window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
  }
  let next=0,old=0,wasGrounded=true
  const pipeline=[]
  function frame(now){
    const b=game.debug.state()
    const m=game.debug.model()
    if(m.screen==='ride'&&!b.finished&&!b.crash){
      if(!b.grounded&&wasGrounded)report.takeoff=+(b.speed*3.6).toFixed(1)
      if(b.grounded&&!wasGrounded){
        report.landings.push([Math.round(b.launch),report.takeoff,b.landing])
      }
      wasGrounded=b.grounded
      const v=b.speed
      const [x,half]=path[Math.round(b.s)]||[0,3]
      const drift=Math.abs(b.x-x)/half
      report.maxSpeed=Math.max(report.maxSpeed,Math.round(v*3.6))
      report.drift=Math.max(report.drift,+drift.toFixed(2))
      if(drift>1)report.wide+=b.time-old
      old=b.time
      report.farthest=Math.round(b.s)
      if(now>=next){
        const ds=Math.round(Math.max(v*.74,5))
        const at=path[Math.round(b.s)+ds]||[0]
        const turn=Math.min(1.28,14/Math.max(v,1))
        const angle=Math.atan2(at[0]-b.x,ds)-b.heading-b.steer*turn*.132
        const f=m.ride.nextFeature
        const distance=f?f.s-b.s:Infinity
        const target=f?.span&&distance<30?(f.approach[0]+f.approach[1])/7.2:19.45
        const boost=f?.preload&&distance<24
        const edge=f?.knots&&distance<1.5
        pipeline.push({time:now+96,left:angle<-.052&&!edge,right:angle>.052&&!edge,
          pedal:v<target-.17,front:v>target+.35,pump:boost})
        next=now+119
        report.decisions++
      }
      while(pipeline.length&&pipeline[0].time<=now){
        const intent=pipeline.shift()
        for(const field of ['left','right','pedal','front','pump'])
          key(codeFor[field],intent[field]&&(b.grounded||field==='pedal'))
      }
      if(!roll){
        const grab=Math.round(b.launch)%2===0
        key(codeFor.grab,!b.grounded&&grab&&b.airTime>.085&&b.airTime<.44)
        key(codeFor.spin,!b.grounded&&!grab&&b.airTime>.077&&b.airTime<.22)
      }
      requestAnimationFrame(frame)
    }else{
      for(const code of held)key(code,false)
      report.crash=b.crash
      report.passed=b.finished
      report.wide=+report.wide.toFixed(2)
      report.time=+b.time.toFixed(2)
      report.points=m.ride.result().marks.total
      report.done=true
    }
  }
  window.rideReport=report
  requestAnimationFrame(frame)
}

const steps=[{waitFor:'window.game && game.ready'},{press:'Enter'},{wait:130}]
for(let i=0;i<line;i++)steps.push({press:'ArrowDown'},{wait:80})
steps.push({press:'Enter'},{wait:130},{press:'Enter'},
  {eval:'('+rider.toString()+')('+JSON.stringify(route)+','+roll+')'})
for(const [i,t] of [4300,10500,14300,15200,14600,13100,9000].entries()){
  steps.push({wait:t},{shot:output+'/key'+i+'.png'})
}
steps.push({waitFor:'window.rideReport?.done'},{eval:'({...rideReport,screen:game.debug.model().screen})'})
const result=await renderJob({size:[1440,810],url:(dist?'/dist':'')+'/index.html?view=title',steps,timeoutMs:136000})
console.log(JSON.stringify(result,null,1))
if(!result.ok||!result.steps?.at(-1)?.result?.passed||result.errors?.length)process.exitCode=1
