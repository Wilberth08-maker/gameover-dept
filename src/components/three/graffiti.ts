import { CanvasTexture, LinearMipmapLinearFilter, type Texture } from 'three'
import { DAGGER, EIGHT, HEART, RAZOR, ROSE, SWALLOW, WEB, type Flash } from './flash'

/**
 * Grafitis propios: bombas (letras gordas por capas), firmas y dibujos con spray simulado.
 * `ink` lleva el color y la transparencia; `when`, el momento en que se pinta cada píxel.
 */
export interface Graffiti {
  ink: Texture
  when: Texture
}
type Point = [number, number]
type Span = [number, number]

const TAG_FONT = '"Sedgwick Ave Display"'
export const loadTagFont = () => document.fonts.load(`400 1em ${TAG_FONT}`).catch(() => undefined)

const PINK = { light: '#ff9ccb', main: '#f23c8d', deep: '#a3155a' }
const GREEN = { light: '#c4ffa8', main: '#4fd83a', deep: '#17701a' }
const BONE = '#efece2'
const BLACK = '#0a0a0c'
type Palette = typeof PINK

/** Esqueletos de letra en una caja de -0.5 a 0.5; `round` suaviza las curvas. */
const BUBBLES: Record<string, { round?: boolean; paths: Point[][] }> = {
  G: { round: true, paths: [[[0.34, 0.24], [0.16, 0.42], [-0.2, 0.4], [-0.38, 0.08], [-0.3, -0.3], [0.02, -0.42], [0.36, -0.3], [0.36, -0.04], [0.08, -0.03]]] },
  A: { paths: [[[-0.36, -0.4], [-0.04, 0.4], [0.36, -0.4]], [[-0.16, -0.14], [0.2, -0.14]]] },
  M: { paths: [[[-0.4, -0.38], [-0.3, 0.38], [0, -0.06], [0.3, 0.38], [0.4, -0.38]]] },
  E: { paths: [[[0.34, 0.4], [-0.28, 0.36], [-0.32, -0.38], [0.36, -0.4]], [[-0.28, 0], [0.2, 0.02]]] },
  O: { round: true, paths: [[[0, 0.42], [-0.34, 0.3], [-0.38, -0.2], [-0.1, -0.44], [0.32, -0.32], [0.4, 0.14], [0.16, 0.42], [-0.04, 0.42]]] },
  V: { paths: [[[-0.38, 0.4], [-0.02, -0.38], [0.38, 0.42]]] },
  R: { round: true, paths: [[[-0.3, -0.42], [-0.32, 0.1], [-0.3, 0.4], [0.14, 0.42], [0.36, 0.2], [0.14, -0.02], [-0.2, -0.04]], [[0, -0.04], [0.2, -0.2], [0.42, -0.42]]] },
}

class Wall {
  readonly ink: CanvasRenderingContext2D
  readonly when: CanvasRenderingContext2D
  private readonly scale: number
  private seed = 11

