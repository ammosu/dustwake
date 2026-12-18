import { clamp, mix, smooth } from './math.js'
import { DEFAULT_MAP, keyCode } from './bindings.js'

const fixed = {ArrowUp:'pedal',ArrowDown:'front',ArrowLeft:'left',ArrowRight:'right',
  Escape:'back',Enter:'confirm',NumpadEnter:'confirm'}
const commands = new Set(['back','pause','retry','restart','camera','guide','mute','previous','next','confirm'])
function keyAction(map,code){
  if(fixed[code])return fixed[code]
  code=keyCode(code)
  for(const name in map)if(map[name]===code)return name
}
const directions = {pedal:'up', front:'down', left:'left', right:'right'}
const grabs = ['nohand','onefoot','barspin','tailwhip','extend']
const riding = screen => screen === 'ride' || screen === 'tutorial'
const strongest = (a,b) => Math.abs(a) >= Math.abs(b) ? a : b
function axis(value, dead) {
  const x = clamp(Number(value) || 0, -1, 1)
  return Math.abs(x) <= dead ? 0 : Math.sign(x) * (Math.abs(x) - dead) / (1 - dead)
}

const bit = index => 1 << index
function samplePad(raw, previous, layout) {
  const buttons = raw.buttons || [], axes = raw.axes || []
  const button = i => {
    const b = buttons[i]
    const v = typeof b === 'number' ? b : b?.value || Number(!!b?.pressed)
    return v < .04 ? 0 : clamp(v)
  }
  let mask = 0
  for (let i=0; i<16; i++) {
    if (button(i) >= (i === 6 || i === 7 ? .14 : .5)) mask |= bit(i)
  }
  const x = axis(axes[0], .14), y = axis(axes[1], .14)
  // The wider vertical dead zone leaves room for small diagonal steering errors.
  const pitch = axis(axes[1], .29), rightPitch = axis(axes[3], .16)
  const shift = -strongest(pitch, rightPitch) || 0
  const roll = axis(axes[2], .16)
  // The rim of a physical stick is circular. Reserve a diagonal sector
  // for a simultaneous full spin and flip, leaving the other thumb free
  // to grab. Do not change ground steering or gentle corrections in air.
  const side = Math.abs(axes[0] || 0), fore = Math.abs(axes[1] || 0)
  const diagonal = smooth(.48, .57, Math.min(side,fore)) * smooth(.78,.95,Math.hypot(side,fore))
  const airSteer = mix(x,Math.sign(x),diagonal)
  const airShift = -strongest(mix(pitch,Math.sign(pitch),diagonal),rightPitch) || 0
  let direction = ''
  if (mask & bit(12)) direction = 'up'
  else if (mask & bit(13)) direction = 'down'
  else if (mask & bit(14)) direction = 'left'
  else if (mask & bit(15)) direction = 'right'
  else if (Math.max(Math.abs(x),Math.abs(y)) > (previous?.direction ? .32 : .57)) {
    direction = Math.abs(y)>Math.abs(x) ? (y<0?'up':'down') : (x<0?'left':'right')
  }
  return {
    index:raw.index, mask, direction, steer:x, shift, roll, airSteer, airShift,
    front:button(layout.front), pedal:button(layout.pedal), rear:button(layout.rear),
    active:!!mask || Math.max(Math.abs(x),Math.abs(y),Math.abs(shift),Math.abs(roll)) > .04
  }
}

// Standard menu buttons are fixed even when the riding layout changes.
function padAction(edge, screen, layout) {
  if (edge & bit(9)) return ['title','select','ready'].includes(screen) ? 'confirm' : 'pause'
  if (screen==='ready' && (edge & bit(layout.pedal)) && layout.pedal>1 && layout.pedal<12) return 'drop'
  if (!riding(screen)) {
    if(screen==='replay'){
      if(edge & bit(4))return 'previous'
      if(edge & bit(5))return 'next'
      if(edge & bit(2))return 'guide'
    }
    if (edge & bit(8)) return 'retry'
    if (edge & bit(10)) return 'camera'
    if (edge & bit(0)) return 'confirm'
    if (edge & bit(1)) return 'back'
  } else if(edge) {
    for(const name of ['retry','camera','guide','mute','previous','next'])
      if(edge & bit(layout[name]))return name
  }
}

