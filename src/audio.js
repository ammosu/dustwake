import { FINISH, LINES, SUMMIT } from './course.js'
import { crowds, chopper } from './event/locations.js'
import { clamp, random, smooth } from './math.js'
import { makeWaves } from './audio/waves.js'
import { instruments, sequencer } from './audio/music.js'

// Relative tyre level, air on the microphone, and the cutoff for detail
// on the bike. A chase view still needs enough tread to read traction.
const perspective = {
  helmet: [1, 1, 15900], pole: [.93, .69, 9800], chase: [.79, .52, 6800],
  drone: [.46, .28, 4240], track: [.7, .16, 6200]
}
const chime = [.8, .951, 1.2, 1.6] // D, F, A, D relative to the bell's natural pitch

function mixer(ctx, waves, notes) {
  const rnd = random(410)
  const targets = new WeakMap()
  function follow(param, value, seconds = .042) {
    if (Math.abs(targets.get(param) - value) < .0001) return
    targets.set(param, value)
    param.setTargetAtTime(value, ctx.currentTime, seconds)
  }
  function bus(out, level = 1) {
    const node = ctx.createGain()
    node.gain.value = level
    node.connect(out)
    return node
  }
  function pan(out, position = 0) {
    const node = ctx.createStereoPanner()
    node.pan.value = position
    node.connect(out)
    return node
  }
  function filter(out, type, hz) {
    const node = ctx.createBiquadFilter()
    node.type = type
    node.frequency.value = hz
    node.Q.value = -.9
    node.connect(out)
    return node
  }
  function canyon(out, seconds, decay) {
    const dry = bus(out)
    for (const [offset, vol, side] of [[seconds, decay, -.53], [seconds * 1.68, decay * .67, .57]]) {
      const delay = ctx.createDelay(1)
      delay.delayTime.value = offset
      dry.connect(delay)
      delay.connect(bus(filter(pan(out, side), 'lowpass', 2180), vol))
    }
    return dry
  }
  // Leave peaks intact until several effects overlap. The shaper sees +/-3
  // units of mix headroom and bounds the output even on a hard landing.
  const master = bus(ctx.destination, 0)
  const limiter = ctx.createWaveShaper()
  limiter.curve = Float32Array.from({ length: 2049 }, (_, i) => .966 * Math.tanh((i / 1024 - 1) * 3.1))
  limiter.connect(master)
  const sum = bus(filter(limiter, 'highpass', 30), 1 / 3)
  const world = bus(sum, 0)
  const crowdBus = pan(world)
  const rotorBus = pan(world)
  const music = bus(sum, 0)
  const repeats = canyon(music, .46875, .36)
  const arena = canyon(sum, .164, .23)
  const hits = bus(sum, 0)
  const tails = new Set()

  // All music and one-shot effects share this scheduler. Track race effects
  // separately so a quick restart can silence even the unsounded impacts.
  function hit(out, buffer, time, volume, rate = 1, side = 0, hold = 0) {
    const voice = ctx.createBufferSource()
    voice.buffer = buffer
    voice.playbackRate.value = rate
    const env = bus(side ? pan(out, side) : out, volume)
    voice.connect(env)
    voice.start(time)
    if (hold) {
      env.gain.setValueAtTime(volume, time + hold)
      env.gain.linearRampToValueAtTime(0, time + hold + .036)
      voice.stop(time + hold + .038)
    }
    if (out === hits || out === arena || out === crowdBus) {
      const tail = { voice, env }
      tails.add(tail)
      voice.onended = () => tails.delete(tail)
    }
  }
  function reset(now) {
    for (const { voice, env } of tails) {
      env.gain.cancelScheduledValues(now)
      env.gain.setTargetAtTime(0, now, .012)
      voice.stop(now + .057)
    }
    tails.clear()
  }
  function loop(buffer, out = world) {
    const voice = ctx.createBufferSource()
    voice.buffer = buffer
    voice.loop = true
    const env = bus(out, 0)
    voice.connect(env)
    voice.start(0)
    return (level, rate = 1, seconds = .042) => {
      follow(env.gain, level, seconds)
      follow(voice.playbackRate, rate, .036)
    }
  }
  const airTone = filter(world, 'lowpass', 1860)
  const wind = loop(waves.wind, airTone)
  const airPan = pan(world), rush = loop(waves.slipstream, airPan)
  const trebleLimit = .45 * ctx.sampleRate
  const wheelTone = filter(world, 'lowpass', Math.min(15900, trebleLimit))
  const wheels = bus(wheelTone)
  const dirt = loop(waves.dirt, wheels), gravel = loop(waves.gravel, wheels)
  const planks = loop(waves.planks, wheels), hub = loop(waves.hub, wheels)
  const brake = loop(waves.brake, wheels), skid = loop(waves.skid, wheels)
  const murmur = loop(waves.crowd, crowdBus), applause = loop(waves.applause, crowdBus)
  const rotor = loop(waves.rotor, rotorBus)
  const perform = sequencer(notes, music, repeats, hit)
  const groups = LINES.map(({ id }) => crowds(id))
  let nextYell = 0, nextStone = 0, duck = 0, cheer = 0, lastTrick = 0, medalAt = 0
  let lastPreload = 0, pedal = false, lever = false, pose = false, combo = 0
  let compression = 0, sampled = -1, nextValve = 0
  let lastMotion = 0, lastTime = 0
  let lastUpdate = -1, changedAt = 0, wasScreen = '', wasMusic = false, wasVolume = -1
  function audience(state, listener, yaw, moving, now, air) {
    const { x = 0, y = SUMMIT, s = 0 } = listener
    const { time = 0, line = 0 } = state
    const nearFinish = smooth(FINISH - 138, FINISH - 12, state.s || 0)
    const dx = Math.cos(yaw), ds = Math.sin(yaw)
    let amount = 0, side = 0
    for (const fan of groups[line] || groups[0]) {
      const a = fan.x - x, b = fan.s - s
      if (Math.abs(b) > 90) continue
      const d = a * a + b * b
      const level = fan.size / (1 + d / 192)
      amount += level
      side += level * (dx * a - ds * b) / Math.sqrt(2 + d)
    }
    const excitement = clamp(Math.sqrt(amount / 53))
    follow(crowdBus.pan, .77 * side / (.25 + amount), .086)
    murmur((.005 + excitement * .18 + nearFinish * .18) * air, .77 + .31 * nearFinish, .15)
    applause((.23 * nearFinish + .33 * excitement * clamp(cheer - now)) * air, 1, .142)
    if (moving && now > nextYell && amount > 1.48 && s > 20 && state.speed > 2) {
      const n = Math.floor(rnd() * waves.voices.length)
      hit(crowdBus, waves.voices[n], now, (.057 + rnd() * .112) * excitement * air, .92 + .16 * rnd())
      if (rnd() < .17 + nearFinish * .28) hit(crowdBus, waves.whistle, now + .19, .041 * excitement, .91 + .2 * rnd())
      nextYell = now + (.84 + 1.3 * rnd()) * (1 - .74 * nearFinish)
    }
    const camera = chopper(time)
    const a = camera.x - x, b = camera.s - s
    const d = Math.hypot(a, b, camera.y - y) + .1
    follow(rotorBus.pan, .9 * (dx * a - ds * b) / d, .17)
    rotor(.083 * (1 - smooth(25, 132, d)) * air, 1 + .016 * Math.sin(now), .12)
  }

  function suspension(state, riding, ground, now) {
    const t = state.time ?? now, travel = state.compression || 0, load = state.preload || 0
    // Sample in race time so slow motion doesn't lose the rebound. Ignore
    // discontinuities from scrubbing, restarting or resuming the ride.
    const dt = t - sampled
    const rate = dt > .001 && dt < .14 ? (travel - compression) / dt : 0
    if (riding && load > .35 && lastPreload <= .35) {
      hit(hits, waves.valve, now, .29, .74)
      nextValve = now + .12
    } else if (riding && load > .83 && lastPreload <= .83) {
      hit(hits, waves.chain, now, .146, 1.32, -.12, .053)
    } else if (ground > 0 && now > nextValve) {
      if (rate > .65) {
        const force = smooth(.54, 1.83, rate)
        hit(hits, waves.valve, now, .13 + .19 * force, .94 - .28 * force)
        nextValve = now + .113
      } else if (rate < -.78 || (lastPreload > .35 && !load)) {
        const force = Math.max(lastPreload, smooth(.7, 2.1, -rate))
        hit(hits, waves.hiss, now, .11 + .125 * force, .61 + .21 * force, -.15)
        nextValve = now + .108
      }
    }
    lastPreload = load
    compression = travel
    sampled = riding ? t : -1
  }

  function airMoves(state, airborne, heading, focus, speed, now) {
    if (!airborne) {
      rush(0)
      pose = state.grounded === false && state.trickPhase > .16
      return
    }
    // A turn gives two soft pressure peaks, one at each side of the
    // helmet. Field angles work for both live motion and replay frames.
    const turn = Math.sin((state.yaw ?? heading) - heading)
    const flip = Math.sin((state.pitch || 0) - (state.bodyPitch ?? state.pitch ?? 0))
    const table = smooth(.48, 1.1, Math.abs(state.lean || 0))
    const phase = state.trickPhase || 0
    const bars = state.trick === 'barspin', whip = state.trick === 'tailwhip'
    const arc = bars || whip ? Math.sin(Math.PI * phase) : 0
    const pressure = .146 * Math.max(Math.abs(turn), Math.abs(flip), .65 * table) + arc * .115
    const side = (whip ? 1 : -1) * Math.sin(Math.PI * phase * 2)
    follow(airPan.pan, clamp(.84 * turn + .69 * arc * side, -.92, .92), .032)
    rush(pressure * focus * (.65 + .35 * speed), .83 + .33 * flip + (bars ? .41 : 0), .029)
    if (phase > .16 && !pose) {
      hit(hits, waves.hiss, now, .14, bars ? 1.21 : .69, -.37)
      if (bars || whip) hit(hits, waves.chain, now + .052, whip ? .25 : .17, whip ? .79 : 1.37, .41)
    }
    pose = phase > .16
  }

  function update(state = {}, dt, options = {}) {
    const now = ctx.currentTime
    const { screen = 'ride', volume = .8, music: enabled = true, camera = 'helmet' } = options
    const active = screen === 'ride' || screen === 'tutorial' || screen === 'replay'
    const muted = options.sound === false || !Number.isFinite(volume) || volume <= 0
    const musicOn = !muted && enabled
    if (now - lastUpdate < 1 / 45 && wasScreen === screen && wasVolume === volume &&
        wasMusic === musicOn) return
    if (screen !== wasScreen) changedAt = now
    if (state.time !== lastTime || screen !== wasScreen) lastMotion = now
    lastTime = state.time
    wasVolume = volume
    wasMusic = musicOn
    wasScreen = screen
    lastUpdate = now
    follow(master.gain, muted ? 0 : clamp(volume), muted ? .009 : .024)
    perform(now, musicOn)

    // The lesson stops the simulation at each prompt. Let the last small
    // impacts decay without running the tread under a stationary picture.
    const waiting = screen === 'tutorial' && now - lastMotion > .14
    const riding = active && !waiting && !state.crash && !state.finished
    const v = riding ? clamp(state.speed || 0, 0, 40) : 0
    const speed = clamp(v / 24), moving = smooth(.3, 4.5, v)
    const airborne = riding && state.grounded === false
    const air = airborne ? 1 - .86 * smooth(.045, .5, state.airTime || 0) : 1
    const ground = airborne ? 0 : moving
    const pause = screen === 'pause' || screen === 'settings' || waiting
    const results = screen === 'results' && !state.crash
    const worldVolume = riding ? 1 : results ? 1 - .72 * smooth(1, 5, now - changedAt) : pause ? .092 : .31
    follow(world.gain, worldVolume, .081)

    // Hearing follows the lens. From a fixed tripod the pitch of the
    // approaching bike rises and falls with its radial speed. The fan
    // groups stay by the camera when the rider flies past.
    const [tyre, breath, cutoff] = Object.hasOwn(perspective, camera) ? perspective[camera] : perspective.helmet
    const external = camera === 'track' || camera === 'drone'
    const listener = external && state.director || state
    const heading = state.heading ?? state.yaw ?? 0
    let yaw = camera === 'helmet' ? state.yaw || 0 : heading
    let distanceGain = 1, doppler = 1
    if (listener !== state) {
      const dx = state.x - listener.x, ds = state.s - listener.s
      yaw = Math.atan2(dx, ds)
      if (camera === 'track') {
        const range = Math.hypot(dx, ds, state.y - listener.y)
        distanceGain = 1 - .69 * smooth(10, 55, range)
        doppler = 1 - v * (dx * Math.sin(heading) + ds * Math.cos(heading)) / (343 * (range + .1))
      }
    }
    const focus = tyre * distanceGain
    follow(wheels.gain, focus, .072)
    follow(wheelTone.frequency, Math.min(trebleLimit, cutoff * (.6 + .4 * distanceGain)), .09)
    follow(hits.gain, pause ? .08 : Math.sqrt(focus), pause ? .026 : .06)
    const score = screen === 'replay' ? .7 : riding ? .49 + .13 * (1 - speed) : pause ? .29 : .78
    follow(music.gain, musicOn ? score * (now < duck ? .25 : .52 + .48 * air) : 0,
      !musicOn ? .023 : now < duck ? .047 : .18)
    audience(state, listener, yaw, riding, now, external ? .62 + .38 * air : air)

    const gust = 1 + .116 * Math.sin(now * 1.34) + .094 * Math.sin(now * 4.7) + .067 * Math.sin(now * 13.2)
    follow(airTone.frequency, 940 + 1130 * speed * air * breath, .11)
    wind((.052 + .353 * speed ** 1.51 * breath) * gust * air, .69 + .58 * speed * breath, .093)
    const plank = state.surface === 'wood'
    const rock = state.surface === 'rock'
    const rough = rock || state.surface === 'loose'
    const wheelRate = clamp(v / 12, .17, 2.42) * doppler
    const slide = clamp(state.skid || 0), frontSlip = clamp(state.frontSlide || 0)
    const drag = Math.max(slide, .93 * frontSlip) + .13 * Math.min(slide, frontSlip)
    const drive = clamp(state.pedal || 0)
    const scrub = Math.abs(state.steer || 0) * speed * .24
    const braking = Math.max(state.front || 0, .68 * (state.rear || 0))
    const roll = ground * (.096 + .217 * Math.sqrt(speed))
    dirt(roll * (plank ? .39 : 1), .57 + .39 * wheelRate)
    gravel(roll * (rock ? 1.57 : rough ? 1.14 : plank ? 0 : .118), .71 + .3 * wheelRate)
    planks(plank ? roll * 1.18 : 0, wheelRate)
    skid(ground * (.323 * drag + scrub * .61), .78 + .14 * wheelRate + .28 * frontSlip - .083 * slide)
    brake(ground * ((.068 + .029 * speed) * braking + .014 * drag), .78 + .21 * speed + .028 * Math.sin(now * 9))
    const hubRate = state.rearRoll == null ? wheelRate * (1 - slide) : doppler * state.rearRoll / 12
    hub(.223 * moving * (1 - .98 * drive) * (1 - slide) * air * air, clamp(hubRate, .12, 2.42))
    suspension(state, riding, ground, now)
    airMoves(state, airborne, heading, focus, speed, now)

    // A lever resets with a soft tap and stones strike the frame.
    // Large impacts come from fixed-step events below.
    if (ground > 0 && (rough || (v > 7 && !plank)) && nextStone < now) {
      const weight = roll * (rough ? 1 : .46)
      hit(hits, waves.chain, now, (.38 + .52 * rnd()) * weight, .75 + .42 * rnd(), rnd() - .5)
      hit(hits, waves.bump, now, (.53 + .29 * rnd()) * weight, 1 + .38 * rnd())
      nextStone = now + (rough ? .064 + rnd() * .16 : .43 + rnd() * .84)
    }
    if (ground > 0 && pedal !== (drive > .5)) hit(hits, waves.chain, now, .125, 1.32, .22, .085)
    if (lever && braking < .12) {
      if (ground > 0) hit(hits, waves.chain, now, .097, 1.54, -.23, .036)
      lever = false
    } else if (braking > .54) lever = true
    pedal = drive > .5
  }

  function play(event) {
    const now = ctx.currentTime
    const type = typeof event === 'string' ? event : event.type
    switch (type) {
      case 'jump':
        combo = 0
        hit(hits, waves.hiss, now, .22, .97)
        hit(hits, waves.chain, now + .032, .145, 1.11, -.15)
        break
      case 'land': {
        if (event.grade === 'crash') break
        const impact = clamp((event.impact ?? 6) / 12)
        const hard = event.grade === 'sketchy' || event.grade === 'heavy'
        const weight = .38 + impact * .91
        nextValve = now + .102
        hit(hits, waves.bump, now, weight, 1.19 - .41 * impact, -.085)
        hit(hits, waves.bump, now + (hard ? .078 : .046), .61 * weight, .79, .13)
        hit(hits, waves.hiss, now + .02, weight * .36, .62)
        hit(hits, waves.chain, now + .056, weight * (hard ? .72 : .39), .8 + rnd() * .22, .3)
        if (hard) {
          hit(hits, waves.chain, now + .19, .33, .86, -.43)
          duck = now + .18
          if (event.grade === 'sketchy') {
            // Sideways contact scrubs first one tyre, then the other.
            const side = event.yawError < 0 ? -.56 : .56
            hit(hits, waves.skid, now + .062, .31, .84, side, .162)
            hit(hits, waves.skid, now + .228, .23, 1.17, -side, .127)
          }
        } else if (event.air > .8) cheer = now + 1.4
        break
      }
      case 'crash':
        duck = now + 1.55
        hit(hits, waves.bump, now, 1.41, .81)
        hit(hits, waves.hiss, now, .87, .46)
        hit(hits, waves.chain, now + .029, .98, .73, .2)
        hit(hits, waves.gravel, now + .079, .47, .69, -.38, .264)
        for (let i = 0; i < 4; i++) {
          const at = now + .17 + i * .182 + rnd() * .06
          hit(hits, waves.bump, at, .79 - .17 * i, .68 + .55 * rnd(), -.39)
          hit(hits, waves.chain, at, .7 - .14 * i, .69 + .34 * rnd(), .53)
        }
        break
      case 'finish':
        duck = now + 1.26
        cheer = now + 2.5
        medalAt = now + .93 // Let the horn finish before the medal phrase.
        hit(arena, waves.horn, now, .64)
        for (let i = 0; i < 8; i++) {
          hit(arena, waves.voices[i], now + .12 + rnd() * 1.56, .14, .89 + .18 * rnd(), rnd() * 1.7 - .85)
        }
        hit(arena, waves.whistle, now + .84, .065, .98, -.67)
        break
      case 'trick':
        if (now > lastTrick + .19) hit(hits, waves.hiss, now, .116, 1.38, rnd() - .5)
        lastTrick = Math.max(now, lastTrick + .087)
        hit(hits, waves.bell, lastTrick, .084, chime[Math.min(combo++, 3)], .23)
        break
      case 'start':
      case 'retry':
        reset(now)
        nextYell = nextStone = duck = cheer = medalAt = 0
        sampled = lastTrick = -1
        combo = lastPreload = 0
        lever = pose = pedal = false
        nextValve = now + .08
        hit(sum, waves.chain, now, .23, 1.38)
        hit(sum, waves.bump, now + .036, .34, 1.17)
        break
      case 'medal':
        for (const [i, rate] of chime.entries()) hit(arena, waves.bell, Math.max(now, medalAt) + i * .125, .185, rate)
        break
      case 'select':
        hit(sum, waves.bell, now, .101, .8, 0, .118)
        hit(sum, waves.chain, now, .126, 1.13, .16, .094)
        break
      case 'click':
        hit(sum, waves.chain, now, .18, 1.37, 0, .05)
        break
    }
  }
  return { update, play }
}

