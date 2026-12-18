import {clamp,damp,wrap,smooth} from './math.js'

export const TURN=2*Math.PI
export const AIR_DEAD_ZONE=.065
export const MOVES={
  nohand:{name:'No-hander',out:.145,back:.16,points:1.2},
  onefoot:{name:'One-footer',out:.15,back:.14,points:1},
  barspin:{name:'Barspin',duration:.53,points:1.65},
  tailwhip:{name:'Tailwhip',duration:.74,points:2.15},
  extend:{name:'Full extension',out:.22,back:.21,points:1.9},
  backflip:{name:'Backflip',points:2.45},
  frontflip:{name:'Frontflip',points:2.7},
  spin:{name:'360',points:2.15},
  table:{name:'Tabletop',points:1.1}
}

export function clearMoves(b) {
  b.trick=''
  b.trickPhase=0
  b.hold=0
  b.flip=0
  b.spin=0
  b.flipRate=0
  b.spinRate=0
  b.tilt=0
  b.airTricks=[]
  b.peakAir=0
  b.takeoffY=b.y
  b.bodyPitch=b.pitch
  b.flips=0
  b.spins=0
  b.flipIndex=0
  b.spinIndex=0
  b.tableTime=0
}

function bank(b,name,hold=0) {
  const entry={name,hold}
  b.airTricks.push(entry)
  b.events.push({type:'trick',...entry})
}

// A barspin or tailwhip commits to a full movement. Other poses have a
// distinct extension, sustained hold, and recovery onto the grips or pedals.
function grab(b,button,dt) {
  if(!b.trick&&button&&button!==b.lockedGrab&&MOVES[button]){
    b.trick=button
    b.trickPhase=b.hold=0
  }
  const def=MOVES[b.trick]
  if(!def)return
  if(def.duration){
    b.trickPhase+=dt/def.duration
    if(b.trickPhase>=1){
      if(button===b.trick)b.lockedGrab=b.trick
      bank(b,b.trick)
      b.trick=''
      b.trickPhase=0
    }
  }else if(b.trick===button){
    b.trickPhase=Math.min(1,b.trickPhase+dt/def.out)
    if(b.trickPhase>=.98)b.hold+=dt
  }else{
    b.trickPhase=Math.max(0,b.trickPhase-dt/def.back)
    if(b.trickPhase===0){
      if(b.hold>.05)bank(b,b.trick,b.hold)
      b.trick=''
    }
  }
}

// A short input adjusts the wheel angle. Holding adds angular momentum.
// Letting go near a complete revolution actively pulls the bike into line.
function rotate(b,axis,control,rate,dt,assist=0) {
  const velocity=axis+'Rate'
  const drive=clamp(control,-1,1)
  // At partial stick travel the rider can trim the attitude without
  // inadvertently starting a flip while steering diagonally. Full stick
  // and deliberate keyboard holds have the same rotation speed.
  const trim=Math.abs(drive)<.5*assist&&Math.abs(drive)>=AIR_DEAD_ZONE
  const free=trim||Math.abs(drive)<AIR_DEAD_ZONE
  b[velocity]=damp(b[velocity],free?0:drive*rate,free?14:11,dt)
  b[axis]+=b[velocity]*dt
  if(free){
    const error=wrap(b[axis])
    const correction=1-smooth(1.06,2.18,Math.abs(error))
    b[axis]-=(error-(trim?drive*.4:0))*correction*(1-Math.exp(-12*dt))
  }
}
export function airControls(b,input,dt){
  grab(b,input.grab||'',dt)
  rotate(b,'flip',-(input.shift||0),7.55,dt,input.assist)
  if(Math.abs(input.steer||0)<AIR_DEAD_ZONE)b.airLock=false
  rotate(b,'spin',input.spin??(b.airLock?0:input.steer||0),8.3,dt,input.assist)
  b.tilt=damp(b.tilt,(input.roll||0)*1.12,10,dt)
  if(Math.abs(b.tilt)>.74)b.tableTime+=dt
  if(b.tableTime>.18&&Math.abs(b.tilt)<.31){
    b.tableTime=0
    bank(b,'table')
  }
  const natural=.74*Math.atan2(b.vy,b.flightSpeed)
  b.bodyPitch=damp(b.bodyPitch,natural,7.5,dt)
  b.pitch=b.bodyPitch+b.flip
  b.yaw=b.heading+b.spin
  b.lean=damp(b.lean,b.tilt+b.steer*.31,10,dt)
  // Count from the last completed turn. A reversal can make a second
  // revolution even though the final orientation is the original one.
  const flip=b.flip-b.flipIndex*TURN,spin=b.spin-b.spinIndex*TURN
  if(Math.abs(flip)>=TURN-.28){
    bank(b,flip>0?'backflip':'frontflip')
    b.flipIndex+=Math.sign(flip)
    b.flips++
  }
  if(Math.abs(spin)>=TURN-.28){
    bank(b,'spin')
    b.spinIndex+=Math.sign(spin)
    b.spins++
  }
}
export function unfinished(b) {
  if(!b.trick)return 0
  if(MOVES[b.trick].duration)return clamp(Math.sin(Math.PI*b.trickPhase)*1.5)
  return b.trickPhase
}
export function movesInFlight(b){
  const tags=b.airTricks.map(t=>t.name)
  const flip=b.flip-b.flipIndex*TURN,spin=b.spin-b.spinIndex*TURN
  if(b.trick)tags.push(b.trick)
  if(b.tableTime>.18)tags.push('table')
  if(Math.abs(flip)>.85)tags.push(flip>0?'backflip':'frontflip')
  if(Math.abs(spin)>.85)tags.push('spin')
  return tags
}
export function moveLabel(b) {
  return movesInFlight(b).map(key=>MOVES[key].name).join(' + ')
}

// The exhibition pilot uses the same sticks and buttons as the rider.
// Routines are chosen per takeoff because the usable air time is different.
const routines={
  48:['nohand'],186:['barspin'],337:['onefoot'],422:['extend','spin'],
  591:['tailwhip','table'],749:['nohand'],936:['onefoot','backflip'],
  222:['barspin','spin'],410:['tailwhip'],560:['extend','backflip'],
  737:['barspin','frontflip','spin'],891:['onefoot','spin'],
  194:['nohand','backflip'],310:['onefoot','spin'],471:['tailwhip','backflip','spin'],
  585:['barspin','double'],728:['extend','backflip'],886:['nohand','frontflip'],1126:['barspin','table']
}
export function stuntPilot(b) {
  const [move,flip,spin]=routines[Math.round(b.launch)]||[]
  const t=b.airTime
  const input={}
  if(move&&t>.065&&t<(move==='extend'?.69:.52))input.grab=move
  if(flip==='spin'||spin==='spin')input.spin=t<.74?1:0
  if(flip==='backflip'||flip==='frontflip')input.shift=t<.82?(flip==='backflip'?-1:1):0
  if(flip==='double')input.shift=t<1.64?-1:0
  if(flip==='table')input.roll=t>.4&&t<1.28?-1:0
  return input
}
