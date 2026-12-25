import { FILM } from '../components/hero/film'
import { audioContext } from './shutter'

/** Banda sonora de la apertura, sintetizada y programada completa contra el guion. Devuelve cómo cortarla. */
export function playFilmSound(): () => void {
  const ctx = audioContext()
  if (!ctx) return () => undefined
  const zero = ctx.currentTime + 0.02
  const master = ctx.createGain()
  master.gain.value = 0.9
  master.connect(ctx.destination)

  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

  /** Volumen que sube rápido y cae. */
  const envelope = (at: number, peak: number, attack: number, length: number) => {
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, zero + at)
    gain.gain.exponentialRampToValueAtTime(peak, zero + at + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, zero + at + length)
    gain.connect(master)
    return gain
  }
  const tone = (type: OscillatorType, from: number, to: number, at: number, peak: number, length: number, attack = 0.004) => {
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(from, zero + at)
    osc.frequency.exponentialRampToValueAtTime(to, zero + at + length)
    osc.connect(envelope(at, peak, attack, length))
    osc.start(zero + at)
    osc.stop(zero + at + length + 0.02)
  }
  const hiss = (filter: BiquadFilterType, from: number, to: number, at: number, peak: number, length: number, attack = 0.004) => {
    const source = ctx.createBufferSource()
    source.buffer = noise
    source.loop = true
    const shape = ctx.createBiquadFilter()
    shape.type = filter
    shape.frequency.setValueAtTime(from, zero + at)
    shape.frequency.exponentialRampToValueAtTime(to, zero + at + length)
    source.connect(shape).connect(envelope(at, peak, attack, length))
    source.start(zero + at, Math.random() * 0.8)
    source.stop(zero + at + length + 0.02)
  }

  // Tintineos del tubo que no prende: cristal, chispa y zumbido corto
  const tink = (at: number, power: number) => {
    tone('sine', 3400, 3250, at, 0.09 * power, 0.22)
    tone('sine', 5150, 5000, at + 0.012, 0.05 * power, 0.14)
    hiss('highpass', 4000, 5000, at, 0.16 * power, 0.04)
  }
  FILM.tries.forEach(([at, length, level]) => {
    tink(at, 0.6 + level)
    tone('sawtooth', 120, 118, at, 0.05, length + 0.12)
    tink(at + length + 0.09, 0.5)
  })
  tink(FILM.on, 1.4)
  tone('sawtooth', 100, 121, FILM.on, 0.08, 0.6, 0.05)
  for (const [frequency, level] of [[120, 0.02], [240, 0.014], [480, 0.006]]) {
    tone('sine', frequency, frequency, FILM.on, level, FILM.end - FILM.on + 0.4, 0.3)
  }

  // Bote de spray: se agita y luego ráfagas
  for (let i = 0; i < 4; i++) hiss('bandpass', 2300, 1900, FILM.on + 0.02 + i * 0.065, 0.2, 0.03)
  const [from, to] = FILM.paint
  for (let at = from + 0.1, i = 0; at < to - 0.2; i++) {
    const length = 0.26 + ((i * 7) % 5) * 0.045
    hiss('highpass', 2600 + ((i * 5) % 4) * 350, 3600, at, 0.075, length, 0.04)
    at += length + 0.05
  }

  // La estrella: aire, golpe grave y metal
  hiss('bandpass', 300, 2600, FILM.throw - 0.05, 0.22, FILM.slam - FILM.throw + 0.06, 0.42)
  tone('sine', 130, 34, FILM.slam, 0.75, 0.75)
  tone('triangle', 220, 60, FILM.slam, 0.3, 0.25)
  hiss('lowpass', 2400, 300, FILM.slam, 0.4, 0.22)
  for (const [ratio, level] of [[1, 0.05], [2.76, 0.04], [5.4, 0.025], [8.93, 0.012]]) {
    tone('sine', 415 * ratio, 413 * ratio, FILM.slam, level, 1.5)
  }
  tone('sawtooth', 90, 1400, FILM.screen[0], 0.035, 0.3)

  const release = setTimeout(() => master.disconnect(), (FILM.end + 2) * 1000)
  return () => {
    clearTimeout(release)
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.05)
    setTimeout(() => master.disconnect(), 400)
  }
}
