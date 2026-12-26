/** Sonido del tráiler, sintetizado con los instrumentos ya aprobados de la web. Sin música: se agrega en Instagram. */
import { filmKit } from '../src/lib/filmSound'
import { METAL_RATE, strikeMetal, type Metal } from '../src/lib/metal'
import { CLOSING, CUES, DURATION, SHOTS } from './script'

const RATE = 48000
const WIRE: Metal = { seed: 5, seconds: 0.2, modes: 34, low: 1700, high: 9500, body: 4200, dark: 0.5, ring: 0.1, contact: 0.0005, grit: 1.4, hits: [[0, 1]] }
const UNHOOK: Metal = { ...WIRE, seed: 11, seconds: 0.5, body: 3200, ring: 0.26, hits: [[0, 0.4], [0.035, 0.3], [0.09, 1], [0.12, 0.35]] }

export async function renderScore(): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, DURATION * RATE, RATE)
  const master = ctx.createGain()
  master.gain.value = 0.8
  const glue = ctx.createDynamicsCompressor()
  glue.threshold.value = -14
  glue.ratio.value = 3
  master.connect(glue).connect(ctx.destination)
  const { tone, tink, spray, slam, shake } = filmKit(ctx, master, 0)

  const wires = new Map<Metal, AudioBuffer>()
  const wire = (at: number, volume: number, pitch = 1, piece = WIRE) => {
    let buffer = wires.get(piece)
    if (!buffer) {
      const samples = strikeMetal(METAL_RATE, piece)
      buffer = ctx.createBuffer(1, samples.length, METAL_RATE)
      buffer.copyToChannel(samples, 0)
      wires.set(piece, buffer)
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = pitch
    const gain = ctx.createGain()
    gain.gain.value = volume
    source.connect(gain).connect(master)
    source.start(at)
  }
  const noise = ctx.createBuffer(1, RATE * 2, RATE)
  noise.getChannelData(0).forEach((_, i, data) => (data[i] = Math.random() * 2 - 1))
  const air = (at: number, length: number, from: number, to: number, volume: number, peak = 0.6) => {
    const source = ctx.createBufferSource()
    source.buffer = noise
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.Q.value = 0.8
    band.frequency.setValueAtTime(from, at)
    band.frequency.exponentialRampToValueAtTime(to, at + length)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(volume, at + length * peak)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
    source.connect(band).connect(gain).connect(master)
    source.start(at)
    source.stop(at + length)
  }
  const shutter = (at: number, volume = 0.5) => {
    air(at, 0.04, 2600, 2400, volume, 0.05)
    air(at + 0.065, 0.04, 1500, 1400, volume * 0.7, 0.05)
  }
  const thump = (at: number, volume = 0.5) => tone('sine', 105, 42, at, volume, 0.3, 0.003)
  const tap = (at: number) => wire(at, 0.16, 1.5)

  // Zumbido del neón: une todo, se apaga con el apagón
  const hum = ctx.createGain()
  hum.gain.setValueAtTime(0, 0)
  hum.gain.setTargetAtTime(1, CUES.on, 0.05)
  hum.gain.setTargetAtTime(0, CUES.dark, 0.02)
  hum.gain.setTargetAtTime(1, 18, 0.03)
  hum.gain.setTargetAtTime(0, 21.7, 0.08)
  hum.connect(master)
  for (const [frequency, level] of [[120, 0.022], [240, 0.014], [480, 0.006]]) {
    const osc = ctx.createOscillator()
    osc.frequency.value = frequency
    const gain = ctx.createGain()
    gain.gain.value = level
    osc.connect(gain).connect(hum)
    osc.start()
  }

  // 0-3: entra el teléfono, prende el neón, spray y estrella
  air(0.05, 1.15, 260, 1500, 0.32, 0.7)
  CUES.tries.forEach((at) => tink(at, 1))
  tink(CUES.on, 1.5)
  thump(CUES.on, 0.55)
  spray(CUES.paint[0], CUES.paint[1])
  slam(CUES.slam)
  // 3-5.5: el espejo
  tap(CUES.tap)
  tone('sawtooth', 1500, 70, CUES.tap + 0.02, 0.09, 0.5)
  air(3.6, 1.6, 180, 900, 0.3, 0.75)
  shutter(CUES.room)

  for (const { from } of SHOTS.slice(2)) if (from !== 12) {
    shutter(from, 0.45)
    thump(from, 0.5)
  }
  tap(CUES.beard)
  air(CUES.beard + 0.05, 0.7, 300, 700, 0.12)
  // 8-12: ganchos al pasar, se zafa y gira
  CUES.swipes.forEach((at) => {
    for (let i = 0; i < 6; i++) wire(at + 0.06 + i * 0.075 + i * i * 0.006, 0.26 - i * 0.02, 0.92 + ((i * 7) % 5) * 0.04)
  })
  wire(CUES.unhook, 0.5, 1, UNHOOK)
  air(CUES.unhook + 0.1, 0.6, 400, 1100, 0.14)
  air(CUES.turn, 0.6, 350, 1400, 0.24)
  // 12-15: el ticket sale de la impresora a tirones
  tap(CUES.ask)
  for (let i = 0; i < 9; i++) air(CUES.ask + 0.06 + i * 0.083, 0.07, 3300, 2500, 0.2, 0.2)
  tap(CUES.send)
  // 15-19: cierre, talla, apagón y cuenta
  for (let i = 0; i < 26; i++) wire(15.06 + i * 0.034, 0.09 + (i % 3) * 0.02, 1.45 + i * 0.012)
  tap(16.09)
  tap(16.51)
  ;[17.08, 17.17, 17.27].forEach((at) => tink(at, 0.8))
  tone('sawtooth', 420, 38, CUES.dark, 0.16, 0.5)
  tone('square', 523, 523, CUES.zero, 0.05, 0.12)
  tone('square', 262, 130, CUES.over, 0.07, 0.3)
  // Cierre
  shake(19.1)
  air(19.35, 0.75, 250, 1700, 0.34, 0.85)
  slam(CUES.star)
  thump(CUES.star, 0.8)
  thump(CLOSING.name + 0.05, 0.45)
  tink(CLOSING.link, 1.2)

  const score = await ctx.startRendering()
  // Sube lo quedito y redondea los golpes: en la bocina de un celular se perdían los ganchos y el ticket
  const channels = [score.getChannelData(0), score.getChannelData(1)]
  let top = 1e-4
  for (const data of channels) for (const v of data) top = Math.max(top, Math.abs(v))
  for (const data of channels) for (let i = 0; i < data.length; i++) data[i] = (0.7 * Math.tanh((data[i] / top) * 3)) / Math.tanh(3)
  return score
}
