/** Azar con semilla: el golpe aprobado suena idéntico en cada visita. */
function seeded(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface Metal {
  seed: number
  seconds: number
  /** Cuántas resonancias y entre qué frecuencias. Muchas y desiguales = fierro; pocas y limpias = campana. */
  modes: number
  low: number
  high: number
  /** Frecuencia donde pesa más y qué tan rápido pierde fuerza lo agudo. */
  body: number
  dark: number
  /** Espectro medido de una grabación: [Hz, dB]. Si existe, manda sobre `body` y `dark`. */
  shape?: readonly (readonly [number, number])[]
  /** Segundos que vibra lo grave; lo agudo se apaga antes. */
  ring: number
  /** Duración del contacto en segundos: más largo = más opaco. */
  contact: number
  /** Saturación: aspereza del metal. */
  grit: number
  /** Golpes: segundo y fuerza. */
  hits: readonly (readonly [number, number])[]
}

/** Fuerza de una frecuencia según el espectro medido, en línea recta entre puntos. */
function measured(shape: NonNullable<Metal['shape']>, frequency: number) {
  const next = Math.max(1, shape.findIndex(([f]) => f >= frequency))
  const [f0, d0] = shape[next - 1]
  const [f1, d1] = shape[next]
  const f = Math.min(Math.max(Math.log(frequency / f0) / Math.log(f1 / f0), 0), 1)
  return 10 ** ((d0 + (d1 - d0) * f) / 20)
}

/** Se calcula a 24 kHz: basta para metal grave y cuesta la mitad en un celular. */
export const METAL_RATE = 24000

/** Metal golpeado: ráfagas de ruido que excitan un banco de resonadores. Volumen máximo 1. */
export function strikeMetal(rate: number, m: Metal): Float32Array<ArrayBuffer> {
  const random = seeded(m.seed)
  const length = Math.ceil(m.seconds * rate)
  const out = new Float32Array(length)
  const burst = Math.ceil(m.contact * 5 * rate)
  const blows = m.hits.map(([at, power]) => {
    const noise = new Float32Array(burst)
    let soft = 0
    for (let i = 0; i < burst; i++) {
      soft += (random() * 2 - 1 - soft) * 0.5
      noise[i] = soft * power * Math.exp(-i / (m.contact * rate))
    }
    return { start: Math.round(at * rate), noise }
  })
  const push = new Float32Array(length)
  for (let k = 0; k < m.modes; k++) {
    const place = (k + random() * 0.9) / m.modes
    const frequency = m.low * (m.high / m.low) ** place
    const weight = (0.35 + random() * 0.65) * (m.shape ? measured(m.shape, frequency) : frequency < m.body ? (frequency / m.body) ** 1.2 : (m.body / frequency) ** m.dark)
    const decay = m.ring * (m.shape ? (k % 2 ? 0.25 : 1) : Math.min(1, (m.body / frequency) ** 0.6)) * (0.6 + random() * 0.6)
    const radius = Math.exp(-6.9 / (decay * rate))
    const angle = (2 * Math.PI * frequency) / rate
    const a = 2 * radius * Math.cos(angle)
    const b = radius * radius
    push.fill(0)
    for (const { start, noise } of blows) {
      // Cada golpe cae en otro punto de la pieza y despierta resonancias distintas
      const touch = weight * Math.sin(angle) * (0.45 + random() * 0.55)
      for (let i = 0; i < burst && start + i < length; i++) push[start + i] += noise[i] * touch
    }
    let y1 = 0
    let y2 = 0
    for (let i = 0; i < length; i++) {
      const y = push[i] + a * y1 - b * y2
      y2 = y1
      y1 = y
      out[i] += y
    }
  }
  const level = () => out.reduce((top, v) => Math.max(top, Math.abs(v)), 1e-6)
  const top = level()
  for (let i = 0; i < length; i++) {
    const fade = Math.min(1, (length - i) / (0.05 * rate))
    out[i] = (Math.tanh((out[i] / top) * m.grit) / Math.tanh(m.grit)) * fade
  }
  return out
}

/** Balín dentro de una lata: espectro y caída calcados de la grabación de referencia del usuario. */
export const CAN: Metal = {
  seed: 7,
  seconds: 1.4,
  modes: 110,
  low: 800,
  high: 11000,
  body: 3400,
  dark: 1,
  shape: [[800, -26], [1000, -32], [1200, -24], [1450, -20], [1700, 0], [2000, -2], [2400, -10], [2850, -5], [3400, 2], [4000, 5], [4800, 4], [5700, -12], [6800, 0], [8000, -10], [9500, -9], [11300, -14]],
  ring: 0.3,
  contact: 0.0006,
  grit: 3.2,
  hits: [[0, 0.75], [0.012, 0.5], [0.09, 0.35], [0.16, 1], [0.172, 0.6], [0.22, 0.4], [0.31, 0.9], [0.325, 0.5], [0.4, 0.3], [0.46, 1], [0.47, 0.7], [0.55, 0.45], [0.61, 0.85], [0.68, 0.35], [0.74, 1], [0.755, 0.55], [0.82, 0.4], [0.9, 0.9], [0.91, 0.5], [0.98, 0.3], [1.05, 0.55]],
}

/** Caída de la estrella: fierro agudo y delgado, como navaja, con un rebote. */
export const STEEL: Metal = {
  seed: 48,
  seconds: 1.8,
  modes: 96,
  low: 1100,
  high: 10500,
  body: 2700,
  dark: 0.35,
  ring: 0.9,
  contact: 0.001,
  grit: 2.4,
  hits: [[0, 1], [0.16, 0.3]],
}
