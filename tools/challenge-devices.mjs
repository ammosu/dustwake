// Simulated two-thumb challenges. Input travels through the actual reader.
// Uses a circular stick gate, timed button releases and captured pointers.
// Run with node tools/challenge-devices.mjs. No browser or assets needed.
import assert from 'node:assert/strict'
import {createInput} from '../src/input.js'
import {DEFAULT_MAP} from '../src/bindings.js'
import {challenges,challengeInput,passed} from '../src/challenges.js'
import {Ride} from '../src/run.js'
import {DT} from '../src/physics.js'
import {clamp} from '../src/math.js'

const noop=()=>{}
function reader(){
  const listeners=new Map()
  const pad={index:0,buttons:Array(16).fill(0),axes:[0,0,0,0]}
  const doc={body:{},addEventListener:(name,fn)=>listeners.set(name,fn)}
  const host={document:doc,addEventListener:noop,navigator:{getGamepads:()=>[pad]},performance:{now:()=>0}}
  const input=createInput({host,action:noop})
  const active=new Set()
  function finger(id,name,down,width,x){
    const was=active.has(id)
    if(!was&&!down)return
    const target={dataset:{hold:name},classList:{add:noop,remove:noop},style:{setProperty:noop,removeProperty:noop},
      closest(){return this},getBoundingClientRect(){return {left:0,width}}}
    const event=!down?'pointerup':was?'pointermove':'pointerdown'
    listeners.get(event)({pointerId:id,pointerType:'touch',target,clientX:x,clientY:0,preventDefault:noop})
    if(down)active.add(id)
    else active.delete(id)
  }
  return {input,pad,finger}
}

function attempt(c,{touch=false,invert=false,hz=60,width=42,lag=.17,throwTime=.08}={}){
  const {input,pad,finger}=reader()
  const settings={assist:.9,invert}
  const ride=new Ride(c.line,c.gate)
  const b=ride.b
  const count=move=>c.moves.filter(name=>name===move).length
  const spin=count('spin')
  const flip=count('backflip')-count('frontflip')
  const grab=c.moves.find(name=>Object.hasOwn(DEFAULT_MAP.pad,name))
  const pull=(flip>0)!==invert
  function sample(t){
    const pressed=until=>t>=0&&t<until
    if(touch){
      if(grab)finger(1,grab,pressed(.55),width,0)
      if(flip){
        // Keep one thumb on the flip and slide for a simultaneous spin.
        const drag=spin?width*.86*clamp((t-.05)/.13):0
        finger(2,pull?'backflip':'frontflip',pressed(.83*Math.abs(flip)),width,drag)
      }else if(spin){
        const zone=width*4.3
        finger(2,'steer',pressed(.75*spin),zone,.95*zone)
      }else if(count('table'))finger(2,'rollLeft',pressed(.64),width,0)
    }else{
      if(grab)pad.buttons[DEFAULT_MAP.pad[grab]]=Number(pressed(.55))
      const reach=(length,start=0)=>clamp((t-start)/throwTime)-clamp((t-start-length)/throwTime)
      const diagonal=spin&&flip
      const x=spin?reach(diagonal ? .79:.75*spin):0
      const y=flip?reach(diagonal ? .79:.83*Math.abs(flip))*(pull?1:-1):0
      const radius=Math.max(1,Math.hypot(x,y))
      pad.axes[0]=x/radius
      pad.axes[1]=y/radius
      // Delay the table at Dry Creek so the thumb can release R3 first.
      pad.axes[2]=count('table')?-reach(.45,grab ? .65:0):0
    }
    input.poll('ride')
    return input.read({...settings,grounded:b.grounded})
  }

  let controls
  for(let tick=0;tick<9/DT&&!ride.practiceDone(c.feature);tick++){
    if(tick%(120/hz)===0)controls=sample(b.airTime-lag)
    ride.advance(challengeInput(c,b,controls))
  }
  const hit=ride.card.landings[0]
  assert.ok(passed(c,hit),[c.feature.name,touch?'touch':'pad',invert,hz,width,b.crash||hit?.grade].join(' '))
}

let pad=0,touch=0
for(const c of challenges)for(const invert of [false,true])for(const hz of [30,60]){
  attempt(c,{invert,hz})
  pad++
  for(const width of [38,42,54,72]){
    attempt(c,{touch:true,invert,hz,width})
    touch++
  }
}
console.log(challenges.length+' challenges cleared. '+pad+' simulated pad runs and '+touch+' two-thumb touch runs.')

