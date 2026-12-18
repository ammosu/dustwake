import { random, smooth } from '../math.js'
import { wave, turn, rate, band, ring, puff } from './waves.js'

// An original, slow 96 bpm instrumental in D minor. Synthesize instruments
// once, then schedule the performance against the audio clock.
export function instruments(ctx) {
  const rnd = random(17171)
  const bass = wave(ctx, 1.8, dst => {
    ring(dst, 0, 1.65, 73.42, 1, 2.1)
    ring(dst, 0, .73, 146.9, .41, 4)
    ring(dst, 0, .36, 220.8, .26, 5.3)
    puff(dst, rnd, 0, .031, 639, 270, .43)
  })
  const string = wave(ctx, 2.8, dst => {
    // Slightly stretched harmonics, a detuned double and pick noise.
    for (let h = 1; h <= 10; h++) {
      const freq = 293.665 * h * (1 + h * h * .000084)
      const amp = Math.sin(.69 * h) / h
      ring(dst, 0, 2.75 / h ** .49, freq, amp, 1.6 * h)
      if (h <= 4) ring(dst, .016, 2.63 / h ** .52, freq * .9961, amp * .57)
    }
    puff(dst, rnd, 0, .056, 2500, 1710, .21)
  })
  const slide = wave(ctx, 3.6, dst => {
    let phase = 0
    for (let i = 0; i < dst.length; i++) {
      const t = i / rate
      const vibrato = Math.sin(t * 30) * .005 * smooth(.22, .67, t)
      const f = 293.665 * (.89 + .11 * smooth(.013, .24, t) + vibrato)
      phase += f * turn / rate
      const decay = Math.exp(-1.64 * t)
      dst[i] = decay * smooth(0, .042, t) * (Math.sin(phase) + .63 * Math.sin(phase * 2)
        + .44 * Math.sin(phase * 3) + decay * .52 * Math.sin(phase * 5.007))
    }
  })
  const swells = wave(ctx, 4.25, (dst, c) => {
    const breath = band(815, 795)
    const freq = c ? 293.05 : 294.18
    let p = 0
    for (let i = 0; i < dst.length; i++) {
      const t = i / rate
      const env = Math.sin(Math.PI * i / dst.length) ** 1.45
      p += (freq + .79 * Math.sin(t * 12.1 + c)) * turn / rate
      dst[i] = env * (.72 * Math.sin(p) + .28 * Math.sin(2 * p)
        + .1 * Math.sin(3 * p) + .25 * breath(rnd() * 2 - 1))
    }
  }, true)
  const kick = wave(ctx, .55, dst => {
    ring(dst, 0, .52, 49, 1, 91)
    ring(dst, 0, .095, 120, .42, 120)
    puff(dst, rnd, 0, .039, 875, 1430, .75)
  })
  const rim = wave(ctx, .32, dst => {
    ring(dst, 0, .16, 209, .44, 24)
    ring(dst, .002, .065, 427, .72)
    puff(dst, rnd, .003, .14, 2765, 4000, 1)
    puff(dst, rnd, .016, .26, 1700, 1130, .72)
  })
  const seed = wave(ctx, .16, dst => {
    for (let i = 0; i < 14; i++) {
      puff(dst, rnd, i * .0021, .073, 3200 + 3900 * rnd(), 2000, rnd())
    }
  })
  const drum = wave(ctx, .69, dst => {
    ring(dst, 0, .63, 108, 1, 41)
    ring(dst, .003, .29, 174, .59, 12.7)
    ring(dst, .001, .22, 234, .32, 26)
    puff(dst, rnd, 0, .079, 625, 660, .82)
    puff(dst, rnd, .008, .03, 2700, 1700, .45)
  })
  return { kick, rim, seed, drum, bass, string, slide, swells }
}

