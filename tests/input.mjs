import assert from 'node:assert/strict'
import { createInput } from '../src/input.js'
import {readBindings,assign} from '../src/bindings.js'
import {controls} from '../src/ui/options.js'
import {bindings} from '../src/ui/assign.js'
import {touchPad} from '../src/ui/hud.js'

function events(values) {
  const listeners = new Map()
  return Object.assign(values,{
    addEventListener(name,fn) {
      if (!listeners.has(name)) listeners.set(name,new Set())
      listeners.get(name).add(fn)
    },
    removeEventListener(name,fn) { listeners.get(name)?.delete(fn) },
    fire(name,init) {
      const event = { preventDefault() { this.defaultPrevented = true }, ...init }
      for (const fn of listeners.get(name) || []) fn(event)
      return event
    }
  })
}
function hold(name) {
  const style = new Map()
  const classes = new Set()
  return {
    dataset:{hold:name}, closest() { return this }, classes, values:style,
    style:{setProperty:(k,v)=>style.set(k,v),removeProperty:k=>style.delete(k)},
    classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)},
    getBoundingClientRect:()=>({left:100,width:200})
  }
}
export function runInputTests() {
  let t=0, pads=[], unlocks=0
  const canvas={closest:()=>null}, capture=new Set()
  const doc = events({
    getElementById:()=>canvas,
    body:{
      setPointerCapture:id=>capture.add(id),hasPointerCapture:id=>capture.has(id),
      releasePointerCapture:id=>capture.delete(id)
    }
  })
  const host = events({ document:doc, innerWidth:1000,
    performance:{now:()=>t}, navigator:{getGamepads:()=>pads} })
  const actions=[]
  const input=createInput({host,action:a=>actions.push(a),unlock:()=>unlocks++})
  const down=(code,opts)=>host.fire('keydown',{code,...opts})
  const up=code=>host.fire('keyup',{code})
  const point=(id,target,x=200)=>doc.fire('pointerdown',{
    pointerId:id,pointerType:'touch',clientX:x,clientY:300,target
  })
  const release=pointerId=>doc.fire('pointerup',{pointerId})
  const read=input.read

  input.poll('select')
  for (const code of ['KeyW','ArrowLeft','KeyD','KeyS','Space','Enter','Escape']) {
    assert.ok(down(code).defaultPrevented)
    up(code)
  }
  assert.deepEqual(actions.splice(0),['up','left','right','down','confirm','confirm','back'])
  assert.ok(!down('KeyR',{ctrlKey:true}).defaultPrevented)
  assert.ok(!down('KeyA',{target:{closest:()=>true}}).defaultPrevented)
  input.poll('ready')
  down('KeyW')
  down('ArrowUp')
  input.poll('ride')
  assert.deepEqual(actions.splice(0),['drop'])
  assert.equal(read().pedal,1)
  up('KeyW')
  assert.equal(read().pedal,1)
  for (const key of ['KeyA','KeyS','ShiftLeft','Space','KeyQ','KeyX','KeyI']) down(key)
  assert.deepEqual(read({assist:.65,invert:true,grounded:true}),{
    steer:-1,pedal:1,front:1,rear:1,pump:true,shift:-1,roll:1,grab:'extend',assist:.65
  })
  assert.equal(read({invert:true,grounded:false}).shift,1)
  down('KeyD')
  assert.equal(read().steer,0)
  assert.equal(input.device,'keyboard')
  host.fire('blur')
  const neutral=read()
  assert.equal(neutral.steer,0)
  for (const key of ['KeyP','KeyR','Backspace','KeyC','KeyG','BracketLeft','BracketRight','KeyM']) {
    down(key)
    down(key,{repeat:true})
    up(key)
  }
  assert.deepEqual(actions.splice(0),['pause','retry','restart','camera','guide','previous','next','mute'])
  input.poll('crash')
  t+=500
  down('KeyW',{repeat:true})
  assert.deepEqual(actions,[])

  input.poll('ready')
  const pedal=hold('pedal'), strip=hold('steer')
  point(1,pedal)
  assert.equal(actions.pop(),'drop')
  input.poll('ride')
  point(2,strip,100)
  point(3,pedal)
  release(1)
  assert.equal(input.device,'touch')
  assert.ok(pedal.classes.has('held'))
  assert.equal(read().pedal,1)
  assert.equal(read().steer,-1)
  doc.fire('pointermove',{pointerId:2,clientX:240})
  assert.ok(read().steer>.3 && read().steer<.5)
  assert.equal(Number(strip.values.get('--steer')),read().steer)
  point(4,hold('barspin'))
  assert.equal(read().grab,'barspin')
  doc.fire('pointercancel',{pointerId:4})
  assert.equal(read().grab,'')
  doc.fire('lostpointercapture',{target:doc.body,pointerId:2})
  assert.equal(read().steer,0)
  assert.equal(strip.values.size,0)
  release(3)
  assert.equal(pedal.classes.size,0)
  assert.equal(capture.size,0)

  const flip=hold('backflip')
  flip.getBoundingClientRect=()=>({left:0,width:44})
  point(5,flip,23)
  const air={grounded:false}
  assert.equal(read(air).shift,-1)
  doc.fire('pointermove',{pointerId:5,clientX:41})
  assert.equal(read(air).steer,0)
  doc.fire('pointermove',{pointerId:5,clientX:56})
  assert.equal(read(air).steer,1)
  assert.equal(read().steer,0)
  assert.equal(read(air).shift,-1)
  point(6,hold('barspin'))
  assert.equal(read(air).grab,'barspin')
  doc.fire('pointermove',{pointerId:5,clientX:42})
  assert.equal(read(air).steer,1)
  doc.fire('pointermove',{pointerId:5,clientX:26})
  assert.equal(read(air).steer,0)
  release(5)
  release(6)
  assert.deepEqual(read(air),neutral)

  const mouse = {pointerType:'mouse',target:canvas,pointerId:8,buttons:1,clientX:400,clientY:400}
  doc.fire('pointerdown',mouse)
  assert.equal(read().pedal,1)
  doc.fire('pointermove',{...mouse,buttons:6,clientX:580,clientY:202})
  assert.equal(input.device,'mouse')
  assert.equal(read().front,1)
  assert.equal(read().pedal,0)
  assert.equal(read().pump,true)
  assert.equal(read().steer,1)
  assert.equal(read().shift,1)
  doc.fire('pointermove',{...mouse,buttons:0})
  assert.deepEqual(read(),neutral)
  assert.ok(doc.fire('contextmenu',{target:canvas}).defaultPrevented)

  const pad={index:1,connected:true,axes:[.04,.06,-.04,0],buttons:Array(16).fill(0)}
  pads=[null,pad]
  input.poll('select')
  assert.deepEqual(read(),neutral)
  pad.axes[0]=.9
  input.poll()
  t+=200
  input.poll()
  t+=200
  input.poll()
  assert.equal(input.device,'gamepad')
  assert.deepEqual(actions.splice(0),['right','right'])
  pad.axes[0]=0
  pad.buttons[0]={pressed:true,value:1}
  input.poll()
  input.poll()
  assert.deepEqual(actions.splice(0),['confirm'])
  input.poll('ready')
  pad.buttons[7]={value:.73}
  input.poll()
  assert.equal(actions.pop(),'drop')
  input.poll('ride')
  assert.equal(read().grab,'')
  pad.buttons[0]=0
  input.poll()
  for (const [i,name] of [[0,'nohand'],[1,'onefoot'],[2,'barspin'],[3,'tailwhip'],[11,'extend']]) {
    pad.buttons[i]=1
    input.poll()
    assert.equal(read().grab,name)
    pad.buttons[i]=0
    input.poll()
  }
  for(const a of [36,42,45,54,135,225,315]){
    const radians=a*Math.PI/180
    pad.axes=[Math.cos(radians),Math.sin(radians),0,0]
    input.poll()
    assert.equal(read(air).steer,Math.sign(pad.axes[0]))
    assert.equal(read(air).shift,-Math.sign(pad.axes[1]))
    assert.ok(Math.abs(read().steer)<.8)
  }
  pad.axes=[.94,.25,0,0]
  input.poll()
  assert.equal(read(air).shift,0)
  assert.equal(read(air).steer,read().steer)
  pad.axes=[.55,1,-1,0]
  pad.buttons[4]=1
  pad.buttons[5]=1
  pad.buttons[6]=.38
  input.poll()
  assert.ok(read().steer>.4 && read().steer<.5)
  assert.equal(read().shift,-1)
  assert.equal(read().roll,-1)
  assert.equal(read().front,.38)
  assert.equal(read().rear,1)
  assert.equal(read().pedal,.73)
  assert.equal(read().pump,true)
  for (const i of [8,9,10,12,13,14,15]) {
    pad.buttons[i]=1
    input.poll()
    input.poll()
    pad.buttons[i]=0
    input.poll()
  }
  assert.deepEqual(actions.splice(0),['retry','pause','camera','guide','mute','previous','next'])
  pad.buttons.fill(0)
  pad.axes.fill(0)
  input.poll('replay')
  for(const i of [4,5,2,10,12,13,0,1]){
    pad.buttons[i]=1
    input.poll()
    t+=600
    input.poll()
    pad.buttons[i]=0
    input.poll()
  }
  assert.deepEqual(actions.splice(0),['previous','next','guide','camera','up','down','confirm','back'])
  pad.connected=false
  input.poll()
  assert.deepEqual(read(),neutral)
  assert.equal(input.device,'mouse')
  host.navigator.getGamepads=()=>{throw Error('unavailable')}
  input.poll()
  assert.ok(unlocks>0)
  input.destroy()
  down('KeyR')
  assert.equal(actions.length,0)
}

