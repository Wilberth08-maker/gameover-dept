/** Clic de obturador sintetizado: dos golpes de ruido, sin descargar archivos de audio. */
let ctx: AudioContext | null = null

/** Contexto compartido por todos los sonidos; null si el navegador no lo permite. */
export function audioContext(): AudioContext | null {
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
  } catch {
    ctx = null
  }
  return ctx
}

function hit(at: number, freq: number, gain: number) {
  if (!ctx) return
  const length = Math.floor(ctx.sampleRate * 0.035)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 5

  const source = ctx.createBufferSource()
  source.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = freq
  const volume = ctx.createGain()
  volume.gain.value = gain
  source.connect(filter).connect(volume).connect(ctx.destination)
  source.start(at)
}

/** Llamar solo desde un toque: los navegadores bloquean el audio sin interacción. */
export function playShutter() {
  try {
    if (!audioContext() || !ctx) return
    hit(ctx.currentTime, 2600, 0.5)
    hit(ctx.currentTime + 0.065, 1500, 0.35)
  } catch {
    // Audio no disponible: la interfaz sigue igual.
  }
}
