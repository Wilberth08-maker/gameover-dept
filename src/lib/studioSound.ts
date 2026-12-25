import { audioContext } from './shutter'

/** Apagado de televisor: zumbido que cae y un chasquido. Llamar desde un toque. */
export function playCrtOff() {
  const ctx = audioContext()
  if (!ctx) return
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(1500, now)
  osc.frequency.exponentialRampToValueAtTime(70, now + 0.4)
  gain.gain.setValueAtTime(0.09, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5)
  osc.connect(gain).connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.52)
}

/** Zumbido leve de tubo de neón. Devuelve la función que lo apaga. */
export function startNeonHum(): () => void {
  const ctx = audioContext()
  if (!ctx) return () => undefined
  const out = ctx.createGain()
  out.gain.setValueAtTime(0, ctx.currentTime)
  out.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.5)
  out.connect(ctx.destination)
  // Con armónicos: la bocina de un celular casi no reproduce los 120 Hz
  const voices = [[120, 0.016], [240, 0.011], [480, 0.005], [961, 0.0018]].map(([frequency, level]) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = frequency
    gain.gain.value = level
    osc.connect(gain).connect(out)
    osc.start()
    return osc
  })
  return () => {
    const now = ctx.currentTime
    out.gain.cancelScheduledValues(now)
    out.gain.setTargetAtTime(0, now, 0.12)
    voices.forEach((osc) => osc.stop(now + 0.7))
    setTimeout(() => out.disconnect(), 900)
  }
}
