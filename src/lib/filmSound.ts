import { FILM } from '../components/hero/film'
import { CAN, METAL_RATE, STEEL, strikeMetal, type Metal } from './metal'
import { audioContext } from './shutter'

const ready = new Map<Metal, Float32Array<ArrayBuffer>>()
function rendered(piece: Metal) {
  const sound = ready.get(piece) ?? strikeMetal(METAL_RATE, piece)
  ready.set(piece, sound)
  return sound
}

/** Calcula los golpes de metal durante PRESS START, para no trabar el arranque de la película. */
export function warmFilmSound() {
  setTimeout(() => rendered(CAN), 300)
  setTimeout(() => rendered(STEEL), 600)
}

/** Los instrumentos de la película, programados a partir del segundo `zero`. */
export function filmKit(ctx: BaseAudioContext, master: AudioNode, zero: number) {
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

  /**
   * Un solo chorro de lata, calcado de una grabación real: casi todo el sonido está arriba de 9 kHz,
   * cada oído recibe ruido distinto y la presión raspa. Con el centro en 5 kHz suena a globo.
   */
  const spray = (from: number, to: number) => {
    const { sampleRate } = ctx
    const paint = ctx.createBuffer(2, Math.ceil((to - from + 0.1) * sampleRate), sampleRate)
    const follow = 1 - Math.exp((-2 * Math.PI * 14) / sampleRate)
    const rough = 0.16 / Math.sqrt(follow / (2 - follow) / 3)
    let pressure = 0
    const [left, right] = [paint.getChannelData(0), paint.getChannelData(1)]
    for (let i = 0; i < left.length; i++) {
      pressure += (Math.random() * 2 - 1 - pressure) * follow
      const level = Math.max(0.3, 1 + pressure * rough)
      left[i] = (Math.random() * 2 - 1) * level
      right[i] = (Math.random() * 2 - 1) * level
    }
    const source = ctx.createBufferSource()
    source.buffer = paint
    const filter = (type: BiquadFilterType, frequency: number, gain = 0) => {
      const node = ctx.createBiquadFilter()
      node.type = type
      node.frequency.value = frequency
      node.gain.value = gain
      return node
    }
    const air = filter('lowpass', 15500)
    air.frequency.setValueAtTime(15500, zero + from)
    air.frequency.linearRampToValueAtTime(13000, zero + to)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, zero + from)
    gain.gain.linearRampToValueAtTime(0.125, zero + from + 0.04)
    gain.gain.linearRampToValueAtTime(0.095, zero + to - 0.06)
    gain.gain.setTargetAtTime(0, zero + to - 0.06, 0.02)
    source.connect(filter('highpass', 1900)).connect(filter('highpass', 1900)).connect(filter('highshelf', 8800, 10)).connect(air).connect(gain).connect(master)
    source.start(zero + from)
    source.stop(zero + to + 0.08)
  }

  const metal = (piece: Metal, at: number, volume: number, floor = 20) => {
    const samples = rendered(piece)
    const sound = ctx.createBuffer(1, samples.length, METAL_RATE)
    sound.copyToChannel(samples, 0)
    const source = ctx.createBufferSource()
    source.buffer = sound
    const gain = ctx.createGain()
    gain.gain.value = volume
    // Quita el cuerpo que no debe tener
    const thin = ctx.createBiquadFilter()
    thin.type = 'highpass'
    thin.frequency.value = floor
    source.connect(thin).connect(gain).connect(master)
    source.start(zero + at)
  }

  const shake = (at: number) => metal(CAN, at, 0.65, 1600)

  /** La estrella: aire que jala, fierro contra el marco y eco corto. */
  const slam = (at: number, piece = STEEL) => {
    hiss('highpass', 7500, 3800, at - 0.35, 0.26, 0.37, 0.34)
    metal(piece, at, 0.6)
    tone('sine', 120, 50, at, 0.4, 0.25, 0.003)
    hiss('lowpass', 1800, 300, at, 0.14, 0.05, 0.001)
    hiss('bandpass', 2600, 1400, at + 0.02, 0.06, 1.1, 0.02)
  }

  // Tintineos del tubo que no prende: cristal, chispa y zumbido corto
  const tink = (at: number, power: number) => {
    tone('sine', 3400, 3250, at, 0.09 * power, 0.22)
    tone('sine', 5150, 5000, at + 0.012, 0.05 * power, 0.14)
    hiss('highpass', 4000, 5000, at, 0.16 * power, 0.04)
  }
  return { tone, tink, spray, shake, slam }
}

/** Programa la banda sonora completa contra el guion. */
export function scoreFilm(ctx: BaseAudioContext, master: AudioNode, zero: number) {
  const { tone, tink, spray, shake, slam } = filmKit(ctx, master, zero)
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

  shake(FILM.shake)
  spray(FILM.paint[0] + 0.05, FILM.paint[1] - 0.06)

  slam(FILM.slam)
  tink(FILM.screen[0] + 0.2, 0.35)
}

/** Reproduce la banda sonora de la apertura. Devuelve cómo cortarla. */
export function playFilmSound(): () => void {
  const ctx = audioContext()
  if (!ctx) return () => undefined
  const master = ctx.createGain()
  master.gain.value = 0.8
  master.connect(ctx.destination)
  scoreFilm(ctx, master, ctx.currentTime + 0.02)

  const release = setTimeout(() => master.disconnect(), (FILM.end + 3) * 1000)
  return () => {
    clearTimeout(release)
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.05)
    setTimeout(() => master.disconnect(), 400)
  }
}
