import { useImperativeHandle, useLayoutEffect, useRef, type ReactNode, type Ref } from 'react'

/** Grosor del cierre respecto al dibujo original; el jalador se reduce menos para que el número se lea. */
const SCALE = 0.66
const PULL = 0.8 / SCALE
const HEIGHT = 64
const MID = 25
const PITCH = 8.4
/** Ancho del cursor en el dibujo. En pantalla mide THUMB * SCALE = 29 px, igual que el del `input` en index.css. */
const THUMB = 44

type Ctx = CanvasRenderingContext2D
type Stops = [number, string][]
const STEEL: Stops = [[0, '#ffffff'], [0.16, '#d3d3d8'], [0.42, '#8b8b93'], [0.5, '#33333a'], [0.58, '#75757d'], [0.8, '#dedee3'], [1, '#5a5a62']]

const STOPPER: Stops = [[0, '#c9c9cf'], [0.3, '#85858d'], [0.5, '#a9a9b0'], [0.7, '#77777f'], [1, '#4c4c54']]

function metal(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, stops = STEEL) {
  const fill = ctx.createLinearGradient(x0, y0, x1, y1)
  for (const [at, color] of stops) fill.addColorStop(at, color)
  return fill
}

/** Pieza dibujada una sola vez; en cada cuadro solo se coloca. */
function sprite(w: number, h: number, paint: (ctx: Ctx) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w * 3
  canvas.height = h * 3
  const ctx = canvas.getContext('2d')!
  ctx.scale(3, 3)
  ctx.translate(w / 2, h / 2)
  paint(ctx)
  return { canvas, w, h }
}
type Sprite = ReturnType<typeof sprite>

/** Diente: base prensada a la tela, cuello y cabeza que encaja con el de enfrente. */
const makeTooth = () =>
  sprite(10, 16, (ctx) => {
    const body = new Path2D('M-3.2 -6.2Q-3.2 -7 -2.4 -7H2.4Q3.2 -7 3.2 -6.2V-2.4L1.5 -.9V1.2L2.5 2.4V4.6Q2.5 5.4 1.7 5.4H-1.7Q-2.5 5.4 -2.5 4.6V2.4L-1.5 1.2V-.9L-3.2 -2.4Z')
    ctx.shadowColor = 'rgba(0,0,0,.9)'
    ctx.shadowBlur = 3
    ctx.shadowOffsetY = 2
    ctx.fillStyle = metal(ctx, 0, -7, 0, 5.4, [[0, '#f7f7fa'], [0.2, '#b9b9c0'], [0.42, '#6d6d75'], [0.6, '#d8d8de'], [1, '#77777f']])
    ctx.fill(body)
    ctx.shadowColor = 'transparent'
    ctx.strokeStyle = 'rgba(0,0,0,.65)'
    ctx.lineWidth = 0.5
    ctx.stroke(body)
    ctx.strokeStyle = 'rgba(255,255,255,.85)'
    ctx.lineWidth = 0.6
    ctx.stroke(new Path2D('M-2.4 -6.2V-2.9M-1.8 2.6V4.4'))
  })

