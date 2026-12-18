// Short, reusable excitations. There is no audio file or per-sample work in the game loop.
import { clamp, random, smooth } from '../math.js'

export const rate = 24000
export const turn = 2 * Math.PI

export function wave(ctx, duration, draw, stereo = false, loop = false) {
  const n = Math.round(rate * duration)
  const out = ctx.createBuffer(stereo ? 2 : 1, n, rate)
  const overlap = loop ? 640 : 0
  let peak = 1e-6
  for (let c = 0; c < out.numberOfChannels; c++) {
    const dst = out.getChannelData(c)
    const samples = loop ? new Float32Array(n + overlap) : dst
    draw(samples, c)
    if (loop) {
      dst.set(samples.subarray(0, n))
      for (let i = 0; i < overlap; i++) {
        dst[i] += (samples[n + i] - dst[i]) * (1 - i / overlap)
      }
    } else {
      for (let i = 0; i < 80; i++) dst[n - 1 - i] *= i / 80
    }
    for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(dst[i]))
  }
  for (let c = 0; c < out.numberOfChannels; c++) {
    const dst = out.getChannelData(c)
    for (let i = 0; i < n; i++) dst[i] *= .94 / peak
  }
  return out
}

// A small resonator with a zero at both ends of the spectrum.
export function band(hz, width) {
  const r = Math.exp(-Math.PI * width / rate)
  const a = 2 * r * Math.cos(turn * hz / rate)
  const b = r * r, c = (1 - b) * .5
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  return x => {
    const y = c * (x - x2) + a * y1 - b * y2
    x2 = x1
    x1 = x
    y2 = y1
    y1 = y
    return y
  }
}

// Damped mechanical modes, with an optional high initial pitch for soft impacts.
export function ring(dst, at, seconds, hz, gain, bend = 0) {
  let phi = 0
  const i0 = Math.floor(rate * at)
  const i1 = Math.min(dst.length, i0 + rate * seconds)
  const decay = Math.exp(-6 / (rate * seconds))
  for (let i = i0; i < i1; i++) {
    dst[i] += gain * Math.sin(phi)
    phi += (hz + bend) * (turn / rate)
    gain *= decay
    bend *= decay * decay
  }
}

export function puff(dst, rnd, at, seconds, hz, width, gain) {
  const f = band(hz, width)
  const i0 = Math.floor(rate * at)
  const i1 = Math.min(dst.length, i0 + rate * seconds)
  const decay = Math.exp(-5 / (rate * seconds))
  for (let i = i0; i < i1; i++) {
    dst[i] += gain * f(2 * rnd() - 1)
    gain *= decay
  }
}

function ground(ctx, rnd, gravel) {
  return wave(ctx, 3.6, dst => {
    const body = band(158, 138)
    const dirt = band(gravel ? 1600 : 680, gravel ? 1900 : 510)
    let pressure = .5, next = .5
    for (let i = 0; i < dst.length; i++) {
      if (i % 1290 === 0) next = .38 + .62 * rnd()
      pressure += (next - pressure) * .004
      const x = 2 * rnd() - 1
      // Changes in tread pressure ride on top of the continuous noise.
      const tread = 1 + .19 * Math.sin(turn * i / 102)
      dst[i] = pressure * (body(x) * 2 + dirt(x) * tread * .73 + .017 * x)
    }
    for (let i = 0; i < (gravel ? 650 : 150); i++) {
      const at = rnd() * 3.63
      const loud = rnd() ** 4
      if (gravel) {
        puff(dst, rnd, at, .022, 1300 + 1900 * rnd(), 1820, loud)
        ring(dst, at, .018, 270 + 510 * rnd(), .20 * loud, 400)
      } else {
        puff(dst, rnd, at, .061, 270, 140, loud)
      }
    }
  }, true, true)
}

function crowdVoice(ctx, rnd, index) {
  // Duration, pitch, the first three vowel formants, and the pitch contour.
  // Each person has their own length and timing for the rising/falling shout.
  const [duration, freq, a, b, c, peak, rise, drop] = [
    [.64, 186, 690, 1580, 2350, .11, .42, .36],
    [.88, 292, 810, 1310, 2820, .21, .59, .31],
    [1.31, 263, 412, 871, 2485, .33, .71, .59],
    [.49, 334, 574, 1860, 3150, .16, .46, .49],
    [1.13, 218, 783, 1350, 2580, .09, .26, .23],
    [.71, 300, 760, 1610, 2960, .08, .53, .38],
    [.69, 206, 483, 992, 2350, .31, .34, .44],
    [1.43, 361, 540, 984, 2760, .24, .54, .71],
  ][index]
  return wave(ctx, duration, dst => {
    const f1 = band(a, 131), f2 = band(b, 181), f3 = band(c, 321)
    const close = band(.73 * a, 109)
    let phase = 0, fall = 0, jitter = 0
    for (let i = 0; i < dst.length; i++) {
      const t = i / dst.length
      const fade = smooth(peak + .13, 1, t)
      const env = smooth(0, .061, t) * (1 - fade ** 2)
      jitter += .011 * (rnd() - .5) - .009 * jitter
      const pitch = freq * (.91 + rise * smooth(0, peak, t) - drop * fade
        + .023 * Math.sin(t * (24 + index)) + jitter)
      phase = (phase + pitch / rate) % 1
      fall += .2 * ((phase < .37 ? phase * (1 - phase / .37) * 12 : 0) - fall)
      const x = fall + .19 * (rnd() - .5)
      dst[i] = env * ((1 - fade) * f1(x) + fade * close(x) + .72 * f2(x) + .38 * f3(x))
    }
  })
}

