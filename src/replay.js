import {replayState} from './run.js'
import {clamp,smooth,wrap} from './math.js'
import {G} from './physics.js'
import {height,grade,LINES} from './course.js'
import {clearance,tripod,dronePath,flight} from './filming.js'

const middle=hit=>hit.time-hit.air*.48
function edit(ride,highlight,end){
  const {frames,card}=ride
  const candidates=card.landings.filter(e=>e.air>.69&&e.time>8&&e.time<end-1)
    .sort((a,b)=>b.style+b.amplitude-a.style-a.amplitude)
  const shots=highlight==null?[]:[card.bestMoment]
  for(const jump of candidates){
    if(shots.every(other=>Math.abs(middle(other)-middle(jump))>14))shots.push(jump)
    if(shots.length>=4)break
  }
  const cuts=[]
  let last=0,index=0
  const views=['pole','helmet','drone','pole','helmet','drone','helmet']
  function connect(until){
    const duration=until-last
    if(duration<.001)return
    const n=Math.max(1,Math.round(duration/5.6))
    for(let i=0;i<n;i++){
      const remaining=n-i
      let next=last+(until-last)/remaining
      if(remaining!==1){
        const hit=card.landings.find(e=>next>=e.time-e.air-.33&&next<e.time+.2)
        if(hit)next=Math.min(until-.8,hit.time+.65)
      }
      const normal=views[index++%views.length]
      // A helmet can show little but sky during a second revolution.
      // Follow these moves side-on, with the summit still in the shot.
      const close=normal==='helmet'&&card.landings.find(e=>middle(e)>last&&middle(e)<next&&
        e.lip>141&&e.lip<1060&&(e.moves.some(t=>t.name==='tailwhip')||
        e.moves.filter(t=>['spin','backflip','frontflip'].includes(t.name)).length>1))
      cuts.push({time:last,end:next,pivot:close?middle(close):(last+next)*.5,
        view:close?'drone':normal,close:!!close})
      last=next
    }
  }
  for(const shot of shots.sort((a,b)=>a.time-b.time)){
    const hero=shot===card.bestMoment
    const start=Math.max(0,shot.time-shot.air-(hero?1.23:.89))
    connect(start)
    const stop=Math.min(end,shot.time+(hero?1.18:.98))
    cuts.push({time:last,end:stop,pivot:middle(shot),view:'track',hero})
    last=stop
  }
  connect(end)
  for(const cut of cuts){
    if(cut.view==='track')cut.mount=tripod(frames,cut)
    if(cut.view==='drone')cut.path=dronePath(frames,cut)
  }
  return cuts
}

// Compare speed at the physical board, before the bike climbs the ramp.
// Look back through the latest approach in case a checkpoint was retried.
export function atSign(ride){
  const gap=ride.b.contact
  if(!gap?.signLead)return
  const s=gap.s-gap.signLead
  const i=ride.frames.findLastIndex(f=>f.s<=s)
  if(i<0||i+1>=ride.frames.length)return
  const a=ride.frames[i],b=ride.frames[i+1]
  const u=clamp((s-a.s)/Math.max(.001,b.s-a.s))
  return {speed:3.6*(a.speed+u*(b.speed-a.speed)),time:a.time+u*(b.time-a.time)}
}
export function createReplay(ride) {
  const {frames,card}=ride
  const moment=card.bestMoment
  const stop=frames.at(-1).time
  const duration=stop+(card.crashed?1.5:card.finished?1.7:0)
  const highlight=moment?middle(moment):null
  const cuts=edit(ride,highlight,stop)
  if(stop<duration)cuts.push({time:stop,end:duration,pivot:stop,view:'pole'})
  const cues=[],jumps=[]
  for(const e of card.landings){
    cues.push({time:e.time-e.air,type:'jump'},e)
    const feature=LINES[card.route].features.find(f=>f.knots&&Math.abs(f.s-e.lip)<1.25)
    const hero=e===moment
    if(feature||hero)jumps.push({feature,hit:e,hero,pivot:middle(e),start:Math.max(0,e.time-e.air-.87)})
  }
  if(card.crashed)jumps.push({feature:ride.b.contact,reason:ride.b.crash,miss:ride.b.crashHit,pivot:stop,
    takeoffSpeed:ride.b.takeoffSpeed,start:Math.max(0,stop-1.28)})
  if(card.crashed||card.finished)cues.push({time:stop,type:card.crashed?'crash':'finish'})
  return {kit:ride.kit,frames,cuts,cues,jumps,stop,duration,highlight,time:0,paused:false,override:'',speed:1,rate:0}
}