/** Cuerpo del cursor: angosto donde cierra y ancho donde entran las dos hileras. */
const makeBody = () =>
  sprite(60, 56, (ctx) => {
    const shape = new Path2D('M-20 -10Q-21 -12 -18 -12.5C-8 -13 0 -14 8 -18Q17 -21 20 -17Q22 -13 20 0Q22 13 20 17Q17 21 8 18C0 14 -8 13 -18 12.5Q-21 12 -20 10Q-22 0 -20 -10Z')
    ctx.shadowColor = 'rgba(0,0,0,.95)'
    ctx.shadowBlur = 7
    ctx.shadowOffsetY = 9
    ctx.fillStyle = metal(ctx, 0, -19, 0, 19)
    ctx.fill(shape)
    ctx.shadowColor = 'transparent'
    ctx.save()
    ctx.clip(shape)
    // Reflejo oblicuo del neón y del techo
    ctx.fillStyle = metal(ctx, -20, -12, 20, 12, [[0, 'rgba(255,255,255,.5)'], [0.3, 'rgba(255,255,255,0)'], [0.62, 'rgba(0,0,0,.35)'], [0.78, 'rgba(57,255,20,.22)'], [1, 'rgba(0,0,0,.25)']])
    ctx.fillRect(-24, -24, 48, 48)
    ctx.lineWidth = 2.6
    ctx.strokeStyle = 'rgba(255,255,255,.75)'
    ctx.stroke(shape)
    ctx.restore()
    ctx.lineWidth = 1
    ctx.strokeStyle = '#08080a'
    ctx.stroke(shape)
    // Puente donde se engancha el jalador
    const bridge = new Path2D('M-13 -5Q-15 0 -13 5Q-11 6.5 -8 6H11Q15 5 15 0Q15 -5 11 -6H-8Q-11 -6.5 -13 -5Z')
    ctx.shadowColor = 'rgba(0,0,0,.8)'
    ctx.shadowBlur = 3
    ctx.shadowOffsetY = 2
    ctx.fillStyle = metal(ctx, 0, -6, 0, 6, [[0, '#ffffff'], [0.35, '#c4c4ca'], [0.6, '#5d5d65'], [1, '#b5b5bc']])
    ctx.fill(bridge)
    ctx.shadowColor = 'transparent'
    ctx.stroke(bridge)
    ctx.fillStyle = '#070708'
    ctx.beginPath()
    ctx.roundRect(-6, -2.6, 13, 5.2, 2.4)
    ctx.fill()
  })

/** Jalador: argolla y placa. El origen es el punto del que cuelga. */
const makePull = () =>
  sprite(44, 124, (ctx) => {
    ctx.shadowColor = 'rgba(0,0,0,.9)'
    ctx.shadowBlur = 6
    ctx.shadowOffsetY = 4
    ctx.lineWidth = 3.4
    ctx.strokeStyle = metal(ctx, -6, 0, 6, 0)
    ctx.beginPath()
    ctx.ellipse(0, 7, 5, 8, 0, 0, Math.PI * 2)
    ctx.stroke()
    const plate = new Path2D('M-6.5 11Q0 8 6.5 11L12 47Q12.5 56 0 56.5Q-12.5 56 -12 47Z')
    ctx.fillStyle = metal(ctx, -13, 10, 13, 56, [[0, '#ffffff'], [0.22, '#bcbcc3'], [0.4, '#6a6a72'], [0.5, '#e9e9ee'], [0.66, '#8c8c94'], [0.86, '#3b3b41'], [1, '#c9c9cf']])
    ctx.fill(plate)
    ctx.shadowColor = 'transparent'
    ctx.lineWidth = 1
    ctx.strokeStyle = '#08080a'
    ctx.stroke(plate)
    ctx.fillStyle = '#0b0b0d'
    ctx.beginPath()
    ctx.ellipse(0, 16.5, 3, 3.6, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-6.6, 26)
    ctx.lineTo(6.6, 26)
    ctx.lineTo(9.4, 46)
    ctx.quadraticCurveTo(9.4, 52, 0, 52.6)
    ctx.quadraticCurveTo(-9.4, 52, -9.4, 46)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,.45)'
    ctx.lineWidth = 0.7
    ctx.stroke()
  })

let parts: { tooth: Sprite; body: Sprite; pull: Sprite } | null = null

/** Cuánto se abren las hileras según la distancia al cursor. */
const gapAt = (d: number) => {
  const t = Math.min(Math.max((d - 8) / 80, 0), 1)
  return 10 * t * t * (3 - 2 * t)
}

