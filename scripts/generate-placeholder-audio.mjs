#!/usr/bin/env node
/**
 * Synthesises the PLACEHOLDER background music: an original, royalty-free melody in Raga Mohanam
 * (S R2 G3 P D2) played on a veena-like plucked tone over a tanpura drone. Nothing is sampled
 * from existing recordings, so it is safe to ship until the family supplies a licensed track.
 *
 *   node scripts/generate-placeholder-audio.mjs [output.wav]
 *
 * Writes a seamlessly looping 16-bit mono WAV. Encode it to MP3/AAC for the web, e.g.
 *   ffmpeg -i mangala-vadyam-placeholder.wav -b:a 64k public/audio/mangala-vadyam-placeholder.mp3
 */
import { writeFileSync } from 'node:fs'

const SAMPLE_RATE = 44100
const TONIC = 293.66 // Sa = D4
const BPM = 76
const EIGHTH = 60 / BPM / 2

// Just-intonation ratios for Mohanam across three octaves.
const SWARAS = {
  'D,': 5 / 6, 'P,': 3 / 4,
  S: 1, R: 9 / 8, G: 5 / 4, P: 3 / 2, D: 5 / 3,
  "S'": 2, "R'": 9 / 4, "G'": 5 / 2,
}

// Original phrases, 16 eighth-note slots each. "-" sustains, "." rests.
const PHRASES = [
  'S . R G P - G R G P D P G - - .',
  "P D S' D P G R G P - D P G R S -",
  "G P D S' R' - S' D P D S' D P - - .",
  'G P G R S R G P G R S D, S - - -',
  'S R G P D - P G R G P D P - - .',
  "P D S' R' G' - R' S' D S' D P G - - .",
  "G P D S' R' - S' D P D S' D P - - .",
  'G P G R S R G P G R S D, S - - -',
]

const LOOP_SECONDS = PHRASES.length * 16 * EIGHTH
const TAIL_SECONDS = 5
const totalSamples = Math.ceil((LOOP_SECONDS + TAIL_SECONDS) * SAMPLE_RATE)
const loopSamples = Math.round(LOOP_SECONDS * SAMPLE_RATE)
const mix = new Float32Array(totalSamples)

// Deterministic pseudo-random numbers so every run produces the same file.
let seed = 20270226
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 2 ** 32
}

/** Veena-like pluck: additive harmonics where upper partials fade faster, plus a soft "jawari" buzz. */
function pluck(startSec, freq, durationSec, gain) {
  const start = Math.round(startSec * SAMPLE_RATE)
  const length = Math.round((durationSec + 1.8) * SAMPLE_RATE)
  for (let h = 1; h <= 12; h += 1) {
    const partial = freq * h * (1 + 0.0004 * h * h) // slight string stiffness
    if (partial > SAMPLE_RATE / 2.2) break
    const amp = gain / h ** 0.95
    const decay = 1.6 / (1 + 0.55 * h)
    const phase = random() * Math.PI * 2
    for (let i = 0; i < length && start + i < totalSamples; i += 1) {
      const t = i / SAMPLE_RATE
      const attack = Math.min(1, t / 0.004)
      const release = t > durationSec ? Math.exp(-(t - durationSec) * 6) : 1
      mix[start + i] += amp * attack * release * Math.exp(-t / decay) * Math.sin(2 * Math.PI * partial * t + phase)
    }
  }
}

/** Tanpura string: long sustain with slowly shimmering upper harmonics. */
function tanpura(startSec, freq, gain) {
  const start = Math.round(startSec * SAMPLE_RATE)
  const length = Math.round(5.5 * SAMPLE_RATE)
  for (let h = 1; h <= 10; h += 1) {
    const amp = gain / h ** 0.8
    const shimmer = 0.6 + random() * 1.2
    const phase = random() * Math.PI * 2
    for (let i = 0; i < length && start + i < totalSamples; i += 1) {
      const t = i / SAMPLE_RATE
      const env = Math.min(1, t / 0.02) * Math.exp(-t / 2.6)
      const buzz = 0.65 + 0.35 * Math.sin(2 * Math.PI * shimmer * t + h)
      mix[start + i] += amp * env * buzz * Math.sin(2 * Math.PI * freq * h * t + phase)
    }
  }
}

