import {FORK} from './course.js'
import {meetsGround} from './physics.js'
import {TURN,MOVES} from './tricks.js'

// Board speeds are for the approach. The last few metres of uphill
// ramp trade speed for height. Chasing a number there is too late.
const approach=[63,70]
export function advice(b,f){
  if(!b.grounded||b.crash)return null
  if(b.s>=FORK-16&&b.s<FORK+18)return {action:'fork'}
  if(b.s>=FORK+18&&b.s<FORK+44)return {action:'route'}
  if(!f||f.s-b.s>52||!(f.knots||f.kind==='berm'||f.kind==='chute'))return null
  const range=f.approach||approach
  const speed=Math.round(b.speed*3.6)
  const late=f.s-b.s<(f.fall||f.kind==='berm'?6:14)
  if(!late&&speed>range[1])return {action:'brake',range}
  if(f.span){
    if(!late&&speed<range[0])return {action:'pedal',range}
    return {action:'gap',range}
  }
  return null
}

// Leave time for a human response, then for angular momentum to decay.
// A second turn is still a choice. Nothing here changes the inputs.
function nearingTurn(angle,rate){
  if(Math.abs(rate)<3)return false
  const phase=(angle*Math.sign(rate)%TURN+TURN)%TURN
  return phase>=TURN-Math.abs(rate)*.325
}
export function releaseCue(b,moves){
  if(b.grounded||b.crash)return ''
  const moreThanOne=moves?.length>1&&moves[0]===moves[1]
  // Crediting a turn allows a few degrees of tolerance. Wait for the
  // actual wrap before asking the rider to stop a double rotation.
  if(nearingTurn(b.flip,b.flipRate)&&(!moreThanOne||Math.abs(b.flip)>=TURN))return 'flip'
  if(nearingTurn(b.spin,b.spinRate)&&(!moreThanOne||Math.abs(b.spin)>=TURN))return 'spin'
  const back=MOVES[b.trick]?.back
  if(back&&b.trickPhase>.98&&meetsGround(b,.34+back))return 'grab'
  if(b.tableTime>.18&&Math.abs(b.tilt)>.8&&meetsGround(b,.55))return 'roll'
  return ''
}