export function currentJump(film){
  return film.jumps.findLast(j=>j.start<=film.time&&(!j.hit||film.time<j.hit.time+1.6))
}
export function practiceTarget(film){
  const active=currentJump(film)
  if(active?.feature)return active
  if(!film.paused)return null
  const distance=j=>Math.abs(film.time-j.pivot)
  return film.jumps.reduce((best,j)=>j.feature&&(!best||distance(j)<distance(best))?j:best,null)
}

// At rest, compare freeze frames. While playing, include the approach.
export function jumpTo(film,command,index){
  const {jumps,time}=film
  if(!jumps.length)return
  const active=jumps.findLastIndex(j=>j.start<=time)
  const dir=command==='next'?1:command==='previous'?-1:0
  const i=dir?(Math.max(active,dir>0?-1:0)+dir+jumps.length)%jumps.length:index
  const jump=jumps[i]
  if(jump)film.time=film.paused?jump.pivot:jump.start
}

// Bring the bike to rest beyond the tape. The recorded race clock ends
// on the line. This unscored time is only used for presentation.
export function rollOut(b,t){
  const duration=1.8
  const dt=clamp(t,0,duration)
  const distance=b.speed*dt*(1-.5*dt/duration)
  // Unwind the last turn over the first few metres. This exponential
  // bounds lateral drift without jumping sideways at the tape.
  const ease=Math.exp(-distance/3.25)
  const x=clamp(b.x+3.25*(1-ease)*Math.sin(b.heading),-4.5,4.5)
  const s=b.s+distance-3.25*(1-ease)*(1-Math.cos(b.heading))
  const settle=1-smooth(0,.45,dt)
  const ground=height(x,s)
  const y=b.grounded?ground:Math.max(ground,b.y+b.vy*dt-.5*G*dt*dt)
  const yaw=b.heading*ease+wrap(b.yaw-b.heading)*settle
  const slope=Math.atan(grade(x,s,yaw))
  const pitch=slope+wrap(b.pitch-slope)*settle
  return {...b,x,s,y,yaw,finishTime:dt,heading:b.heading*ease,time:b.time+dt,pitch,bodyPitch:pitch,speed:b.speed*(1-dt/duration),
    grounded:y<=ground,airHeight:y-ground,trickPhase:b.trickPhase*settle,trick:settle?b.trick:'',
    steer:b.steer*settle,skid:b.skid*settle,preload:b.preload*settle,
    shift:b.shift*settle,gaze:b.gaze*settle,wobble:b.wobble*settle,rear:b.rear*settle,
    compression:b.compression*settle,crouch:b.crouch*settle,frontSlide:b.frontSlide*settle,
    pedal:0,front:smooth(0,.3,dt),wheel:b.wheel+distance/.36,lean:b.lean*(1-smooth(0,.46,dt)),
    frontWheel:b.frontWheel+distance/.36,rearWheel:b.rearWheel+distance/.36}
}
export function replayView(film,delta=0,sound){
  const near=film.highlight==null?Infinity:film.time-film.highlight
  film.speed=film.rate||(near>-.65&&near<.84?.33:1)
  const before=film.time
  if(!film.paused&&!film.seeking)film.time=clamp(film.time+delta*film.speed,0,film.duration)
  if(sound&&film.time>before){
    for(const e of film.cues)if(e.time>before&&e.time<=film.time)sound.play(e)
  }
  const t=film.time
  let b=replayState(film.frames,t)
  if(t>=film.stop){
    if(b.crash)b.crashTime=t-film.stop
    else if(b.finished)b=rollOut(b,t-film.stop)
  }
  const cut=film.cuts.findLast(c=>c.time<=t)||{view:'pole',time:0,end:film.duration,pivot:0}
  const view=film.override||cut.view
  if(view==='track'){
    cut.mount??=tripod(film.frames,cut)
    b.director=cut.mount
    b.hero=cut.hero
  }
  if(view==='drone'){
    cut.path??=dronePath(film.frames,cut)
    b.close=cut.close
    b.director=flight(cut.path,(t-cut.time)/Math.max(.001,cut.end-cut.time))
    b.director.y=Math.max(b.director.y,clearance(b,b.director.x,b.director.s))
  }
  return {b,view}
}