export function createAudio() {
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext
  let ctx, engine, waves, notes, disabled = !Context
  let state, options
  function prepare(factory) {
    waves = makeWaves(factory)
    notes = instruments(factory)
  }
  // Precompute the bank during scene setup. Only the user's first gesture
  // requests an audio device. Older contexts can still allocate buffers then.
  if (!disabled && globalThis.AudioBuffer) {
    try {
      prepare({ createBuffer: (numberOfChannels, length, sampleRate) =>
        new AudioBuffer({ numberOfChannels, length, sampleRate }) })
    } catch { waves = notes = null }
  }
  function visibility() {
    if (document.hidden) ctx.suspend().catch(() => {})
    else unlock()
  }
  function close() {
    globalThis.document?.removeEventListener('visibilitychange', visibility)
    engine = state = options = waves = notes = null
    disabled = true
    if (ctx?.state !== 'closed') ctx?.close?.().catch(() => {})
    ctx = null
  }
  function unlock() {
    if (disabled) return
    try {
      if (!ctx) {
        ctx = new Context({ latencyHint: 'interactive' })
        if (!waves) prepare(ctx)
        engine = mixer(ctx, waves, notes)
        if (state) engine.update(state, 0, options)
        globalThis.document?.addEventListener('visibilitychange', visibility)
      }
      if (ctx.state !== 'running' && !globalThis.document?.hidden) ctx.resume().catch(() => {})
    } catch { close() }
  }
  function update(rider, dt, settings) {
    state = rider || {}
    options = settings
    engine?.update(state, dt, options)
  }
  return {
    unlock, update, close,
    play: event => engine?.play(event),
    get status() { return disabled ? 'unavailable' : ctx?.state || 'pending' }
  }
}
