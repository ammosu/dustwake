import {Ride,replayState} from './run.js'
import {clamp,mix,smooth} from './math.js'
import {FINISH} from './course.js'
import {pilot} from './physics.js'

// A time split is measured at equal stations, even on a bend or in
// flight. Interpolate the clock so the HUD doesn't tick at replay Hz.
export function clockAt(frames,s){
  let lo=0,hi=frames.length-1
  if(s<=frames[0].s)return frames[0].time
  if(s>=FINISH||s>=frames[hi].s)return frames[hi].time
  while(hi-lo>1){
    const i=(lo+hi)>>1
    if(frames[i].s<s)lo=i
    else hi=i
  }
  const a=frames[lo],b=frames[hi]
  return mix(a.time,b.time,clamp((s-a.s)/Math.max(.00001,b.s-a.s)))
}

function demonstration(line){
  // Stream the pilot a little ahead of the player's progress. Starting
  // at the summit only needs the deck and ridge, not a whole second run.
  const r=new Ride(line)
  return {line,frames:r.frames,get duration(){return r.b.finished?r.b.time:Infinity},
    prepare(s){
      while(r.b.s<s+32&&!r.b.crash&&!r.b.finished&&r.b.time<120)
        r.advance(pilot(r.b,{tricks:true}))
    }}
}

// A guide stays just far enough ahead to show the next turn. A personal
// ghost keeps its original clock. It can disappear behind the player.
// Neither path can be collided with, scored or recorded into a replay.
export function paceFrame(pace,b){
  if(!pace||b.crash||b.finished)return null
  const {track,offset,kind}=pace
  if(!track||track.line!==b.line)return null
  track.prepare?.(b.s)
  const {frames,duration}=track
  const at=clockAt(frames,b.s)
  const time=kind==='best'?b.time+offset:
    Math.max(at+.78,clockAt(frames,b.s+6))
  pace.delta=b.time+offset-at
  if(time>=duration)return null
  const pose=replayState(frames,time)
  const ahead=pose.s-b.s
  const opacity=smooth(2.6,5.5,ahead)*(1-smooth(50,84,ahead))*(1-smooth(FINISH-4,FINISH,pose.s))
  return opacity>.01?{pose,opacity}:null
}

export function createPacer({read,write}={}){
  const guides=[],bests=[]
  function best(m,line){
    const time=m.records[line].time
    if(!time)return null
    if(bests[line]?.duration!==time)bests[line]=read?.(line,time)??null
    return bests[line]
  }
  function attach(m){
    if(m.mode!=='practice'||m.playScreen==='tutorial'||m.drill||m.settings.ghost==='off')return null
    const {ride}=m,line=ride.line
    const kind=m.settings.ghost
    const track=kind==='guide'?(guides[line]??=demonstration(line)):best(m,line)
    if(!track)return null
    track.prepare?.(ride.b.s)
    const {time,s}=ride.restart
    // Synchronise both clocks at the most recent restart. Merely riding
    // past a checkpoint must never erase a lead or deficit.
    return {kind,track,offset:clockAt(track.frames,s)-time,delta:0}
  }
  return {
    attach,
    best,
    save(ride){
      if(!ride.b.finished||ride.retries||ride.card.start)return
      const {line}=ride
      // Retain a usable ghost this session even with storage disabled.
      bests[line]={line,duration:ride.b.time,frames:ride.frames.slice()}
      write?.(ride)
    }
  }
}

