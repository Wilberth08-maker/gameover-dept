/** Guion del tráiler: 22 s a 60 cuadros, 1080 x 1920. Todo se calcula a partir del segundo `t`. */
import { LIVES } from '../src/data/drops'

export const DURATION = 22
export const FPS = 60
export const WIDTH = 1080
export const HEIGHT = 1920

export const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1)
export const between = (t: number, from: number, to: number) => clamp01((t - from) / (to - from))
export const smooth = (v: number) => v * v * (3 - 2 * v)
export const easeOut = (v: number) => 1 - (1 - v) ** 3

/** Momentos que comparten imagen y sonido. */
export const CUES = {
  tries: [0.18],
  on: 0.9,
  paint: [1.02, 2.4],
  slam: 2.6,
  tap: 3.35,
  room: 5.1,
  beard: 6.8,
  swipes: [8.1, 8.8],
  unhook: 10,
  turn: 11,
  ask: 12.2,
  send: 14.55,
  dark: 17.3,
  zero: 18.32,
  over: 18.7,
  star: 20.05,
}

/** `map`: pares [segundo del tráiler, segundo de la toma]. */
export interface Shot {
  from: number
  to: number
  take: string
  map: [number, number][]
  /** Corrimiento del muro, para que cada corte sea otro rincón. */
  wall: [number, number]
  /** [segundo, distancia, x, y, giro x, giro y, giro z en grados] */
  poses: [number, number, number, number, number, number, number][]
}

export const SHOTS: Shot[] = [
  {
    from: 0, to: 3, take: 'studio', wall: [0, 0],
    map: [[0, 2.25], [0.9, 2.95], [1.02, 3.1], [2.4, 6.3], [2.6, 6.65], [3, 7.05]],
    poses: [[0, 8.1, 0.6, -0.1, 16, -262, 18], [1.25, 5.9, 0, -0.2, 3, -22, 3], [2.55, 5.4, 0, -0.25, 0, 5, 0], [3, 5.35, 0, -0.26, 0, 7, 0]],
  },
  {
    from: 3, to: 5.5, take: 'studio', wall: [0, 0],
    map: [[3, 7.55], [3.35, 8.1], [5.1, 10], [5.5, 10.7]],
    poses: [[3, 5.35, 0, -0.26, 0, 7, 0], [3.4, 5.25, 0, -0.27, 0, 4, 0], [5.1, 4.35, 0, -0.42, 0, 0, 0], [5.5, 4.3, 0, -0.43, 0, -1, 0]],
  },
  {
    from: 5.5, to: 8, take: 'barber', wall: [-1.5, 0.5],
    map: [[5.5, 0.3], [6.15, 0.95], [6.62, 1.6], [6.8, 1.8], [8, 3.05]],
    poses: [[5.5, 5.4, -0.1, -0.25, 3, 34, -4], [6.8, 4.95, 0, -0.32, 1, 12, -1], [8, 4.75, 0.03, -0.35, 0, -10, 1]],
  },
  {
    from: 8, to: 12, take: 'rack', wall: [1.4, -0.4],
    map: [[8, 0], [9.9, 1.95], [10, 2.05], [11, 3.13], [12, 4.35]],
    poses: [[8, 5.15, 0.08, -0.29, 5, -40, 6], [9.8, 4.95, 0.02, -0.32, 3, -24, 3], [11, 4.6, 0, -0.37, 0, -4, 0], [12, 4.5, 0, -0.39, 0, 9, -1]],
  },
  {
    from: 12, to: 15, take: 'rack', wall: [1.4, -0.4],
    map: [[12, 4.55], [12.2, 4.75], [13.2, 5.75], [14.55, 6.75], [15, 7.15]],
    poses: [[12, 4.5, 0, -0.39, 0, 9, -1], [13.2, 5.05, 0, -0.31, 0, 0, 0], [15, 5.25, 0, -0.29, 0, -5, 0]],
  },
  {
    from: 15, to: 16, take: 'zipper', wall: [-1.2, -0.7],
    map: [[15, 0.08], [16, 1.35]],
    poses: [[15, 4.7, 0.05, -0.34, -4, 32, -5], [16, 4.45, 0, -0.38, -2, 20, -3]],
  },
  {
    from: 16, to: 17, take: 'size', wall: [0.9, 0.7],
    map: [[16, 0.12], [17, 1.55]],
    poses: [[16, 4.6, -0.05, -0.36, 5, -30, 5], [17, 4.4, 0, -0.4, 3, -18, 3]],
  },
  {
    from: 17, to: 18, take: 'blackout', wall: [1.4, -0.4],
    map: [[17, 0.1], [17.3, 0.6], [18, 2.0]],
    poses: [[17, 4.6, 0, -0.36, 0, 18, 0], [18, 4.35, 0, -0.42, 0, 5, 0]],
  },
  {
    from: 18, to: 19, take: 'continue', wall: [-0.6, 0.3],
    map: [[18, 8.7], [18.32, 9.03], [18.7, 10.03], [19, 10.4]],
    poses: [[18, 4.55, 0, -0.37, 0, -14, -2], [19, 4.3, 0, -0.43, 0, 0, 0]],
  },
  {
    from: 19, to: 22.01, take: 'studio', wall: [0, 0],
    map: [[19, 7.55], [22, 8.05]],
    poses: [[19, 4.6, 0, -0.36, 0, 16, 0], [20.1, 7.4, 0, -0.2, 4, 0, 0], [22, 8.1, 0, -0.25, 5, -8, 0]],
  },
]

