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

/**
 * La música manda: 80 BPM exactos, golpe de 0.75 s y compás de 3 s. El video empieza en el segundo `start` de la
 * canción, un compás antes de que entren el bajo y el bombo. En los golpes 2 y 4 de cada compás suena la palma.
 */
export const SONG = { start: 28.81, beat: 0.75, bar: 3 }

/** Momentos que comparten imagen y sonido. Todos caen en un golpe, o en su mitad o cuarto. */
export const CUES = {
  tries: [0.1875],
  on: 0.75,
  slam: 3,
  tap: 3.75,
  room: 5.25,
  beard: 7.5,
  swipes: [9, 9.75],
  unhook: 10.5,
  turn: 11.25,
  ask: 12.75,
  send: 14.25,
  dark: 16.5,
  lit: 17.25,
  over: 17.625,
  away: 18,
  star: 19.5,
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
    map: [[0, 2.25], [0.75, 2.95], [0.9, 3.1], [2.65, 6.1], [3, 6.65]],
    poses: [[0, 8.1, 0.6, -0.1, 16, -262, 18], [1.4, 5.9, 0, -0.2, 3, -22, 3], [3, 5.35, 0, -0.26, 0, 7, 0]],
  },
  {
    from: 3, to: 6, take: 'studio', wall: [0, 0],
    map: [[3, 6.65], [3.75, 8.1], [5.25, 10], [6, 10.95]],
    poses: [[3, 5.35, 0, -0.26, 0, 7, 0], [3.75, 5.2, 0, -0.28, 0, 4, 0], [5.25, 4.4, 0, -0.41, 0, 0, 0], [6, 4.25, 0, -0.43, 0, -2, 0]],
  },
  {
    from: 6, to: 9, take: 'barber', wall: [-1.5, 0.5],
    map: [[6, 0.3], [9, 3.3]],
    poses: [[6, 5.4, -0.1, -0.25, 3, 34, -4], [7.5, 4.95, 0, -0.32, 1, 12, -1], [9, 4.72, 0.03, -0.35, 0, -11, 1]],
  },
  {
    from: 9, to: 12, take: 'rack', wall: [1.4, -0.4],
    map: [[9, 0], [9.75, 0.9], [10.5, 2.05], [11.25, 3.15], [12, 3.95]],
    poses: [[9, 5.15, 0.08, -0.29, 5, -40, 6], [10.5, 4.92, 0.02, -0.32, 3, -21, 3], [11.25, 4.6, 0, -0.37, 0, -4, 0], [12, 4.5, 0, -0.39, 0, 9, -1]],
  },
  {
    from: 12, to: 15, take: 'rack', wall: [1.4, -0.4],
    map: [[12, 3.95], [12.75, 4.75], [14.25, 6.75], [15, 7.18]],
    poses: [[12, 4.5, 0, -0.39, 0, 9, -1], [13.2, 5.05, 0, -0.31, 0, 0, 0], [15, 5.25, 0, -0.29, 0, -5, 0]],
  },
  {
    from: 15, to: 15.75, take: 'zipper', wall: [-1.2, -0.7],
    map: [[15, 0.1], [15.75, 1.1]],
    poses: [[15, 4.7, 0.05, -0.34, -4, 32, -5], [15.75, 4.45, 0, -0.38, -2, 21, -3]],
  },
  {
    from: 15.75, to: 16.5, take: 'size', wall: [0.9, 0.7],
    map: [[15.75, 0.2], [16.5, 1.25]],
    poses: [[15.75, 4.6, -0.05, -0.36, 5, -30, 5], [16.5, 4.4, 0, -0.4, 3, -19, 3]],
  },
  {
    from: 16.5, to: 17.25, take: 'blackout', wall: [1.4, -0.4],
    map: [[16.5, 0.62], [17.25, 1.85]],
    poses: [[16.5, 4.6, 0, -0.36, 0, 18, 0], [17.25, 4.35, 0, -0.42, 0, 7, 0]],
  },
  {
    from: 17.25, to: 18, take: 'continue', wall: [-0.6, 0.3],
    map: [[17.25, 9.05], [17.625, 10.03], [18, 10.4]],
    poses: [[17.25, 4.55, 0, -0.37, 0, -14, -2], [18, 4.3, 0, -0.43, 0, -2, 0]],
  },
  {
    from: 18, to: 22.01, take: 'studio', wall: [0, 0],
    map: [[18, 7.55], [22, 8.05]],
    poses: [[18, 4.6, 0, -0.36, 0, 16, 0], [19.5, 7.4, 0, -0.2, 4, 0, 0], [22, 8.1, 0, -0.25, 5, -8, 0]],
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

/** Cuánto avanza la toma por cada cuadro del video: 1 = tiempo real. */
export const takeSpeed = (shot: Shot, t: number) => {
  const [a, b] = [Math.max(shot.from, t - 0.5 / FPS), Math.min(shot.to - 0.001, t + 0.5 / FPS)]
  return ((takeTime(shot, b) - takeTime(shot, a)) / (b - a))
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
  if (t >= CUES.dark && t < CUES.lit) return 0.1
  let light = 1 + 0.6 * Math.exp(-(t - CUES.on) * 5)
  if (t > CUES.slam) light += 0.5 * Math.exp(-(t - CUES.slam) * 6)
  if (t > CUES.away) light = 1 - 0.6 * smooth(between(t, CUES.away + 0.2, CUES.star - 0.05)) + (t > CUES.star ? 0.7 * Math.exp(-(t - CUES.star) * 4) : 0)
  return light
}

export interface Title {
  from: number
  to: number
  lines: string[]
}
export const TITLES: Title[] = [
  { from: 0.9375, to: 3, lines: ['CHETUMAL //', 'PRESS START'] },
  { from: 3, to: 6, lines: ['BARBER //', 'CULTURE'] },
  { from: 6, to: 9, lines: ['ESCRÍBELES', 'DIRECTO'] },
  { from: 9, to: 12, lines: ['NO RESPAWN.', 'NO RESTOCK.'] },
  { from: 12, to: 15, lines: ['PÍDELA POR', 'WHATSAPP'] },
  { from: 15, to: 18, lines: [`${LIVES} LIVES`] },
]
export const CLOSING = { name: 19.5, link: 20.25 }