export function testRemap(){
  const settings={bindings:readBindings()}
  const {keys,pad,mouse}=settings.bindings
  const commands=[]
  const device={index:0,buttons:new Array(16).fill(0)}
  const world={closest:()=>null}
  const doc=events({body:{},getElementById:()=>world})
  const host=events({document:doc,performance:{now:()=>0},navigator:{getGamepads:()=>[device]}})
  let pending
  const input=createInput({host,action:n=>commands.push(n),settings,capture:()=>pending})
  const down=code=>host.fire('keydown',{code})
  assert.equal(assign(keys,'pedal','KeyS'),'front')
  assert.equal(assign(keys,'left','KeyJ'),'nohand')
  assert.equal(assign(keys,'retry','KeyB'),undefined)
  assign(pad,'camera',0)
  assign(pad,'pedal',6)
  assign(pad,'pump',4)
  assign(mouse,'pedal',2)
  input.poll('ready')
  down('ArrowUp')
  assert.equal(commands.pop(),'up')
  assert.equal(input.read().pedal,0)
  host.fire('keyup',{code:'ArrowUp'})
  down('KeyS')
  assert.equal(commands.pop(),'drop')
  input.poll('ride')
  down('KeyJ')
  down('KeyA')
  down('KeyB')
  const r=input.read()
  assert.equal(r.pedal,1)
  assert.equal(r.front,0)
  assert.equal(r.steer,-1)
  assert.equal(r.grab,'nohand')
  assert.equal(commands.pop(),'retry')
  host.fire('blur')
  device.buttons[6]=.33
  device.buttons[10]=device.buttons[4]=device.buttons[0]=1
  input.poll()
  const v=input.read()
  assert.equal(v.front,0)
  assert.equal(v.pedal,.33)
  assert.equal(v.grab,'nohand')
  assert.equal(v.pump,true)
  assert.equal(commands.pop(),'camera')
  device.buttons.fill(0)
  input.poll()
  doc.fire('pointerdown',{pointerType:'mouse',target:world,buttons:2,pointerId:2})
  assert.equal(input.read().pedal,1)
  assert.equal(input.read().front,0)
  doc.fire('pointerup',{pointerId:2})

  // A confirms the highlighted toolbar item even when mapped to pedal.
  // Holding it after choosing Drop in should still power the bike.
  input.poll('ready')
  assign(pad,'pedal',0)
  device.buttons[0]=1
  input.poll()
  assert.equal(commands.pop(),'confirm')
  input.poll('ride')
  assert.equal(input.read().pedal,1)
  device.buttons.fill(0)
  input.poll()
  input.poll('bindings')
  pending={device:'keys'}
  down('KeyB')
  down('Escape')
  pending.device='pad'
  device.buttons[0]=1
  input.poll()
  input.poll()
  device.buttons[9]=1
  input.poll()
  assert.deepEqual(commands,['bind.KeyB','cancel','bind.0','cancel'])
  input.destroy()

  const m={settings,mapDevice:'keys',capture:{name:'backflip'}}
  assign(keys,'frontflip','KeyV')
  assert.ok(controls(m).includes('Q V'))
  settings.invert=true
  const table=controls(m)
  assert.ok(table.includes('V Q')&&table.includes('LS/RS ↑ ↓')&&table.includes('↷ ↶'))
  assert.equal(bindings(m).split('Lean back / frontflip').length-1,2)
  assert.match(touchPad(m),/data-hold="backflip"[^>]*aria-label="Frontflip"/)
  settings.locale='zh'
  assert.ok(bindings(m).includes('前傾／後空翻'))
  assert.match(touchPad(m),/data-hold="frontflip"[^>]*aria-label="後空翻"/)
}