  constructor(size: [number, number], width: number, bottom = 0) {
    this.scale = width / size[0]
    const make = () => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = Math.round(size[1] * this.scale)
      return canvas.getContext('2d')!
    }
    this.ink = make()
    this.when = make()
    // Coordenadas en metros con la y hacia arriba, igual que la escena
    for (const ctx of [this.ink, this.when]) {
      ctx.setTransform(this.scale, 0, 0, -this.scale, (size[0] / 2) * this.scale, (size[1] + bottom) * this.scale)
      ctx.lineJoin = ctx.lineCap = 'round'
    }
  }

  private random() {
    return (this.seed = (this.seed * 16807) % 2147483647) / 2147483647
  }

  private static gray(t: number) {
    const v = Math.round(Math.min(Math.max(t, 0), 1) * 250)
    return `rgb(${v},${v},${v})`
  }

  private at(ctx: CanvasRenderingContext2D, x: number, y: number, turn: number, size: number, draw: () => void) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    ctx.scale(size, size)
    draw()
    ctx.restore()
  }

  private dots(x: number, y: number, rx: number, ry: number, count: number, color: string, max = 0.006) {
    this.ink.fillStyle = color
    for (let i = 0; i < count; i++) {
      const a = this.random() * Math.PI * 2
      const d = 0.75 + this.random() ** 2 * 0.6
      this.ink.globalAlpha = 0.25 + this.random() * 0.5
      this.ink.beginPath()
      this.ink.arc(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, 0.0015 + this.random() ** 3 * max, 0, Math.PI * 2)
      this.ink.fill()
    }
    this.ink.globalAlpha = 1
  }

  drip(x: number, y: number, length: number, color: string, time: number, width = 0.013) {
    const { ink, when } = this
    ink.strokeStyle = ink.fillStyle = color
    ink.lineWidth = width
    ink.beginPath()
    ink.moveTo(x, y)
    ink.quadraticCurveTo(x + 0.004, y - length * 0.5, x, y - length)
    ink.stroke()
    ink.beginPath()
    ink.arc(x, y - length, width * 0.78, 0, Math.PI * 2)
    ink.fill()
    const fade = when.createLinearGradient(0, y, 0, y - length)
    fade.addColorStop(0, Wall.gray(time))
    fade.addColorStop(1, Wall.gray(Math.min(time + 0.14, 1)))
    when.strokeStyle = fade
    when.lineWidth = width * 2.4
    when.beginPath()
    when.moveTo(x, y - 0.02)
    when.lineTo(x, y - length - width)
    // Por detrás: no cambia el momento de la letra de la que escurre
    when.globalCompositeOperation = 'destination-over'
    when.stroke()
    when.globalCompositeOperation = 'source-over'
  }

  /** Letra de bomba: brisa, contorno hueso, bloque 3D, filete negro, relleno degradado y brillos. */
  bubble(char: string, x: number, y: number, size: number, turn: number, palette: Palette, [from, to]: Span) {
    const letter = BUBBLES[char]
    const { ink, when } = this
    const W = 0.29
    const trace = (ctx: CanvasRenderingContext2D, dx = 0, dy = 0) => {
      ctx.beginPath()
      for (const path of letter.paths) {
        ctx.moveTo(path[0][0] + dx, path[0][1] + dy)
        for (let i = 1; i < path.length; i++) {
          const [px, py] = path[i]
          const next = path[i + 1]
          if (letter.round && next) ctx.quadraticCurveTo(px + dx, py + dy, (px + next[0]) / 2 + dx, (py + next[1]) / 2 + dy)
          else ctx.lineTo(px + dx, py + dy)
        }
      }
    }
    const stroke = (ctx: CanvasRenderingContext2D, style: string | CanvasGradient, width: number, dx = 0, dy = 0) => {
      ctx.strokeStyle = style
      ctx.lineWidth = width
      trace(ctx, dx, dy)
      ctx.stroke()
    }

    this.dots(x, y, size * 0.62, size * 0.66, 70, palette.main)
    this.at(ink, x, y, turn, size, () => {
      const depth = 7
      const step = 0.016
      // Bruma alrededor
      ink.globalAlpha = 0.1
      for (const w of [0.62, 0.54, 0.47]) stroke(ink, palette.main, w)
      ink.globalAlpha = 1
      for (let k = 0; k <= depth; k += 1) stroke(ink, BONE, W + 0.17, k * step, -k * step)
      for (let k = depth; k >= 0; k--) stroke(ink, k > 0 ? palette.deep : BLACK, W + 0.1, k * step, -k * step)
      stroke(ink, BLACK, W + 0.1)
      const fill = ink.createLinearGradient(0, 0.55, 0, -0.55)
      fill.addColorStop(0, palette.light)
      fill.addColorStop(0.42, palette.main)
      fill.addColorStop(1, palette.deep)
      stroke(ink, fill, W)
      // Brillos: recorridos cortos pegados al borde superior izquierdo
      ink.setLineDash([0.2, 0.09, 0.035, 0.75])
      ink.globalAlpha = 0.92
      stroke(ink, '#ffffff', 0.036, -0.055, 0.062)
      ink.setLineDash([])
      ink.globalAlpha = 1
    })
    this.at(when, x, y, turn, size, () => {
      const span = to - from
      const sweep = (a: number, b: number) => {
        const gradient = when.createLinearGradient(-0.6, 0.6, 0.6, -0.6)
        gradient.addColorStop(0, Wall.gray(from + span * a))
        gradient.addColorStop(1, Wall.gray(from + span * b))
        return gradient
      }
      // Primero se marca el contorno y después entra el relleno
      stroke(when, sweep(0, 0.5), 0.85)
      stroke(when, sweep(0.4, 1), W + 0.02)
    })
  }

  /** Firma de un trazo con la caligrafía de marcador. */
  tag(text: string, x: number, y: number, size: number, turn: number, color: string, [from, to]: Span) {
    const { ink, when } = this
    this.at(ink, x, y, turn, size, () => {
      ink.scale(1, -1)
      ink.font = `400 1px ${TAG_FONT}, cursive`
      ink.textAlign = 'center'
      ink.textBaseline = 'middle'
      ink.fillStyle = ink.strokeStyle = color
      ink.globalAlpha = 0.16
      ink.lineWidth = 0.13
      ink.strokeText(text, 0, 0)
      ink.globalAlpha = 0.95
      ink.lineWidth = 0.028
      ink.strokeText(text, 0, 0)
      ink.fillText(text, 0, 0)
      ink.globalAlpha = 1
    })
    const half = text.length * 0.3
    this.at(when, x, y, turn, size, () => {
      const gradient = when.createLinearGradient(-half, 0, half, 0)
      gradient.addColorStop(0, Wall.gray(from))
      gradient.addColorStop(1, Wall.gray(to))
      when.fillStyle = gradient
      when.fillRect(-half * 1.3, -0.75, half * 2.6, 1.5)
    })
  }

  /** Nube de spray para dar color detrás de un dibujo. */
  fog(x: number, y: number, r: number, color: string, time: number) {
    const { ink, when } = this
    const cloud = ink.createRadialGradient(x, y, 0, x, y, r)
    cloud.addColorStop(0, color + 'a0')
    cloud.addColorStop(0.55, color + '48')
    cloud.addColorStop(1, color + '00')
    ink.fillStyle = cloud
    ink.fillRect(x - r, y - r, r * 2, r * 2)
    this.dots(x, y, r * 0.8, r * 0.8, 60, color, 0.008)
    const fade = when.createRadialGradient(x, y, 0, x, y, r)
    fade.addColorStop(0, Wall.gray(time))
    fade.addColorStop(1, Wall.gray(time + 0.08))
    when.fillStyle = fade
    when.fillRect(x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8)
  }

  /** Tatuaje recortado como sticker: sombra, orilla hueso y tinta. `size` es el alto en metros. */
  flash({ shape, parts }: Flash, x: number, y: number, size: number, turn: number, [from, to]: Span, text?: string) {
    const { ink, when } = this
    const fills = { pink: PINK.main, green: GREEN.main, black: BLACK, bone: BONE }
    const scale = size / 100
    const outline = new Path2D(shape)
    this.at(ink, x, y, turn, scale, () => {
      ink.scale(1, -1)
      ink.save()
      ink.translate(2.5, 4)
      ink.globalAlpha = 0.45
      ink.strokeStyle = ink.fillStyle = '#000000'
      ink.lineWidth = 9
      ink.stroke(outline)
      ink.restore()
      ink.strokeStyle = ink.fillStyle = BONE
      ink.lineWidth = 7
      ink.stroke(outline)
      ink.fill(outline)
      for (const { d, fill, line } of parts) {
        const path = new Path2D(d)
        if (fill) {
          ink.fillStyle = fills[fill]
          ink.fill(path)
        }
        if (line) {
          ink.strokeStyle = BLACK
          ink.lineWidth = line
          ink.stroke(path)
        }
      }
      if (text) {
        ink.font = `400 17px ${TAG_FONT}, cursive`
        ink.textAlign = 'center'
        ink.textBaseline = 'middle'
        ink.fillStyle = BLACK
        ink.fillText(text, 0, 2, 76)
      }
    })
    this.at(when, x, y, turn, scale, () => {
      when.scale(1, -1)
      const sweep = when.createLinearGradient(-50, -50, 50, 50)
      sweep.addColorStop(0, Wall.gray(from))
      sweep.addColorStop(1, Wall.gray(to))
      when.strokeStyle = when.fillStyle = sweep
      when.lineWidth = 20
      when.stroke(outline)
      when.fill(outline)
    })
  }

  /** Dibujo de línea con spray. */
  sketch(strokes: Point[][], x: number, y: number, size: number, turn: number, color: string, [from, to]: Span, width = 0.032) {
    const { ink, when } = this
    this.dots(x, y, size, size, 40, color)
    const line = (ctx: CanvasRenderingContext2D, path: Point[]) => {
      ctx.beginPath()
      path.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)))
      ctx.stroke()
    }
    strokes.forEach((path, index) => {
      this.at(ink, x, y, turn, size, () => {
        ink.strokeStyle = color
        for (const [w, alpha] of [[2.6, 0.1], [1.8, 0.2], [1.25, 0.5], [0.85, 1]]) {
          ink.globalAlpha = alpha
          ink.lineWidth = (width * w) / size
          line(ink, path)
        }
        ink.globalAlpha = 1
      })
      this.at(when, x, y, turn, size, () => {
        when.lineWidth = (width * 3.4) / size
        for (let i = 1; i < path.length; i++) {
          when.strokeStyle = Wall.gray(from + ((index + i / path.length) / strokes.length) * (to - from))
          line(when, [path[i - 1], path[i]])
        }
      })
    })
  }

  finish(): Graffiti {
    const texture = (ctx: CanvasRenderingContext2D) => {
      const map = new CanvasTexture(ctx.canvas)
      map.minFilter = LinearMipmapLinearFilter
      map.anisotropy = 4
      // Sin halos oscuros en los bordes transparentes
      map.premultiplyAlpha = true
      return map
    }
    return { ink: texture(this.ink), when: texture(this.when) }
  }
}

