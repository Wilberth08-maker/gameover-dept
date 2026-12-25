import { CanvasTexture, LinearMipmapLinearFilter } from 'three'

/**
 * Grafitis propios dibujados con spray simulado, sin imágenes de terceros.
 * La textura guarda datos, no colores: R = rosa, G = verde (los dos = hueso) y B = momento en que se pinta.
 */
type Point = [number, number]
type Ink = 'pink' | 'green' | 'bone'

interface Motif {
  ink: Ink
  /** Centro en metros sobre el muro, tamaño y giro. */
  at: Point
  size: number
  turn?: number
  strokes: Point[][]
  /** Escurrimientos: punto de inicio (en unidades del motivo) y largo en metros. */
  drips?: [number, number, number][]
  width?: number
}

const INK = { pink: 'rgb(255,0,0)', green: 'rgb(0,255,0)', bone: 'rgb(255,255,0)' }

function arc(cx: number, cy: number, rx: number, ry: number, from = 0, to = Math.PI * 2.06, turn = 0): Point[] {
  const steps = 40
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps
    // Pulso de la mano: el trazo nunca es un círculo perfecto
    const wobble = 1 + 0.035 * Math.sin(a * 3 + cx * 9 + cy * 5)
    const x = Math.cos(a) * rx * wobble
    const y = Math.sin(a) * ry * wobble
    return [cx + x * Math.cos(turn) - y * Math.sin(turn), cy + x * Math.sin(turn) + y * Math.cos(turn)]
  })
}

/** Carita noqueada: game over. */
const FACE: Point[][] = [
  arc(0, 0, 1, 0.94, 1.7, 1.7 + Math.PI * 2.08),
  [[-0.52, 0.46], [-0.14, 0.04]],
  [[-0.12, 0.44], [-0.54, 0.06]],
  [[0.16, 0.44], [0.54, 0.02]],
  [[0.56, 0.42], [0.14, 0.05]],
  arc(0.02, -0.12, 0.5, 0.42, Math.PI * 1.08, Math.PI * 1.93),
]

const FLOWER: Point[][] = [
  arc(0, 0, 0.3, 0.28),
  ...Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2 + 0.3
    return arc(Math.cos(a) * 0.67, Math.sin(a) * 0.67, 0.36, 0.22, Math.PI, Math.PI * 3.05, a)
  }),
]

const SCISSORS: Point[][] = [
  arc(-0.62, 0.36, 0.3, 0.24, -0.3, Math.PI * 1.98),
  [[-0.36, 0.24], [0.1, 0.0], [1, -0.4]],
  arc(-0.62, -0.36, 0.3, 0.24, 0.3, Math.PI * 2.3),
  [[-0.36, -0.24], [0.1, 0.0], [1, 0.4]],
]

const STAR: Point[][] = [
  [[0, 1], [0.13, 0.2], [1, 0], [0.13, -0.2], [0, -1], [-0.13, -0.2], [-1, 0], [-0.13, 0.2], [0, 1]],
]

const CROWN: Point[][] = [
  [[-0.9, -0.45], [-1, 0.45], [-0.45, -0.02], [0, 0.65], [0.45, -0.02], [1, 0.45], [0.9, -0.45], [-0.92, -0.47]],
]

/** Letras de un trazo en una caja de 1 x 1. */
const LETTERS: Record<string, Point[][]> = {
  G: [[[0.92, 0.82], [0.55, 1], [0.12, 0.8], [0.05, 0.3], [0.4, 0], [0.88, 0.14], [0.9, 0.5], [0.52, 0.48]]],
  A: [[[0, 0], [0.46, 1.04], [0.95, -0.05]], [[0.16, 0.36], [0.84, 0.4]]],
  M: [[[0.02, 0], [0.08, 1], [0.5, 0.35], [0.92, 1.03], [1, -0.02]]],
  E: [[[0.9, 0.98], [0.08, 0.94], [0.05, 0.02], [0.92, 0.04]], [[0.08, 0.5], [0.72, 0.54]]],
  O: [arc(0.5, 0.5, 0.47, 0.5, 1.5, 1.5 + Math.PI * 2.08)],
  V: [[[0, 1.02], [0.48, 0], [1, 1.06]]],
  R: [[[0.06, 0], [0.08, 0.98], [0.7, 0.98], [0.86, 0.72], [0.62, 0.48], [0.1, 0.46], [0.98, -0.06]]],
  X: [[[0, 1], [0.95, 0]], [[0.95, 1.02], [0, -0.02]]],
}

/** Texto centrado, con cada letra un poco fuera de línea. Altura 1. */
function tag(text: string): Point[][] {
  const advance = 0.98
  const width = 0.74
  const left = -((text.length - 1) * advance + width) / 2
  return [...text].flatMap((char, i) =>
    (LETTERS[char] ?? []).map((stroke) =>
      stroke.map(([x, y]): Point => [left + i * advance + x * width, y - 0.5 + (i % 2 ? -0.07 : 0.05)]),
    ),
  )
}

