import {MOVES} from '../tricks.js'
import {clamp,mix} from '../math.js'

// A saved late grab still costs points at touchdown. Let the rider catch
// the bike as the shock compresses, using only the recorded impact pose.
export function landedGrab(b){
  const c=b.catchPose
  if(!c||b.trick)return null
  const {name,phase,time}=c
  const move=MOVES[name]
  // A barely started barspin or whip is arrested on the near side.
  const end=move.duration&&phase>.5?1:0
  const duration=clamp(Math.abs(end-phase)*(move.duration||move.back),.05,.19)
  const t=clamp((b.time-time)/duration)
  if(t>=1)return null
  // The steerer and swingarm already ease at either end. Grabs arrive
  // at their ordinary return speed and soften just before contact.
  return {name,phase:mix(phase,end,move.duration?t:t+t*t*(1-t))}
}
