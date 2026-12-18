import {clamp} from './math.js'
import {FINISH,FORK,LINES,center,width,closest} from './course.js'
import {MOVES} from './tricks.js'

export const PANEL=[
  {name:'Rae Kest',key:'line',max:20},
  {name:'Tavi Myles',key:'amplitude',max:18},
  {name:'Sol Vernon',key:'style',max:32},
  {name:'Ivo Naal',key:'control',max:18},
  {name:'Lena Voss',key:'flow',max:12}
]
export const MEDALS=[54,70,84,93]
export const medalFor=score=>MEDALS.filter(n=>score>=n).length
const round=n=>Math.round(n*10)/10
const scoreCap=[15.5,18.5,20]

export function scoreCard(line,start=0) {
  return {route:line,start,station:start,elapsed:0,velocity:0,distance:0,
    off:0,slow:0,braking:0,style:0,amplitude:0,cleared:0,penalty:0,
    air:0,clean:0,heavy:0,sketchy:0,landings:[],used:{},combos:0,banked:0,hopStyle:0,hopAir:0,bestMoment:null,
    crashed:false,finished:false}
}

export function judgeJump(card,e){
  if(e.grade==='crash'||e.air<.2)return {amplitude:0,style:0}
  const quality={clean:1,heavy:.76,sketchy:.44}[e.grade]
  const jump=LINES[card.route].features.find(f=>f.knots&&Math.abs(f.s-e.lip)<1.25)
  let value=0
  const seen=new Set()
  for(const {name,hold} of e.moves){
    const rotate=name==='spin'||name==='backflip'||name==='frontflip'
    const repeat=seen.has(name)?(rotate?.86:.36):1
    seen.add(name)
    const difficulty=MOVES[name]?.points||0
    const points=(difficulty+.45*clamp((hold||0)-.15))*repeat
    value+=points
    if(jump)card.used[name]=(card.used[name]||0)+points*quality
  }
  const multiplier=1+.22*(seen.size-1)
  // Preserve the full value of a single move. Complex combinations are
  // worth progressively less on the same jump so the whole run matters.
  const raw=value*multiplier*1.33
  const extra=Math.max(0,raw-2.7)
  const style=quality*(Math.min(2.7,raw)+2.45*(1-Math.exp(-extra/2.45)))
  const amplitude=.82*(.98*e.air+.022*e.length+.048*Math.max(e.drop,0)+.067*Math.min(12,e.rise))
  if(!jump)return {
    style:Math.min(style*.25,Math.max(0,1.5-card.hopStyle)),
    amplitude:Math.min(amplitude*.12,Math.max(0,1-card.hopAir)),hop:true
  }
  // Judge variety across the entire scorecard. A single family of tricks
  // has a limited value, proportional to difficulty. The smooth minimum
  // of combo quality and variety rises with either. Adding a rotation to
  // a high-value combo cannot devalue the same trick on a later jump.
  let variety=0
  for(const [name,credit] of Object.entries(card.used)){
    variety+=Math.min(1.5+2.4*MOVES[name].points,2.3*credit)
  }
  card.combos+=style
  const previous=card.banked
  card.banked=variety?card.combos/(1+(card.combos/variety)**4)**.25:0
  return {style:card.banked-previous,amplitude}
}

export function scoreStep(card,b,dt) {
  if(card.finished||card.crashed)return
  const s=Math.min(b.s,FINISH)
  const travel=Math.max(0,s-card.station)
  const route=s>FORK&&s<FORK+26?closest(b.x,s):b.line
  const onTrail=Math.abs(b.x-center(route,s))<=width(route,s)*1.2
  card.velocity=b.speed
  card.elapsed=b.time
  card.distance+=travel
  if(!onTrail&&b.grounded)card.off+=travel
  if(b.s>16&&b.speed<7)card.slow+=dt*(7-b.speed)/7
  if(b.grounded)card.braking+=dt*Math.max(b.skid,b.frontSlide||0)
  for(const f of LINES[b.line].features){
    if(card.station<f.s&&s>=f.s&&onTrail)card.cleared++
  }
  for(const e of b.events){
    if(e.type!=='land'||e.grade==='crash'||e.air<.2)continue
    const hit={...e,lip:b.launch,time:b.time}
    const before=marks(card).total
    const {amplitude,style,hop}=judgeJump(card,hit)
    if(hop){card.hopAir+=amplitude;card.hopStyle+=style}
    hit.amplitude=amplitude
    hit.style=style
    card.style+=style
    card.amplitude+=amplitude
    card.air+=e.air
    card[e.grade]++
    card.penalty+=({clean:0,heavy:.9,sketchy:2.75})[e.grade]
    hit.gain=round(marks(card).total-before)
    card.landings.push(hit)
    if(!card.bestMoment||amplitude+style*.55>card.bestMoment.amplitude+card.bestMoment.style*.55)
      card.bestMoment=hit
  }
  card.station=s
  card.finished=b.finished
  card.crashed=!!b.crash
}