/** Muro del espejo (5 x 3.6 m, x centrada). En celular solo se ve de -1.1 a 1.1. */
export const FRONT_PIECES: Motif[] = [
  { ink: 'pink', at: [-0.84, 1.6], size: 0.18, turn: 0.1, strokes: FACE, drips: [[-0.5, -0.8, 0.16], [0.33, 0.12, 0.07]] },
  { ink: 'pink', at: [0.84, 1.18], size: 0.205, turn: -0.15, strokes: FLOWER, drips: [[0.35, -0.72, 0.2], [-0.52, -0.55, 0.12], [0.05, -0.25, 0.08]] },
  { ink: 'bone', at: [-0.82, 1.07], size: 0.17, turn: 0.5, strokes: SCISSORS, drips: [[-0.6, 0.12, 0.12]] },
  { ink: 'green', at: [0.84, 1.66], size: 0.15, turn: 0.12, strokes: CROWN, drips: [[0.7, -0.45, 0.1]] },
  { ink: 'pink', at: [-0.84, 0.55], size: 0.21, turn: 0.12, strokes: tag('GO'), drips: [[-0.6, -0.5, 0.16]] },
  { ink: 'bone', at: [0.84, 0.6], size: 0.13, turn: -0.08, strokes: tag('XXX') },
  { ink: 'pink', at: [-1.74, 1.62], size: 0.29, turn: 0.08, strokes: tag('GAME'), drips: [[-1.5, -0.5, 0.3], [0.9, -0.5, 0.18]], width: 1.4 },
  { ink: 'bone', at: [1.66, 1.62], size: 0.42, turn: -0.06, strokes: STAR, drips: [[0, -0.95, 0.2]], width: 1.3 },
  { ink: 'pink', at: [-1.68, 1.14], size: 0.29, turn: 0.05, strokes: tag('OVER'), drips: [[0.2, -0.5, 0.26]], width: 1.4 },
  { ink: 'green', at: [1.62, 0.8], size: 0.24, turn: 0.2, strokes: FACE, drips: [[0.4, -0.85, 0.2]] },
]

/** Fondo del estudio (5.6 x 3.9 m): entre el tubo de neón y el rack. */
export const BACK_PIECES: Motif[] = [
  { ink: 'pink', at: [0, 2.83], size: 0.205, turn: 0.03, strokes: tag('GAME OVER'), drips: [[-3.1, -0.5, 0.2], [2, -0.5, 0.26]], width: 1.25 },
  { ink: 'bone', at: [-1.1, 2.81], size: 0.125, strokes: FACE, drips: [[0.3, -0.9, 0.18]] },
  { ink: 'pink', at: [1.13, 2.82], size: 0.125, strokes: FLOWER, drips: [[0.3, -0.7, 0.2]] },
  { ink: 'green', at: [-2.05, 2.1], size: 0.4, turn: 0.1, strokes: SCISSORS, drips: [[-0.6, 0.1, 0.24]], width: 1.4 },
  { ink: 'pink', at: [2.05, 2.05], size: 0.42, turn: -0.08, strokes: STAR, drips: [[0, -0.95, 0.3]], width: 1.4 },
]

function layer(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, h)
  return ctx
}

export function graffitiTexture(motifs: Motif[], wall: [number, number], w: number) {
  const scale = w / wall[0]
  const h = Math.round(wall[1] * scale)
  const paint = layer(w, h)
  const time = layer(w, h)
  paint.globalCompositeOperation = 'lighter'
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

  const dot = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  motifs.forEach((motif, index) => {
    const { at, size, turn = 0, strokes, drips = [], width = 1 } = motif
    const radius = 0.0125 * width * scale
    const cos = Math.cos(turn)
    const sin = Math.sin(turn)
    const place = ([x, y]: Point): Point => [
      (at[0] + (x * cos - y * sin) * size + wall[0] / 2) * scale,
      h - (at[1] + (x * sin + y * cos) * size) * scale,
    ]
    // Los motivos se traslapan en el tiempo, como varias manos pintando a la vez
    const start = (index / motifs.length) * 0.62
    const span = 0.3
    const stamp = (at_: number) => (time.fillStyle = `rgb(0,0,${Math.round(Math.min(start + at_ * span, 1) * 250)})`)

    const paths = strokes.map((stroke) => stroke.map(place))
    const total = paths.reduce((sum, path) => sum + path.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0), 0)
    let done = 0
    paint.fillStyle = INK[motif.ink]

    for (const path of paths) {
      for (let i = 1; i < path.length; i++) {
        const [x0, y0] = path[i - 1]
        const [x1, y1] = path[i]
        const length = Math.hypot(x1 - x0, y1 - y0)
        const steps = Math.max(Math.ceil(length / (radius * 0.5)), 1)
        for (let s = 0; s < steps; s++) {
          const x = x0 + ((x1 - x0) * s) / steps
          const y = y0 + ((y1 - y0) * s) / steps
          stamp(((done + (length * s) / steps) / total) * 0.8)
          dot(time, x, y, radius * 3.4)
          paint.globalAlpha = 0.34
          dot(paint, x, y, radius)
          paint.globalAlpha = 0.09
          dot(paint, x, y, radius * 1.45)
          // Brisa del aerosol
          paint.globalAlpha = 0.5
          for (let n = 0; n < 3; n++) {
            const a = random() * Math.PI * 2
            const d = radius * (1 + random() ** 2 * 2.1)
            dot(paint, x + Math.cos(a) * d, y + Math.sin(a) * d, 0.4 + random() * 0.8)
          }
        }
        done += length
      }
    }

    for (const [dx, dy, length] of drips) {
      const [x, y] = place([dx, dy])
      const steps = Math.ceil((length * scale) / 2)
      for (let s = 0; s <= steps; s++) {
        const f = s / steps
        const r = radius * (0.5 - 0.28 * f) + (f > 0.93 ? radius * 0.25 : 0)
        stamp(0.8 + 0.2 * f)
        time.fillRect(x - radius, y + s * 2, radius * 2, 3)
        paint.globalAlpha = 0.6
        dot(paint, x + Math.sin(f * 5 + dx) * 0.8, y + s * 2, r)
      }
    }
  })

  paint.globalAlpha = 1
  paint.drawImage(time.canvas, 0, 0)
  const texture = new CanvasTexture(paint.canvas)
  texture.minFilter = LinearMipmapLinearFilter
  texture.anisotropy = 4
  return texture
}