function horn(ctx) {
  // Two independently starting and detuning reeds.
  return wave(ctx, 1.1, dst => {
    for (const [base, at] of [[347, 0], [435, .041]]) {
      let phase = 0
      for (let i = Math.floor(at * rate); i < dst.length; i++) {
        const t = i / rate - at
        const attack = clamp(t * 24)
        const release = clamp((t - .61) * 3)
        const f = base * (.91 + .09 * attack - .052 * release + .002 * Math.sin(t * 39))
        phase += turn * f / rate
        dst[i] += attack * (1 - release) ** 2 * (
          Math.sin(phase) + .68 * Math.sin(phase * 2) + .44 * Math.sin(phase * 3)
          + .28 * Math.sin(phase * 4) - .14 * Math.sin(phase * 6))
      }
    }
  })
}

// Air across the helmet and sleeves. The mixer moves this mono layer
// across the field as the rider turns broadside to the flow.
function slipstream(ctx) {
  const rnd = random(80147)
  return wave(ctx, 1.72, dst => {
    const body = band(330, 284), fabric = band(952, 779), air = band(2430, 1830)
    let flutter = 0
    for (let i = 0; i < dst.length; i++) {
      const noise = 2 * rnd() - 1
      flutter += .004 * (noise - flutter)
      dst[i] = 1.8 * body(noise) + (1 + 3.4 * flutter) * fabric(noise) + .35 * air(noise)
    }
  }, false, true)
}

// Low, short spring knock followed by the rush through the damper valve.
// The high end closes up as the fork slows near the end of its travel.
function valve(ctx) {
  const rnd = random(9234)
  return wave(ctx, .27, dst => {
    const pressure = band(564, 377), rush = band(1435, 885), edge = band(2700, 1480)
    for (let i = 0; i < dst.length; i++) {
      const t = i / rate, x = rnd() * 2 - 1
      const env = smooth(0, .021, t) * Math.exp(-14 * t)
      dst[i] = env * (pressure(x) * 2.4 + rush(x) + edge(x) * Math.exp(-26 * t))
    }
    ring(dst, 0, .114, 112, .19, 89)
    ring(dst, .006, .071, 341, .084, 46)
  })
}