export function createInput({ action, unlock, settings={}, capture=()=>null, host = globalThis.window }) {
  const maps=()=>settings.bindings||DEFAULT_MAP
  const doc = host.document
  const pressed = new Set(), pointers = new Map(), held = new Set()
  let screen = 'title', manual = host.matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'keyboard'
  let device = manual, nextPad = 0
  let pad = null, live = false, repeatAt = Infinity, nextKey = 0, arrow = '', blocked = 0
  let steer = 0, pitch = 0, swipe = 0, grab = ''
  const now = () => host.performance.now()
  function use(name) {
    if (name !== 'gamepad') manual = name
    device = name
    unlock?.()
  }
  // Rebuild the digital state only on changes. Several keys/fingers may hold
  // the same control, and releasing one must leave the others intact.
  function refresh() {
    held.clear()
    steer = pitch = swipe = 0
    for (const code of pressed) held.add(keyAction(maps().keys,code))
    for (const p of pointers.values()) {
      if (p.name === 'mouse') {
        const mouse=maps().mouse
        for(const name in mouse)if(p.buttons & mouse[name])held.add(name)
        pitch = p.pitch
        steer = p.steer
      } else if (p.name === 'steer') {
        steer = p.steer
        p.node.style.setProperty('--steer', String(steer))
      } else {
        held.add(p.name)
        if (p.swipe) swipe=p.swipe
      }
    }
    grab = grabs.find(name => held.has(name)) || ''
  }
  function keydown(e) {
    if (e.defaultPrevented || e.isComposing || e.altKey || e.metaKey || e.ctrlKey) return
    const waiting=capture()
    if(waiting){
      e.preventDefault()
      if(e.repeat)return
      if(e.code==='Escape')action('cancel')
      else if(waiting.device==='keys')action('bind.'+keyCode(e.code))
      return
    }
    if (e.code !== 'Escape' && e.target?.closest?.('input, textarea, select, [contenteditable=true]') &&
        !(screen === 'replay' && e.target.id === 'transport')) return
    const name=keyAction(maps().keys,e.code)
    const hold=commands.has(name)?null:name
    // Keep arrows available for the toolbar. A pedal press can start the
    // ride before the next poll, so accept riding inputs in that same frame.
    const menu = !riding(screen) && !(screen === 'ready' && held.has('pedal'))
    const drop = screen === 'ready' && hold === 'pedal' && e.code !== 'ArrowUp'
    const direction = menu && !drop && directions[hold]
    const command = commands.has(name) ? name : (drop ? 'drop' : direction || (menu && hold === 'pump' && 'confirm'))
    if (!hold && !command) return
    e.preventDefault()
    if (e.repeat && (!direction || arrow !== e.code || now() < nextKey ||
       screen==='replay' && (direction==='up'||direction==='down'))) return
    if (!e.repeat) use('keyboard')
    const duplicate = drop && held.has('pedal')
    if (direction) {
      arrow = e.code
      nextKey = now() + (e.repeat ? 118 : 320)
    }
    if (hold && (!menu || drop)) {
      pressed.add(e.code)
      refresh()
    }
    if (command && !duplicate) action(command)
  }
  function keyup(e) {
    if (e.code === arrow) arrow = ''
    if (pressed.delete(e.code)) refresh()
  }
  function canvas(target) {
    return target === (doc.getElementById('world') || doc.querySelector('body > canvas'))
  }
  function move(p,e) {
    const wasPedalling = held.has('pedal')
    if (p.name === 'steer') {
      p.steer = axis((e.clientX - p.cx) / p.range, .085)
    } else if (p.name === 'backflip' || p.name === 'frontflip') {
      // Slide from a held flip to spin with that same thumb.
      const dx=e.clientX-p.cx
      p.swipe=Math.abs(dx)>p.range*(p.swipe ? .51 : 1)?Math.sign(dx):0
      p.node.dataset.swipe=String(p.swipe)
    } else if (p.name === 'mouse') {
      p.steer = axis((e.clientX - p.cx) / p.range, .032)
      p.pitch = axis((p.cy - e.clientY) / p.range, .22)
      // The second mouse button in a chord changes buttons on pointermove.
      if (e.buttons) p.buttons = e.buttons
    }
    refresh()
    if (screen === 'ready' && !wasPedalling && held.has('pedal')) action('drop')
  }
  function pointerdown(e) {
    const mouse = e.pointerType === 'mouse'
    use(mouse ? 'mouse' : 'touch')
    if (!riding(screen) && screen !== 'ready') return
    const node = e.target?.closest?.('[data-hold]')
    if (!node && !(mouse && canvas(e.target))) return
    e.preventDefault()
    const name = node?.dataset.hold || 'mouse'
    const p = { name, node, cx:e.clientX, cy:e.clientY }
    if (name === 'steer') {
      const bounds = node.getBoundingClientRect()
      p.cx = bounds.left + bounds.width * .5
      p.range = Math.max(1, bounds.width * .42)
    } else if (name === 'backflip' || name === 'frontflip') {
      p.range = Math.max(20,node.getBoundingClientRect().width*.56)
    } else if (name === 'mouse') {
      p.range = clamp(host.innerWidth * .142, 78, 235)
      p.buttons = e.buttons || [1,4,2][e.button] || 0
    }
    pointers.set(e.pointerId,p)
    node?.classList.add('held')
    // The body survives a ready-to-riding HUD replacement while pedalling.
    try { doc.body.setPointerCapture(e.pointerId) } catch {}
    move(p,e)
  }
  function pointermove(e) {
    const p = pointers.get(e.pointerId)
    if (!p) return
    if (e.pointerType === 'mouse' && e.buttons === 0) return release(e.pointerId)
    e.preventDefault()
    move(p,e)
  }
  function release(id) {
    const p = pointers.get(id)
    if (!p) return
    pointers.delete(id)
    if (p.node && ![...pointers.values()].some(other => other.node === p.node)) {
      p.node.classList.remove('held')
      delete p.node.dataset.swipe
      if (p.name === 'steer') p.node.style.removeProperty('--steer')
    }
    if (doc.body.hasPointerCapture?.(id)) doc.body.releasePointerCapture(id)
    refresh()
  }
  function clear() {
    pressed.clear()
    for (const id of pointers.keys()) release(id)
    refresh()
    live = false
    arrow = ''
    repeatAt = Infinity
  }
  function poll(nextScreen = screen) {
    if (screen !== nextScreen) {
      if (!(screen === 'ready' && riding(nextScreen))) clear()
      screen = nextScreen
    }
    // Camera and language changes rebuild the HUD. A captured finger
    // still belongs to the same action even if its button was replaced.
    for (const p of pointers.values()) {
      if (p.node?.isConnected === false) {
        const next = doc.querySelector('[data-hold="'+p.name+'"]')
        if (!next) continue
        p.node = next
        next.classList.add('held')
        if (p.swipe) next.dataset.swipe=String(p.swipe)
        if (p.name === 'steer') next.style.setProperty('--steer',String(p.steer))
      }
    }
    if (doc.hidden || now() < nextPad) return
    let pads
    try { pads = host.navigator?.getGamepads?.() } catch { nextPad = now() + 1000 }
    const layout=maps().pad
    let current = null
    for (const raw of pads || []) {
      if (!raw || raw.connected === false) continue
      const same = pad && raw.index === pad.index
      const sample = samplePad(raw, same ? pad : null, layout)
      if (!current || (sample.active && (!current.active || same))) current = sample
    }
    const previous = current && current.index === pad?.index ? pad : null
    pad = current
    live = !!pad
    // Do not turn a held menu confirmation into a grab on unpausing in air.
    if (!previous) blocked = 0
    if (!pad) {
      device = manual
      return
    }
    blocked = riding(screen) ? blocked & pad.mask : pad.mask
    pad.grab = grabs.find(name=>pad.mask & ~blocked & bit(layout[name]))||''
    const edge = pad.mask & ~(previous?.mask || 0)
    const direction = pad.direction
    const changed = direction !== previous?.direction
    const once = screen === 'replay' && (direction === 'up'||direction==='down')
    if (pad.active && (!previous?.active || edge || changed)) use('gamepad')
    const waiting=capture()
    if(waiting){
      repeatAt=Infinity
      if(edge & bit(9))action('cancel')
      else if(edge&&waiting.device==='pad')action('bind.'+(31-Math.clz32(edge)))
      return
    }
    const command = padAction(edge,screen,layout)
    if (command) {
      repeatAt = Infinity
      action(command)
    } else if (!riding(screen) && direction && (changed || !once && now() >= repeatAt)) {
      repeatAt = now() + (changed ? 360 : 125)
      action(direction)
    }
  }
  const button = name => Number(held.has(name))
  function read(settings = {}) {
    const analog = live && pad
    const mask = analog ? pad.mask : 0
    const air=settings.grounded===false
    const shift = button('frontflip') - button('backflip') || strongest(pitch,analog ? (air?pad.airShift:pad.shift) : 0)
    return {
      steer:button('right') - button('left') || (air && swipe) || strongest(steer,analog ? (air?pad.airSteer:pad.steer) : 0),
      pedal:button('pedal') || (analog ? pad.pedal : 0),
      front:button('front') || (analog ? pad.front : 0),
      rear:button('rear') || (analog ? pad.rear : 0),
      pump:held.has('pump') || !!(mask & bit(maps().pad.pump)),
      shift:settings.invert && air && shift ? -shift : shift,
      roll:button('rollRight') - button('rollLeft') || (analog ? pad.roll : 0),
      grab:grab || (analog ? pad.grab : ''),
      assist:settings.assist
    }
  }
  const listeners = []
  function listen(target,type,fn,opts) {
    target.addEventListener(type,fn,opts)
    listeners.push(() => target.removeEventListener(type,fn,opts))
  }
  listen(host,'keydown',keydown)
  listen(host,'keyup',keyup)
  listen(host,'blur',clear)
  listen(doc,'visibilitychange',() => { if (doc.hidden) clear() })
  listen(doc,'pointerdown',pointerdown,{capture:true,passive:false})
  listen(doc,'pointermove',pointermove,{capture:true,passive:false})
  for (const name of ['pointerup','pointercancel']) listen(doc,name,e => release(e.pointerId),true)
  listen(doc,'lostpointercapture',e => { if (e.target === doc.body) release(e.pointerId) },true)
  listen(doc,'contextmenu',e => {
    if (canvas(e.target) || e.target.closest?.('[data-hold]')) e.preventDefault()
  })
  return { read, poll, clear, get device() { return device },
    destroy() { clear(); for (const remove of listeners) remove() } }
}