// A chord index ties each bass note, group of sustained notes and both
// halves of a call and response to the same harmony. Numbers are semitones
// from D. The object keys mark sixteenths within a bar.
const roots = [0, -2, -4, -5, 0, 3, 5, -5]
const voicings = [[3,7,14], [2,7,10], [0,5,10], [-2,2,7], [3,7,12], [0,5,7], [3,7,10], [-2,2,7]]
const phrases = [
  { 0:12, 3:7, 6:5, 10:3, 14:5 },
  { 1:7, 6:10, 9:7, 12:5 },
  { 0:3, 4:0, 7:5, 11:7, 14:5 },
  { 2:2, 5:0, 8:-2 },
  { 0:0, 6:3, 10:7, 13:12 },
  { 1:10, 4:7, 6:5, 11:12 },
  { 0:15, 3:12, 7:10, 12:7 },
  { 0:5, 5:2, 8:0, 14:7, 15:10 }
]
const answers = [
  { 1:7, 5:12, 7:15, 11:14, 14:12 },
  { 2:10, 6:7, 8:5, 12:2 },
  { 0:0, 4:3, 7:5, 14:8 },
  { 0:7, 8:2, 11:0 },
  { 0:3, 3:0, 7:-5, 10:0 },
  { 1:3, 6:7, 10:10, 13:7 },
  { 0:5, 5:3, 9:0, 14:7 },
  { 2:2, 5:5, 8:7, 14:12 }
]
const progressions = [
  [0,1,2,3,4,5,6,7], [2,5,1,3,2,5,6,1],
  [6,2,4,4,6,1,2,7], [4,4,2,1,6,2,3,7]
]
// Eight minutes, including breathing room for the mountain. Leave the
// clock running between attempts so each start gets its own accompaniment.
const form = [
  [0,'build','call'], [0,'pulse','call'], [1,'drive','answer'], [2,'open','slide'],
  [2,'drum','pick'], [1,'pulse','answer'], [0,'drive','call'], [3,'quiet','pick'],
  [3,'open','answer'], [2,'pulse','pick'], [1,'drive','call'], [1,'drum','slide'],
  [2,'quiet','slide'], [0,'drum','answer'], [3,'drive','pick'], [0,'open','call'],
  [1,'build','pick'], [3,'pulse','answer'], [2,'drive','call'], [0,'quiet','answer'],
  [2,'open','pick'], [3,'drum','call'], [0,'drive','answer'], [3,'open','slide']
]
const pitch = steps => 2 ** (steps / 12)

export function sequencer(sound, music, delay, hit) {
  const rnd = random(22260)
  const tick = 60 / 96 / 4
  let step = 0, next = 0
  function schedule(time) {
    const n = step % 16
    const bar = Math.floor(step / 16) % 8
    const [sequence, beat, tune] = form[Math.floor(step / 128) % form.length]
    const chord = progressions[sequence][bar]
    const notes = voicings[chord]
    const quiet = beat === 'quiet'
    const sparse = quiet || beat === 'open'
    const build = beat === 'build' && bar < 4
    const hand = beat === 'drum', drive = beat === 'drive'
    const at = time + (n % 2 ? .018 : 0)
    if (n === 0) {
      for (const note of notes) hit(music, sound.swells, at, quiet ? .108 : .091, pitch(note))
    }
    if (hand && (n === 0 || n === 6 || n === 11 || (n === 14 && bar % 2))) {
      hit(delay, sound.drum, at, n === 0 ? .34 : .2, n < 10 ? .89 : 1.23, n === 6 ? -.24 : .18)
    } else if (!sparse && !hand && (n === 0 || n === 10 || (n === 6 && bar % 2))) {
      hit(music, sound.kick, at, n === 0 ? .49 : .36)
    }
    if (!sparse && !hand && (n === 4 || n === 12) && (!build || n === 12)) {
      hit(delay, sound.rim, at + .008, .206, .98 + rnd() * .05, -.1)
    }
    if ((!sparse && !build && !hand && n % 2 === 0) || (!quiet && n % 4 === 2) || (drive && n === 15)) {
      const pan = n % 4 === 2 ? .4 : -.28
      hit(music, sound.seed, at + rnd() * .009, (.043 + .042 * rnd()) * (n % 4 ? 1.4 : 1),
        .84 + .15 * rnd(), pan)
    }
    if (n === 0 || (!sparse && (n === 7 || n === 10 || (!hand && !build && n === 14)))) {
      const note = roots[chord] + (n === 7 ? 12 : n === 14 ? 7 : 0)
      hit(music, sound.bass, at, n === 0 && !quiet ? .36 : .24, pitch(note), 0, (n === 0 ? 6 : 2) * tick)
    }
    if (tune === 'call' || tune === 'answer') {
      const lead = (tune === 'call' ? phrases : answers)[chord][n]
      if (lead !== undefined && (!sparse || n < 5) && (!build || n < 8)) {
        hit(delay, sound.string, at, .18 + .059 * rnd(), pitch(lead), tune === 'call' ? -.17 : .27)
      }
    }
    if (tune === 'pick' && n % 4 === 1) {
      const note = notes[(n >> 2) % 3]
      hit(delay, sound.string, at, .16, pitch(note - (n === 1 ? 12 : 0)), n < 8 ? -.36 : .39)
    } else if (drive && n % 4 === 3) {
      const note = notes[(n >> 2) % 3]
      hit(delay, sound.string, at, .108, pitch(note - 12), .46, tick * 1.36)
    }
    if (tune === 'slide' && n === 2 && bar % 2 === 0) {
      hit(delay, sound.slide, at, .165, pitch(notes[bar % 3]), -.29)
    } else if (n === 8 && bar % 4 === 3 && !quiet) {
      hit(delay, sound.slide, at, .179, pitch(notes[bar === 7 ? 2 : 1]), .33)
    }
  }
  return (now, enabled) => {
    if (!enabled) return
    if (next < now) next = now + .018
    while (next < now + .18) {
      schedule(next)
      next += tick
      step++
    }
  }
}