export function makeWaves(ctx) {
  const rnd = random(19007)
  const wind = wave(ctx, 4.3, dst => {
    const gust = band(97, 104), rumble = band(380, 300), air = band(1870, 1470)
    for (let i = 0; i < dst.length; i++) {
      const x = rnd() * 2 - 1
      dst[i] = gust(x) * 3.1 + rumble(x) * .99 + air(x) * .26 + x * .019
    }
  }, true, true)
  const dirt = ground(ctx, rnd, false)
  const gravel = ground(ctx, rnd, true)
  const planks = wave(ctx, 1.5, dst => {
    // Wheelbase offset splits the front and rear board strikes.
    for (let i = 0; i < 96; i++) {
      const at = i / 60 + rnd() * .0007
      const hit = .14 + .86 * rnd()
      ring(dst, at, .094, 98 + 30 * rnd(), hit, 70)
      ring(dst, at + .008, .053, 244 + 80 * rnd(), hit * .56, 73)
      puff(dst, rnd, at, .035, 1190, 1150, hit * .52)
    }
  }, false, true)
  const hub = wave(ctx, 1.5, dst => {
    // At 12 m/s the wheel does about 5.3 turns a second. 27 teeth per turn.
    for (let i = 0; i < 224; i++) {
      const at = (i + rnd() * .019) / 144
      const v = (.7 + rnd() * .3) * (.83 + .17 * Math.cos(turn * i / 27))
      ring(dst, at, .013, 1115, v * .49)
      ring(dst, at, .004, 2200, v)
      ring(dst, at, .009, 3671, v * .41)
      puff(dst, rnd, at, .0053, 3050, 3400, v * 1.3)
    }
  }, false, true)
  const skid = wave(ctx, 1.82, dst => {
    const grit = band(1440, 1530), low = band(535, 350)
    for (let i = 0; i < dst.length; i++) {
      const x = rnd() * 2 - 1
      dst[i] = (grit(x) * .69 + low(x)) * (.86 + .14 * Math.sin(i * .011))
    }
  }, false, true)
  const brake = wave(ctx, 1.96, dst => {
    let p = 0
    const rub = band(1540, 128)
    for (let i = 0; i < dst.length; i++) {
      const t = turn * i / rate
      p += (1490 + 34 * Math.sin(7.2 * t) + 25 * rnd()) * turn / rate
      const pulse = .53 + .25 * Math.cos(3.8 * t) + .22 * Math.sin(1.1 * t)
      dst[i] = rub(rnd() * 2 - 1) + pulse * (.5 * Math.sin(p) + .2 * Math.sin(2.03 * p))
    }
  }, false, true)
  const hiss = wave(ctx, .31, dst => {
    puff(dst, rnd, 0, .24, 2100, 1090, 1)
    puff(dst, rnd, 0, .3, 450, 290, .93)
  })
  const bump = wave(ctx, .42, dst => {
    puff(dst, rnd, 0, .12, 497, 781, 1.4)
    puff(dst, rnd, 0, .31, 147, 109, 2)
    ring(dst, 0, .38, 63, 1, 121)
    ring(dst, .003, .21, 133, .42, 74)
  })
  const chain = wave(ctx, .42, dst => {
    for (let i = 0; i < 8; i++) {
      const at = i * .023 + .022 * rnd()
      const v = (1 - i / 9) * (.46 + .54 * rnd())
      ring(dst, at, .087, 590 + 180 * rnd(), .6 * v)
      ring(dst, at, .025, 2600 + 710 * rnd(), .5 * v)
      puff(dst, rnd, at, .05, 2870, 3420, v * 1.8)
    }
  })
  const bell = wave(ctx, 1.1, dst => {
    ring(dst, 0, 1.1, 733, .89)
    ring(dst, 0, .63, 1468, .51)
    ring(dst, 0, .18, 3108, .38)
    ring(dst, .001, .092, 238, .45, 292)
  })
  const voices = Array.from({ length: 8 }, (_, i) => crowdVoice(ctx, rnd, i))
  const crowd = wave(ctx, 4.9, dst => {
    const mass = band(461, 310), high = band(1220, 800), edge = band(2320, 1370)
    for (let i = 0; i < dst.length; i++) {
      const x = rnd() * 2 - 1
      dst[i] = mass(x) + .5 * high(x) + .15 * edge(x)
    }
    for (let i = 0; i < 64; i++) {
      const voice = voices[i % 8].getChannelData(0)
      const offset = Math.floor(rnd() * dst.length)
      const gain = .024 + .06 * rnd()
      for (let j = 0; j < voice.length; j++) dst[(offset + j) % dst.length] += voice[j] * gain
    }
  }, true, true)
  const applause = wave(ctx, 3.29, dst => {
    for (let fan = 0; fan < 17; fan++) {
      const period = .29 + .18 * rnd()
      const level = .24 + .76 * rnd()
      for (let at = rnd() * period; at < 3.32; at += period + .054 * (rnd() - .5)) {
        const v = level * (.68 + .32 * rnd())
        puff(dst, rnd, at, .084, 1524, 2370, v)
        puff(dst, rnd, at + .009, .054, 2130, 3250, v * .83)
        ring(dst, at, .05, 670 + 240 * rnd(), v * .37, 390)
      }
    }
  }, true, true)
  const whistle = wave(ctx, .87, dst => {
    let p = 0
    for (let i = 0; i < dst.length; i++) {
      const t = i / rate
      p += turn / rate * (1620 + 580 * Math.sin(4.5 * t) + 16 * rnd())
      dst[i] = Math.sin(turn * t / 1.74) * (.72 + .28 * Math.sin(146 * t)) * Math.sin(p)
    }
  })
  const rotor = wave(ctx, 2, dst => {
    const blade = band(138, 205)
    for (let i = 0; i < dst.length; i++) {
      const p = turn * i / rate
      const pulse = (.5 + .5 * Math.cos(p * 19)) ** 2
      dst[i] = blade(2 * rnd() - 1) * (.69 + pulse)
        + Math.sin(76 * p) * .14 * pulse + .028 * Math.sin(514 * p)
    }
  }, false, true)
  return { wind, dirt, gravel, planks, hub, skid, brake, hiss, bump, chain, bell,
    slipstream: slipstream(ctx), valve: valve(ctx),
    voices, crowd, applause, whistle, rotor, horn: horn(ctx) }
}
