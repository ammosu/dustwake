// End-to-end device checks. Use the actual controls from the menu through
// the finish. The controller in this file reads geometry and observations
// from the game, but only pointer events or a virtual standard pad can ride.
//   node tools/devices.mjs touch 0 --dist
//   node tools/devices.mjs pad all --dist --rate 3
//   node tools/devices.mjs pad 2 --size 1280x720 --no-shots
// The optional rate multiplier scales frame timestamps. Physics retains
// its fixed step and the game continues to process regular browser input.
// Keep it at 1 for real-time timing, sound or performance measurements.
import { pathToFileURL } from 'node:url'
import { center, width, FINISH, LINES } from '../src/course.js'
import { renderJob } from './host.mjs'

export function trail(id) {
  const path = Array.from({ length: FINISH + 28 }, (_, s) =>
    [+center(id, s).toFixed(4), +width(id, s).toFixed(3)])
  return { id, path, name: LINES[id].name }
}

// Observe the trail roughly seven times a second. The reaction delay is
// measured in simulated time, so a slower display still sees late inputs.
export function controller(path, touch) {
  const clamp = v => Math.min(1, Math.max(0, v))
  const axis = v => Math.max(-1, Math.min(1, Math.round(20 * v) / 20))
  const idle = { steer: 0, pedal: 0, front: 0, rear: 0, pump: false, grab: '' }
  const queue = []
  let next = 0, intent = { ...idle, pedal: 1 }, jump = 0, onGround = true
  const moves = ['nohand', 'barspin', 'onefoot', 'nohand', 'barspin']
  return (b, feature) => {
    if (!b.grounded) {
      if (onGround) { jump++; queue.length = 0 }
      onGround = false
      const pose = moves[(jump - 1) % moves.length]
      const hold = pose === 'barspin' ? .24 : jump === 1 ? .56 : .42
      return { ...idle, grab: b.airTime > .074 && b.airTime < hold ? pose : '' }
    }
    if (!onGround) { intent = idle; next = 0; onGround = true }
    if (b.time >= next) {
      // Brake earlier on cliff edges and line up with the landing,
      // since the front wheel cannot correct a heading in flight.
      const distance = feature ? feature.s - b.s : Infinity
      const drop = feature?.fall && distance < 31
      const v = b.speed, look = Math.max(5, Math.round((drop && distance < 23 ? 1.68 : .76) * v))
      const x = path[Math.round(b.s) + look]?.[0] ?? 0
      const turn = Math.min(1.28, 14 / Math.max(1, v))
      const angle = Math.atan2(x - b.x, look) - b.heading - b.steer * turn * .14
      const near = feature?.span && distance < 36
      const target = near ? (feature.approach[0] + feature.approach[1]) / 7.2 : drop ? 17.4 : 18.6
      const error = target - v
      // Check rear bite independently on the straight section off the deck.
      const rear = b.s >= 17 && b.s < 20
      queue.push({
        at: b.time + .084,
        value: {
          steer: Math.abs(angle) < .012 ? 0 : axis(3.25 * angle / turn),
          pedal: rear ? 0 : touch ? Number(error > .33) : axis(clamp(.71 * error)),
          front: rear ? 0 : touch ? Number(error < -.54) : axis(clamp(-.46 * error)),
          rear: Number(rear),
          pump: !!feature?.knots && (feature.preload || feature.rise > .41) && distance < 13,
          grab: ''
        }
      })
      next = b.time + .137
    }
    while (queue.length && b.time >= queue[0].at) intent = queue.shift().value
    return intent
  }
}