export const shotAt = (t: number) => SHOTS.find((shot) => t < shot.to) ?? SHOTS[SHOTS.length - 1]

/** Segundo de la toma que corresponde al segundo `t`. */
export function takeTime({ map }: Shot, t: number) {
  const i = Math.max(1, map.findIndex(([at]) => at >= t))
  const [a, x] = map[i - 1]
  const [b, y] = map[i]
  return x + (y - x) * between(t, a, b)
}

/** Curva suave que pasa por cada pose sin frenarse en las intermedias. */
export function poseAt({ poses }: Shot, t: number) {
  const i = Math.min(Math.max(1, poses.findIndex(([at]) => at >= t)), poses.length - 1)
  const a = poses[i - 1]
  const b = poses[i]
  const u = between(t, a[0], b[0])
  const span = b[0] - a[0]
  const slope = (k: number, c: number) => {
    const [from, to] = [poses[k - 1], poses[k + 1]]
    return from && to ? (to[c] - from[c]) / (to[0] - from[0]) : 0
  }
  return [1, 2, 3, 4, 5, 6].map((c) => {
    const [u2, u3] = [u * u, u * u * u]
    return (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * span * slope(i - 1, c) + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * span * slope(i, c)
  })
}

/** Luz del estudio: oscuro, un intento, encendido; se va con el apagón y baja en el cierre. */
export function lightAt(t: number) {
  if (t < CUES.on) {
    const spark = Math.max(...CUES.tries.map((at) => (t >= at ? Math.exp(-(t - at) * 4.5) : 0)))
    return 0.12 + 0.75 * spark
  }
  if (t >= CUES.dark && t < 18) return 0.1
  let light = 1 + 0.6 * Math.exp(-(t - CUES.on) * 5)
  if (t > CUES.slam) light += 0.5 * Math.exp(-(t - CUES.slam) * 6)
  if (t > 19) light = 1 - 0.6 * smooth(between(t, 19.2, 20)) + (t > CUES.star ? 0.7 * Math.exp(-(t - CUES.star) * 4) : 0)
  return light
}

export interface Title {
  from: number
  to: number
  lines: string[]
}
export const TITLES: Title[] = [
  { from: 1.1, to: 3, lines: ['CHETUMAL //', 'PRESS START'] },
  { from: 3.5, to: 5.5, lines: ['BARBER //', 'CULTURE'] },
  { from: 5.6, to: 8, lines: ['ESCRÍBELES', 'DIRECTO'] },
  { from: 8.1, to: 12, lines: ['NO RESPAWN.', 'NO RESTOCK.'] },
  { from: 12.2, to: 15, lines: ['PÍDELA POR', 'WHATSAPP'] },
  { from: 15, to: 19, lines: [`${LIVES} LIVES`] },
]
export const CLOSING = { name: 20.15, link: 20.45 }