export function marks(c) {
  const progress=clamp(c.distance/FINISH)
  const features=LINES[c.route].features.length
  const line=scoreCap[c.route]*(.48*progress+.52*c.cleared/features)
  const amplitude=Math.min(18,c.amplitude)
  const style=Math.min(32,c.style)
  const control=Math.max(0,18*progress-c.penalty-.113*c.off)
  const flow=Math.max(0,12*progress-.75*c.slow-.36*c.braking-.28*Math.max(0,c.elapsed-85*progress-2))
  const result={line:round(line),amplitude:round(amplitude),style:round(style),control:round(control),flow:round(flow)}
  result.total=round(PANEL.reduce((sum,j)=>sum+result[j.key],0))
  result.medal=c.finished?medalFor(result.total):0
  return result
}

export const rivals=[
  ['Alli Silt',82.6,86.1],['Dax Norr',76.2,81.4],['Rina Clay',79.4,null],
  ['Zian Reef',null,74.2],['Miro Feng',69.4,72.3],['Yuri Quill',64.6,68.8],
  ['Bo Keel',60.8,64.2],['Elli Wick',null,56.9],['Teo Rain',48.2,45.1]
]

export function standings(runs) {
  const field=rivals.map(([name,a,b])=>({name,runs:runs.length<2?[a]:[a,b]}))
  field.push({name:'',player:true,runs:runs.map(r=>r.crashed?null:r.marks.total)})
  for(const entry of field)entry.best=Math.max(-1,...entry.runs.map(s=>s??-1))
  return field.sort((a,b)=>b.best-a.best||Number(!!b.player)-Number(!!a.player))
}


// Rank the current total against this round of the field. Keep a
// finished first attempt in play throughout run two, including a DNF.
export function liveField(runs,attempt){
  const board=standings([...runs.slice(0,attempt-1),{crashed:true}])
  const first=board.find(row=>row.player).best
  const field=board.filter(row=>!row.player&&row.best>=0)
  const leader=board[0]
  return {leader,first,place(total){
    const score=Math.max(first,total)
    const i=field.findLastIndex(rival=>rival.best>score)
    return {rank:i+2,next:field[i]?.best}
  }}
}

// Pick an actual, repeatable jump. A named feature can be isolated from
// the replay, while a small hop in between features cannot.
export function reviewPick(card){
  const route=LINES[card.route]
  const landed=[]
  for(const hit of card.landings){
    const feature=route.features.find(f=>f.knots&&Math.abs(f.s-hit.lip)<1.25)
    if(feature)landed.push({feature,hit})
  }
  if(!landed.length||card.crashed)return null
  const choose=rate=>landed.reduce((a,b)=>rate(a.hit)>=rate(b.hit)?a:b)
  const save=choose(e=>({clean:0,heavy:1,sketchy:2}[e.grade])*20+e.impact)
  const pick=(key,name,jump)=>({...jump,key,judge:PANEL.find(p=>p.key===name).name})
  if(save.hit.grade!=='clean'){
    const e=save.hit
    if(Math.abs(e.yawError)>.38)return pick('spin','control',save)
    if(Math.abs(e.pitchError)>.37)return pick('pitch','control',save)
    return pick(e.grade,'control',save)
  }
  const open=choose(e=>e.air-.58*e.moves.length)
  if(!open.hit.moves.length&&open.hit.air>.82)return pick('hands','style',open)
  const long=choose(e=>e.air)
  if(!card.used.backflip&&!card.used.frontflip&&long.hit.air>1.38)return pick('flip','style',long)
  if(!card.used.spin&&long.hit.air>1.35)return pick('turn','style',long)
  if(open.hit.moves.length===1&&open.hit.air>1.34)return pick('combine','style',open)
  const high=choose(e=>e.style+e.amplitude)
  return pick('best','amplitude',high)
}