// This function and controller() run inside the render host. Never call a
// game action, set a bike property, invoke the autopilot or advance physics.
function connect(device, rate, controller) {
  const touch = device === 'touch'
  const debug = window.game.debug, model = debug.model
  const request = window.requestAnimationFrame.bind(window), base = performance.now()
  if (rate !== 1) window.requestAnimationFrame = fn =>
    request(t => fn(base + (t - base) * rate))
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
  async function settle(count = 2) {
    for (let i = 0; i < count; i++) await frame()
  }
  function check(ok, message) {
    if (!ok) throw Error(message + ' on ' + model().screen)
  }
  const pad = {
    index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 16 }, () => ({ value: 0, pressed: false, touched: false }))
  }
  if (!touch) Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] })
  function button(index, value) {
    const b = pad.buttons[index]
    b.value = Number(value)
    b.pressed = value >= .5
    b.touched = value > 0
  }
  async function press(index) {
    button(index, 1)
    await settle()
    button(index, 0)
    await settle()
  }

  const fingers = new Map()
  let id = 0, stats
  function place(selector) {
    const el = document.querySelector(selector)
    check(el, 'Missing ' + selector)
    const box = el.getBoundingClientRect()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    const target = document.elementFromPoint(x, y)
    check(target && el.contains(target), 'Obstructed ' + selector)
    return { el, id: ++id, x, y, size: box.width, target }
  }
  function pointer(p, type, axis = 0) {
    // Synthetic pointer IDs cannot take native pointer capture. Follow
    // a contact on the body, the same capture target as a physical finger.
    const end = type === 'pointerup', down = type === 'pointerdown'
    const target = down ? p.target : document.body
    target.dispatchEvent(new PointerEvent(type, {
      pointerType: 'touch', pointerId: p.id, bubbles: true, cancelable: true,
      clientX: p.x + axis * p.size * .42, clientY: p.y, buttons: end ? 0 : 1
    }))
  }
  async function tap(action) {
    const p = place('button[data-action="' + action + '"]')
    pointer(p, 'pointerdown')
    await settle(1)
    pointer(p, 'pointerup')
    check(p.el.isConnected, 'Tap lost on redraw ' + action)
    p.el.click()
    await settle()
  }
  function hold(key, active) {
    if (active === fingers.has(key)) return
    if (active) {
      const p = place('[data-hold="' + key + '"]')
      pointer(p, 'pointerdown')
      fingers.set(key, p)
      stats.maxContacts = Math.max(stats.maxContacts, fingers.size)
    } else {
      pointer(fingers.get(key), 'pointerup')
      fingers.delete(key)
    }
  }
  const release = () => {
    for (const key of fingers.keys()) hold(key, false)
    pad.axes.fill(0)
    pad.buttons.forEach((_, i) => button(i, 0))
  }
  const zero = { steer: 0, pedal: 0, front: 0, rear: 0, pump: false, grab: '' }
  let last = zero
  function apply(u) {
    const change = u.steer !== last.steer
    if (change) stats.corrections++
    // Undo only the hardware dead zones. Verify the filtered value through
    // the live input reader on the next frame, before giving a new command.
    const dead = touch ? .085 : .14
    const axis = Math.sign(u.steer) * (dead + Math.abs(u.steer) * (1 - dead))
    if (touch) {
      hold('steer', true)
      if (change) pointer(fingers.get('steer'), 'pointermove', axis)
      if (last.grab && u.grab !== last.grab) hold(last.grab, false)
      for (const key of ['pedal', 'front', 'rear', 'pump']) if (!u[key]) hold(key, false)
      for (const key of ['pedal', 'front', 'rear', 'pump']) if (u[key]) hold(key, true)
      if (u.grab) hold(u.grab, true)
    } else {
      pad.axes[0] = axis
      button(7, u.pedal)
      button(6, u.front)
      button(4, u.rear)
      button(5, u.pump)
      button(0, u.grab === 'nohand')
      button(1, u.grab === 'onefoot')
      button(2, u.grab === 'barspin')
    }
    last = u
  }
  const tested = Object.keys(zero)
  function verify() {
    const actual = debug.controls()
    for (const key of tested) {
      const expected = last[key]
      const error = typeof expected === 'number' ? Math.abs(actual[key] - expected) :
        Number(actual[key] !== expected)
      check(error < .015, key + ' requested ' + expected + ', read ' + actual[key])
      if (actual[key]) stats.inputs[key] = (stats.inputs[key] || 0) + 1
    }
    stats.samples++
    return actual
  }
  async function navigate(line) {
    if (model().screen === 'results') await (touch ? tap('title') : press(1))
    check(model().screen === 'title', 'Expected title')
    if (touch) {
      await tap('practice')
      await tap('line.' + line)
      await tap('next')
      check(model().feature > 0, 'Could not select a feature')
      await tap('previous')
      await tap('start')
    } else {
      const active = () => document.querySelector('[data-nav].active')?.dataset.action
      for (let i = 0; active() !== 'practice' && i < 8; i++) await press(13)
      check(active() === 'practice', 'Free ride unreachable')
      await press(0)
      check(model().screen === 'select', 'Expected line menu')
      for (let i = 0; model().line !== line && i < 3; i++) await press(13)
      await press(15)
      check(model().feature > 0, 'Right did not change feature')
      await press(14)
      await press(0)
    }
    const m = model()
    check(m.screen === 'ready' && m.mode === 'practice' && m.feature === 0 &&
      m.line === line && !m.auto, 'Expected manual summit start on line ' + line)
    last = zero
    if (touch) await tap('drop')
    else apply({ ...zero, pedal: .67 })
    await settle()
    check(m.screen === 'ride', 'Could not drop in')
    // Exercise both ends of the analogue control and independent brakes
    // at walking pace. The scripted run below is subject to the same checks.
    for (const u of [
      { steer: .5, pedal: touch ? 1 : .67, rear: 1 },
      { steer: -.5, front: touch ? 1 : .39 }
    ]) {
      apply({ ...zero, ...u })
      await frame()
      const sample = verify()
      stats.calibration.push([sample.steer, sample.pedal, sample.front, sample.rear].map(v => +v.toFixed(3)))
    }
  }

  async function run({ id, path, name }) {
    stats = window.deviceRun = { device, name, rate, inputs: {}, samples: 0, corrections: 0,
      calibration: [], maxContacts: 0, maxSpeed: 0, maxDrift: 0, offLine: 0, s: 0,
      maxPreload: 0, maxSkid: 0 }
    const decide = controller(path, touch)
    try {
      await navigate(id)
      const m = model()
      stats.assist = debug.controls().assist
      check(m.device === (touch ? 'touch' : 'gamepad'), 'Incorrect input device')
      let t = 0
      while (m.screen === 'ride' && !m.ride.b.finished && !m.ride.b.crash) {
        const b = debug.state()
        check(b.time < 120, 'Run timed out')
        const [x, half] = path[Math.round(b.s)]
        const drift = Math.abs(x - b.x) / half
        if (b.grounded && drift > 1) stats.offLine += b.time - t
        if (b.grounded) stats.maxDrift = Math.max(stats.maxDrift, +drift.toFixed(2))
        stats.maxSpeed = Math.max(stats.maxSpeed, Math.round(b.speed * 3.6))
        stats.maxSkid = Math.max(stats.maxSkid, +b.skid.toFixed(2))
        stats.maxPreload = Math.max(stats.maxPreload, +b.preload.toFixed(2))
        stats.s = Math.round(b.s)
        t = b.time
        apply(decide(b, m.ride.nextFeature))
        await frame()
        if (m.screen === 'ride') verify()
      }
      release()
      const result = m.ride.result()
      stats.time = +result.time.toFixed(2)
      stats.s = Math.round(m.ride.b.s)
      stats.offLine = +stats.offLine.toFixed(2)
      stats.points = result.marks.total
      stats.tricks = result.moves
      stats.landings = m.ride.card.landings.map(h => [
        Math.round(h.lip), +h.air.toFixed(2), h.grade, h.moves.map(move => move.name)
      ])
      check(result.finished && !result.partial && result.line === id, result.reason || 'Wrong route or retry')
      check(result.moves > 0 && tested.every(key => stats.inputs[key]), 'Missing device input or banked trick')
      check(stats.maxSkid > .15 && stats.maxPreload > .5, 'Missing skid or suspension preload')
      for (let i = 0; m.screen === 'runout' && i < 360; i++) await frame()
      check(m.screen === 'results', 'Missing results')
      stats.passed = true
    } catch (e) {
      stats.failure = String(e.stack || e)
      stats.passed = false
    } finally {
      release()
      stats.screen = model().screen
      stats.done = true
    }
  }
  window.rideWithDevice = run
}

