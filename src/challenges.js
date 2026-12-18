import {LINES} from './course.js'
import {Ride} from './run.js'
import {DT,pilot} from './physics.js'
import {AIR_DEAD_ZONE} from './tricks.js'

// Shared takeoffs have one target each. Store wins by permanent lip station
// so reordering a series will never move a player's stars to another jump.
const targets=[
  [[48,'nohand'],[186,'onefoot'],[337,'barspin'],[422,'table'],
   [591,'backflip'],[749,'tailwhip'],[936,'spin'],[1126,'extend']],
  [[222,'frontflip'],[410,'onefoot','spin'],[560,'nohand','backflip'],
   [737,'extend','table'],[891,'tailwhip','spin']],
  [[194,'nohand','frontflip'],[310,'barspin','spin'],[471,'tailwhip','backflip'],
   [585,'backflip','backflip'],[728,'spin','spin'],[886,'barspin','backflip','spin']]
]
export const challenges=targets.flatMap((list,line)=>list.map(([s,...moves])=>{
  const gate=LINES[line].features.findIndex(f=>f.s===s)
  return {line,gate,feature:LINES[line].features[gate],moves}
}))
export const completed=(records,c)=>!!records[c.line].stars?.includes(c.feature.s)
export const totalStars=records=>challenges.filter(c=>completed(records,c)).length

export function passed(c,hit){
  if(hit?.grade!=='clean'||Math.abs(hit.lip-c.feature.s)>1.25)return false
  const moves=hit.moves.map(t=>t.name)
  for(const name of c.moves){
    const at=moves.indexOf(name)
    if(at<0)return false
    moves.splice(at,1)
  }
  return true
}

export function earnStar(records,c,hit){
  if(completed(records,c)||!passed(c,hit))return false
  const stars=records[c.line].stars
  stars.push(c.feature.s)
  stars.sort((a,b)=>a-b)
  return true
}

// Only the roll-in and ride-away are assisted. The airborne rider uses
// exactly the same controls, timing and landing rules as a scored run.
export function activeMove(input,name){
  if(name==='spin')return Math.abs(input.steer)>=AIR_DEAD_ZONE
  if(name==='backflip')return input.shift<=-AIR_DEAD_ZONE
  if(name==='frontflip')return input.shift>=AIR_DEAD_ZONE
  if(name==='table')return Math.abs(input.roll)>=AIR_DEAD_ZONE
  return input.grab===name
}

// Paired strips on the report compare the exact time held in flight.
// A release followed by a second press must leave a gap in the chart.
function trace(c,input,t,time){
  for(const name of new Set(c.moves)){
    if(!activeMove(input,name))continue
    const rows=time[name]??=[]
    const previous=rows.at(-1)
    if(previous&&t-previous.end<DT/2)previous.end=t+DT
    else rows.push({start:t,end:t+DT})
  }
}
export function challengeInput(c,b,input,time){
  if(!b.grounded){
    if(time&&!b.crash)trace(c,input,b.airTime,time)
    return input
  }
  const u=pilot(b)
  const distance=c.feature.s-b.s
  if(distance>0&&distance<1.35)u.steer=0
  if(distance>0&&distance<12)u.pump=!c.feature.span||c.feature.preload
  return u
}

// Demonstrate a clean solution using normal buttons and stick travel.
// An example is a short recorded ride that can loop in slow motion.
export function exampleInput(c,b){
  const t=b.airTime,u={}
  if(t<=.095||b.grounded)return u
  const count=name=>c.moves.filter(move=>move===name).length
  if(count('spin')&&t<.095+.75*count('spin'))u.steer=1
  const turns=count('backflip')-count('frontflip')
  if(turns&&t<.095+.83*Math.abs(turns))u.shift=-Math.sign(turns)
  if(count('table')&&t<.74)u.roll=-1
  const tap=c.moves.find(move=>move==='tailwhip'||move==='barspin')
  if(tap&&t<.21)u.grab=tap
  else if(!tap&&t<.65)u.grab=c.moves.find(move=>['onefoot','nohand','extend'].includes(move))
  return u
}
export function example(c){
  const ride=new Ride(c.line,c.gate)
  const b=ride.b,timing={}
  for(let i=0;i<9/DT&&!ride.practiceDone(c.feature);i++){
    ride.advance(challengeInput(c,b,exampleInput(c,b),timing))
  }
  const hit=ride.card.landings[0]
  const launch=(hit?.time??b.time)-(hit?.air??0)
  return {frames:ride.frames,hit,launch,stop:b.time,feature:c.feature,timing}
}