function drawZip(ctx: Ctx, cssWidth: number, at: number, label: string, tilt: number) {
  parts ??= { tooth: makeTooth(), body: makeBody(), pull: makePull() }
  const { tooth, body, pull } = parts
  const put = (s: Sprite, x: number, y: number, turn = 0, flip = 1) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    ctx.scale(1, flip)
    ctx.drawImage(s.canvas, -s.w / 2, -s.h / 2, s.w, s.h)
    ctx.restore()
  }
  const width = cssWidth / SCALE
  const x = THUMB / 2 + (width - THUMB) * at
  ctx.clearRect(0, 0, cssWidth, HEIGHT)
  ctx.save()
  ctx.scale(SCALE, SCALE)

  for (const side of [-1, 1]) {
    // Tela negra a cada lado, con su costura
    const edge = (inset: number) => {
      ctx.lineTo(4, MID + side * inset)
      for (let px = Math.max(x, 4); px <= width - 4; px += 8) ctx.lineTo(px, MID + side * (inset + gapAt(px - x)))
      ctx.lineTo(width - 4, MID + side * (inset + gapAt(width - 4 - x)))
    }
    ctx.beginPath()
    edge(14)
    ctx.lineTo(width - 4, MID + side * (3 + gapAt(width - 4 - x)))
    for (let px = width - 4; px > x; px -= 8) ctx.lineTo(px, MID + side * (3 + gapAt(px - x)))
    ctx.lineTo(x, MID)
    ctx.lineTo(4, MID)
    ctx.fillStyle = '#0d0d0f'
    ctx.fill()
    ctx.beginPath()
    edge(11.8)
    ctx.setLineDash([3, 2.4])
    ctx.lineWidth = 0.8
    ctx.strokeStyle = '#55555c'
    ctx.stroke()
    ctx.setLineDash([])
  }
  // Luz que se cuela entre los dientes cerrados
  ctx.fillStyle = 'rgba(57,255,20,.6)'
  ctx.fillRect(8, MID - 2, Math.max(x - 8, 0), 4)

  for (let i = 0; ; i++) {
    const tx = 15 + (i * PITCH) / 2
    if (tx > width - 13) break
    const side = i % 2 ? 1 : -1
    const gap = gapAt(tx - x)
    const slope = gap ? Math.atan((gapAt(tx + 2 - x) - gapAt(tx - 2 - x)) / 4) : 0
    put(tooth, tx, MID + side * (3 + gap), side * slope, side < 0 ? 1 : -1)
  }

  ctx.strokeStyle = '#08080a'
  ctx.lineWidth = 1
  ctx.fillStyle = metal(ctx, 0, MID - 13, 0, MID + 13, STOPPER)
  const end = gapAt(width - 8 - x)
  ctx.beginPath()
  ctx.roundRect(3, MID - 13, 8, 26, 2)
  ctx.roundRect(width - 11, MID - end - 11, 7, 11, 2)
  ctx.roundRect(width - 11, MID + end, 7, 11, 2)
  ctx.fill()
  ctx.stroke()

  put(body, x, MID)
  ctx.save()
  ctx.translate(x, MID)
  ctx.rotate(tilt)
  ctx.scale(PULL, PULL)
  ctx.drawImage(pull.canvas, -pull.w / 2, -pull.h / 2, pull.w, pull.h)
  ctx.font = `${label.length > 2 ? 11 : 15}px Anton, Impact, sans-serif`
  ctx.textAlign = 'center'
  ctx.fillStyle = '#39ff14'
  ctx.fillText(label, 0, 46)
  ctx.restore()
  ctx.restore()
}

export interface ZipHandle {
  /** `at` de 0 a 1; `tilt` es la inclinación del jalador en radianes. */
  draw: (at: number, label: string, tilt: number) => void
}

/** Riel rápido: un cierre metálico. El control real es el `input` (children), invisible encima del dibujo. */
export function Zipper({ ref, children }: { ref: Ref<ZipHandle>; children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const last = useRef({ at: 0, label: '1', tilt: 0, width: 0 })

  useImperativeHandle(ref, () => ({
    draw(at, label, tilt) {
      const l = last.current
      if (Math.abs(at - l.at) < 0.0002 && label === l.label && Math.abs(tilt - l.tilt) < 0.003) return
      Object.assign(l, { at, label, tilt })
      if (l.width) drawZip(canvas.current!.getContext('2d')!, l.width, at, label, tilt)
    },
  }))

  useLayoutEffect(() => {
    const el = canvas.current!
    let alive = true
    const redraw = () => {
      const l = last.current
      if (alive && l.width) drawZip(el.getContext('2d')!, l.width, l.at, l.label, l.tilt)
    }
    const observer = new ResizeObserver(() => {
      const width = el.clientWidth
      if (width === last.current.width) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      el.width = Math.round(width * dpr)
      el.height = HEIGHT * dpr
      el.getContext('2d')!.setTransform(dpr, 0, 0, dpr, 0, 0)
      last.current.width = width
      redraw()
    })
    observer.observe(el)
    document.fonts?.ready.then(redraw)
    return () => {
      alive = false
      observer.disconnect()
    }
  }, [])

  return (
    <div className="relative mt-1.5 rounded-lg has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-neon" style={{ height: HEIGHT }}>
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden />
      {children}
    </div>
  )
}
