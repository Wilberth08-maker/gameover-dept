import { METAL_RATE, strikeMetal, type Metal } from './metal'
import { audioContext } from './shutter'

const WIRE: Metal = { seed: 5, seconds: 0.2, modes: 34, low: 1700, high: 9500, body: 4200, dark: 0.5, ring: 0.1, contact: 0.0005, grit: 1.4, hits: [[0, 1]] }
/** Gancho que roza el tubo al pasar una prenda. */
const TICK = WIRE
/** Gancho que se zafa: roce y salto. */
const UNHOOK: Metal = { ...WIRE, seed: 11, seconds: 0.5, body: 3200, ring: 0.26, hits: [[0, 0.4], [0.035, 0.3], [0.09, 1], [0.12, 0.35]] }
/** Gancho que cae otra vez en el tubo. */
const HANG: Metal = { ...WIRE, seed: 23, seconds: 0.5, low: 1100, body: 2400, ring: 0.3, hits: [[0, 1], [0.06, 0.45], [0.1, 0.2]] }

const buffers = new Map<Metal, AudioBuffer>()

function play(piece: Metal, volume: number) {
  try {
    const ctx = audioContext()
    // Sin un toque previo el navegador lo tiene en pausa: no se acumulan sonidos atrasados
    if (!ctx || ctx.state !== 'running') return
    let buffer = buffers.get(piece)
    if (!buffer) {
      const samples = strikeMetal(METAL_RATE, piece)
      buffer = ctx.createBuffer(1, samples.length, METAL_RATE)
      buffer.copyToChannel(samples, 0)
      buffers.set(piece, buffer)
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = 0.94 + Math.random() * 0.12
    const gain = ctx.createGain()
    gain.gain.value = volume
    source.connect(gain).connect(ctx.destination)
    source.start()
  } catch {
    // Audio no disponible: el rack funciona igual.
  }
}

let lastTick = 0
/** `speed` en px/s: más rápido, más fuerte. Máximo unos 16 roces por segundo. */
export function playTick(speed: number) {
  const now = performance.now()
  if (now - lastTick < 60) return
  lastTick = now
  play(TICK, 0.05 + Math.min(Math.abs(speed) / 2500, 1) * 0.13)
}
export const playUnhook = () => play(UNHOOK, 0.3)
export const playHang = () => play(HANG, 0.26)
