// Compare whole-run scores and isolated trick timing through the normal inputs.
// node tools/routines.mjs [reaction time in milliseconds]
import {Ride} from '../src/run.js'
import {DT,pilot,step} from '../src/physics.js'
import {LINES} from '../src/course.js'

const reaction=Math.max(0,Number(process.argv[2]??120)/1000)
const grabs={J:'nohand',K:'onefoot',L:'barspin',U:'tailwhip',I:'extend'}
function tricks(keys,t,hold=.79){
  t-=reaction
  if(t<0)return {}
  const has=k=>keys.includes(k)
  const grab=Object.keys(grabs).find(has)
  return {grab:t<.39?grabs[grab]:'',
    shift:t<hold?Number(has('E'))-Number(has('Q')):0,
    steer:Number(t<hold&&has('D')),roll:Number(t<.37&&has('X'))}
}
const profiles={
  straight:[''],single:['J'],variety:['L','J','K','U','Q','I','D','X'],
  'two big combos':['QDXU','QDXU','','','','','',''],
  repeated:['QDJ'],mixed:['QDJ','EDL','QDI','EDK','QXU','EXL','DXJ']
}
function program(id,routine){
  const ride=new Ride(id),b=ride.b
  const lips=[]
  for(let i=0;i<125/DT&&!b.crash&&!b.finished;i++){
    const u=pilot(b)
    if(b.grounded){
      const f=ride.nextFeature
      // The two short tables need preload to fit a full revolution.
      if(f&&[337,749].includes(f.s)&&f.s-b.s<10)u.pump=true
    }else Object.assign(u,tricks(routine[ride.card.landings.length%routine.length],b.airTime))
    for(const e of ride.advance(u)){
      if(e.type==='jump')lips.push({...b,events:[],airTricks:[]})
    }
  }
  const r=ride.result()
  return {moves:r.moves,style:r.marks.style,total:r.finished?r.marks.total:b.crash||'timeout',lips}
}

function windows(lip,keys) {
  const result=[]
  let last=false
  for(let i=5;i<=70;i++){
    const hold=i/60
    const b={...lip,airTricks:[],events:[]}
    for(let j=0;j<4/DT&&!b.grounded;j++)step(b,tricks(keys,b.airTime,hold))
    const pass=b.landing==='clean'&&b.airTricks.length>0
    if(pass){
      const ms=Math.round(hold*1000)
      if(!last)result.push([ms,ms])
      else result.at(-1)[1]=ms
    }
    last=pass
  }
  return result.map(r=>r.join('–')).join(', ')||'none'
}
const seen=new Set()
for(const line of LINES){
  console.log(line.name+' · first input '+Math.round(reaction*1000)+' ms after takeoff')
  const totals={}
  let departures
  for(const [name,keys] of Object.entries(profiles)){
    const {moves,style,total,lips}=program(line.id,keys)
    totals[name]={moves,style,total}
    departures??=lips
  }
  console.table(totals)
  const times={}
  for(const b of departures){
    const f=line.features.find(f=>Math.abs(f.s-b.launch)<.5)
    if(!f||seen.has(f))continue
    seen.add(f)
    times[f.name]={preload:b.pop>.5,'backflip ms':windows(b,'Q'),'spin ms':windows(b,'D')}
  }
  console.table(times)
}
