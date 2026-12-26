import { audioContext } from './shutter'

/** Igual que `print` en index.css: el papel sale en 9 tirones durante 0.75 s. */
const PULLS = 9
const LENGTH = 0.75

/** Impresora del ticket: un tirón de papel por cada paso de la animación. Llamar desde un toque. */
export function playPrint() {
  // Con movimiento reducido el papel aparece completo: no hay nada que acompañar
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  try {
    const ctx = audioContext()
    if (!ctx) return
    const start = ctx.currentTime + 0.02
    const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * LENGTH), ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const source = ctx.createBufferSource()
    source.buffer = noise
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.Q.value = 0.8
    band.frequency.value = 3300
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, start)
    for (let i = 0; i < PULLS; i++) {
      const at = start + (i * LENGTH) / PULLS
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(0.24, at + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.065)
    }
    source.connect(band).connect(gain).connect(ctx.destination)
    source.start(start)
  } catch {
    // Audio no disponible: el ticket sale igual.
  }
}