/**
 * Muro del espejo (5 x 6.2 m, desde y = -2.6). Collage a propósito desordenado: un dibujo manda en cada lado,
 * los demás son mucho menores, se enciman, se cortan en la orilla o se meten detrás del espejo.
 * `column` es la distancia del centro a cada lado; `wide`, si hay espacio para GAME / OVER.
 */
export function frontGraffiti(column: number, wide: boolean): Graffiti {
  const wall = new Wall([5, 6.2], 1536, -2.6)
  // Todo se mide desde el borde del espejo hacia afuera
  const edge = column - 0.265
  wall.fog(-edge - 0.25, 0.75, 0.62, PINK.main, 0.04)
  wall.fog(edge + 0.42, 1.75, 0.5, GREEN.main, 0.48)
  // Detrás de los botones de la portada
  wall.fog(-0.9, -1.35, 0.55, GREEN.main, 0.45)
  wall.fog(0.95, -0.55, 0.65, PINK.main, 0.6)
  wall.drip(0.98, -0.45, 0.75, PINK.main, 0.7, 0.018)
  wall.drip(1.09, -0.6, 0.35, PINK.main, 0.72, 0.012)

  wall.sketch(WEB, edge + 0.72, 2.28, 0.5, 0.1, BONE, [0.46, 0.6], 0.012)

  if (wide) {
    const far = edge + 0.98
    for (let i = 3; i >= 0; i--) {
      const at = (i - 1.5) * 0.25
      wall.bubble('GAME'[i], -far + at, 1.58 + at * 0.2 + (i % 2 ? -0.03 : 0.03), 0.32, i % 2 ? 0.08 : 0.26, PINK, [0.06 + i * 0.07, 0.22 + i * 0.07])
      wall.bubble('OVER'[i], far + at, 0.5 + at * 0.16 + (i % 2 ? 0.03 : -0.03), 0.32, i % 2 ? 0.04 : 0.24, GREEN, [0.6 + i * 0.07, 0.76 + i * 0.07])
    }
    wall.tag('Barber', -far - 0.05, 0.62, 0.3, 0.2, BONE, [0.3, 0.45])
    wall.tag('Chetumal', far + 0.1, 1.3, 0.2, 0.14, BONE, [0.55, 0.7])
  }

  // Izquierda: la rosa manda, medio escondida tras el espejo; la golondrina se sale del cuadro
  wall.flash(SWALLOW, -edge - (wide ? 1.05 : 0.5), wide ? 2.12 : 1.72, wide ? 0.36 : 0.46, 0.5, [0.06, 0.2])
  wall.flash(ROSE, -edge - 0.2, 0.84, 0.74, 0.2, [0.16, 0.36])
  wall.flash(RAZOR, -edge - 0.46, 0.3, 0.34, -0.55, [0.34, 0.46])
  // Derecha: la daga cruza casi todo el alto y lo chico se amontona abajo
  wall.flash(DAGGER, edge + 0.33, 1.2, 1.08, -0.3, [0.5, 0.72])
  wall.flash(EIGHT, edge + 0.46, wide ? 0.02 : 0.5, 0.22, -0.3, [0.72, 0.8])
  wall.flash(HEART, edge + 0.2, 0.26, 0.38, -0.24, [0.76, 0.9])
  return wall.finish()
}

/** Fondo del estudio (5.6 x 3.9 m): bomba GAME OVER entre el tubo de neón y el rack. */
export function backGraffiti(): Graffiti {
  const wall = new Wall([5.6, 3.9], 1280)
  const done: Span = [0, 0]
  wall.tag('Barber', -1.95, 2.35, 0.55, 0.1, BONE, done)
  wall.tag('Chetumal', 1.98, 2.35, 0.42, -0.08, BONE, done)
  const text = 'GAME OVER'
  for (let i = text.length - 1; i >= 0; i--) {
    if (text[i] === ' ') continue
    const x = (i - 4) * 0.262 + (i < 4 ? 0.06 : -0.06)
    const color = i < 4 ? PINK : GREEN
    wall.bubble(text[i], x, 2.83 + (i % 2 ? -0.02 : 0.025), 0.3, i % 2 ? -0.1 : 0.09, color, done)
  }
  return wall.finish()
}