async function main() {
  const args = process.argv.slice(2)
  const usage = 'node tools/devices.mjs touch|pad 0|1|2|all [--dist] [--rate 1..5] [--size WxH] [--no-shots]'
  if (args.includes('--help')) {
    console.log(usage)
    console.log('Real-time by default. Use --rate 3 for a faster control test. Captures go to out/devices/.')
    return
  }
  const option = (name, fallback) => args.includes(name) ? args[args.indexOf(name) + 1] : fallback
  const mode = !args[0] || args[0].startsWith('--') ? 'touch' : args[0]
  const device = mode === 'gamepad' ? 'pad' : mode
  const line = args[0] === mode && args[1] && !args[1].startsWith('--') ? args[1] : '0'
  const rate = Number(option('--rate', 1))
  const size = option('--size', device === 'touch' ? '844x390' : '1280x720').split('x').map(Number)
  if (!['touch', 'pad'].includes(device) || !['0', '1', '2', 'all'].includes(line) ||
      !(rate >= 1 && rate <= 5) || size.length !== 2 || !size.every(n => Number.isInteger(n) && n > 0)) {
    throw Error(usage)
  }
  const ids = line === 'all' ? LINES.map(l => l.id) : [Number(line)]
  const url = (args.includes('--dist') ? '/dist' : '') + '/index.html?view=title&quality=balanced'
  const steps = [{ waitFor: 'window.game?.ready' }, {
    eval: '(' + connect + ')(' + JSON.stringify(device) + ',' + rate + ',' + controller + ');true'
  }]
  const results = []
  for (const id of ids) {
    const prefix = 'out/devices/' + device + '-' + id
    steps.push({ eval: 'window.rideWithDevice(' + JSON.stringify(trail(id)) + ');true' })
    if (!args.includes('--no-shots')) {
      for (const [label, s] of [['first', 50], ['approach', [571, 717, 866][id]], ['last', 1129]]) {
        steps.push({ waitFor: 'deviceRun.done || deviceRun.s >= ' + s }, { shot: prefix + '-' + label + '.png' })
      }
    }
    steps.push({ waitFor: 'window.deviceRun?.done' })
    results.push(steps.length)
    steps.push({ eval: 'deviceRun' })
    if (!args.includes('--no-shots')) steps.push({ shot: prefix + '-result.png' })
  }
  const timeoutMs = Math.min(280000, Math.ceil(9000 + ids.length * (92000 / rate + 6000)))
  const { steps: replies, ...meta } = await renderJob({ size, url, steps, timeoutMs })
  const runs = results.map(i => replies?.[i]?.result)
  console.log(JSON.stringify({ ...meta, runs }, null, 1))
  if (!meta.ok || meta.errors?.length || !runs.every(r => r?.passed)) process.exitCode = 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()