/** Soft mridangam "thom": a low, quickly falling bass tone. */
function thom(startSec, gain) {
  const start = Math.round(startSec * SAMPLE_RATE)
  const length = Math.round(0.6 * SAMPLE_RATE)
  let phase = 0
  for (let i = 0; i < length && start + i < totalSamples; i += 1) {
    const t = i / SAMPLE_RATE
    const freq = TONIC / 4 + 40 * Math.exp(-t * 30)
    phase += (2 * Math.PI * freq) / SAMPLE_RATE
    mix[start + i] += gain * Math.exp(-t * 7) * Math.sin(phase)
  }
}

// Melody
PHRASES.forEach((phrase, p) => {
  const slots = phrase.split(/\s+/)
  slots.forEach((slot, s) => {
    if (slot === '-' || slot === '.') return
    let length = 1
    while (slots[s + length] === '-') length += 1
    const start = (p * 16 + s) * EIGHTH
    pluck(start, TONIC * SWARAS[slot], length * EIGHTH, 0.22)
  })
})

// Tanpura cycle: Pa, Sa', Sa', Sa (lower), repeating through the loop.
const TANPURA_STEP = EIGHTH * 3
for (let t = 0, i = 0; t < LOOP_SECONDS; t += TANPURA_STEP, i += 1) {
  const note = [TONIC * 0.75, TONIC, TONIC, TONIC * 0.5][i % 4]
  tanpura(t, note / 2, 0.05)
}

// Gentle pulse on the first beat of every bar.
for (let t = 0; t < LOOP_SECONDS; t += EIGHTH * 8) thom(t, 0.18)

// Schroeder reverb for a warm hall ambience.
function reverb(input, wet = 0.22) {
  const combs = [1557, 1617, 1491, 1422].map((d) => ({ buf: new Float32Array(d), i: 0, fb: 0.82 }))
  const allpasses = [225, 556].map((d) => ({ buf: new Float32Array(d), i: 0 }))
  const out = new Float32Array(input.length)
  for (let n = 0; n < input.length; n += 1) {
    let acc = 0
    for (const c of combs) {
      const y = c.buf[c.i]
      c.buf[c.i] = input[n] + y * c.fb
      c.i = (c.i + 1) % c.buf.length
      acc += y
    }
    acc /= combs.length
    for (const a of allpasses) {
      const b = a.buf[a.i]
      const y = -acc * 0.5 + b
      a.buf[a.i] = acc + b * 0.5
      a.i = (a.i + 1) % a.buf.length
      acc = y
    }
    out[n] = input[n] * (1 - wet) + acc * wet * 2.2
  }
  return out
}

const wetMix = reverb(mix)

// Fold the tail back onto the start so the loop point is inaudible.
const loop = new Float32Array(loopSamples)
for (let i = 0; i < loopSamples; i += 1) loop[i] = wetMix[i]
for (let i = loopSamples; i < wetMix.length; i += 1) loop[i - loopSamples] += wetMix[i]

// Normalise to -1 dBFS.
const peak = loop.reduce((max, v) => Math.max(max, Math.abs(v)), 0)
const scale = (10 ** (-1 / 20)) / peak

const dataBytes = loopSamples * 2
const wav = Buffer.alloc(44 + dataBytes)
wav.write('RIFF', 0)
wav.writeUInt32LE(36 + dataBytes, 4)
wav.write('WAVE', 8)
wav.write('fmt ', 12)
wav.writeUInt32LE(16, 16)
wav.writeUInt16LE(1, 20) // PCM
wav.writeUInt16LE(1, 22) // mono
wav.writeUInt32LE(SAMPLE_RATE, 24)
wav.writeUInt32LE(SAMPLE_RATE * 2, 28)
wav.writeUInt16LE(2, 32)
wav.writeUInt16LE(16, 34)
wav.write('data', 36)
wav.writeUInt32LE(dataBytes, 40)
for (let i = 0; i < loopSamples; i += 1) {
  wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, loop[i] * scale)) * 32767), 44 + i * 2)
}

const output = process.argv[2] ?? 'mangala-vadyam-placeholder.wav'
writeFileSync(output, wav)
console.log(`Wrote ${output} (${LOOP_SECONDS.toFixed(1)}s loop, ${(wav.length / 1024).toFixed(0)} KiB)`)
