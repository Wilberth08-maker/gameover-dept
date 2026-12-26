/** Lo plano del video: la pantalla del teléfono y los textos encima de la escena. */
import { between, clamp01, CLOSING, CUES, easeOut, HEIGHT, SHOTS, TITLES, WIDTH } from './script'

const BONE = '#f4f4f5'
const NEON = '#39ff14'
const ANTON = (px: number) => `400 ${px}px Anton`
const MONO = (px: number) => `700 ${px}px "JetBrains Mono Variable"`

/** Pantalla: franja de la hora y, debajo, la toma. Medidas de la app (390 x 844) al doble. */
export const SCREEN = { width: 780, height: 1688, bar: 88 }

let fade = { x: 0, y: 0, power: 0 }
export function drawScreen(ctx: CanvasRenderingContext2D, images: [ImageBitmap | null, number][], touch: [number, number] | null | undefined, fresh: boolean) {
  const { width, height, bar } = SCREEN
  // En las partes aceleradas se promedian las fotos que caben en el cuadro: el movimiento no brinca
  let sum = 0
  for (const [image, weight] of images) if (image) {
    sum += weight
    ctx.globalAlpha = weight / sum
    ctx.drawImage(image, 0, bar, width, height - bar)
  }
  ctx.globalAlpha = 1
  ctx.fillStyle = '#09090b'
  ctx.fillRect(0, 0, width, bar)
  ctx.fillStyle = BONE
  ctx.font = MONO(29)
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillText('9:41', 74, 52)
  ctx.strokeStyle = BONE
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(652, 40, 46, 24, 7)
  ctx.stroke()
  ctx.beginPath()
  ctx.roundRect(657, 45, 30, 14, 3)
  ctx.fill()
  ctx.fillStyle = '#000'
  ctx.beginPath()
  ctx.arc(width / 2, 48, 17, 0, Math.PI * 2)
  ctx.fill()

  // Dedo: círculo neón que se apaga al levantarse
  if (fresh) fade = { x: 0, y: 0, power: 0 }
  if (touch) fade = { x: touch[0] * 2, y: touch[1] * 2 + bar, power: Math.min(1, fade.power + 0.25) }
  else fade.power = Math.max(0, fade.power - 0.09)
  if (!fade.power) return
  const grow = touch ? 1 : 1 + (1 - fade.power) * 0.6
  ctx.save()
  ctx.globalAlpha = fade.power
  ctx.beginPath()
  ctx.arc(fade.x, fade.y, 40 * grow, 0, Math.PI * 2)
  ctx.fillStyle = 'rgb(57 255 20 / .2)'
  ctx.fill()
  ctx.lineWidth = 5
  ctx.strokeStyle = NEON
  ctx.shadowColor = NEON
  ctx.shadowBlur = 22
  ctx.stroke()
  ctx.restore()
}

/** El mismo desgaste de pintura que usan los títulos de la web. */
let wear: HTMLImageElement | null = null
export async function loadWear() {
  await Promise.all([document.fonts.load(ANTON(100)), document.fonts.load(MONO(30))])
  const url = getComputedStyle(document.documentElement).getPropertyValue('--wear').trim().replace(/^url\(["']?/, '').replace(/["']?\)$/, '')
  const image = new Image()
  image.src = url.replace(/\\(["'])/g, '$1')
  await image.decode()
  wear = image
}

const painted = new Map<string, HTMLCanvasElement>()
/** Línea de pintura gastada, ajustada a un ancho. Se dibuja una sola vez. */
function line(text: string, width: number, color: string, limit = 330) {
  const key = `${text}${width}${color}`
  const known = painted.get(key)
  if (known) return known
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  ctx.font = ANTON(100)
  const size = Math.min((100 * width) / ctx.measureText(text).width, limit)
  ctx.font = ANTON(size)
  canvas.width = Math.ceil(ctx.measureText(text).width) + 8
  canvas.height = Math.ceil(size * 1.2)
  ctx.font = ANTON(size)
  ctx.fillStyle = color
  ctx.textBaseline = 'alphabetic'
  // Arriba queda espacio para la tilde
  ctx.fillText(text, 4, size * 1.1)
  if (wear) {
    ctx.globalCompositeOperation = 'destination-in'
    const pattern = ctx.createPattern(wear, 'repeat')!
    pattern.setTransform(new DOMMatrix().scale(2.1))
    ctx.fillStyle = pattern
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    // Debajo queda pintura tenue: el desgaste se nota y la palabra se lee de un vistazo
    ctx.globalCompositeOperation = 'destination-over'
    ctx.globalAlpha = 0.5
    ctx.fillStyle = color
    ctx.fillText(text, 4, size * 1.1)
  }
  painted.set(key, canvas)
  return canvas
}

/** Entra de golpe desde abajo de su propio renglón y sale hacia arriba. */
function slam(ctx: CanvasRenderingContext2D, image: HTMLCanvasElement, y: number, enter: number, leave: number) {
  if (enter <= 0 || leave >= 1) return
  const x = (WIDTH - image.width) / 2
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, y - 6, WIDTH, image.height + 12)
  ctx.clip()
  ctx.shadowColor = 'rgb(0 0 0 / .75)'
  ctx.shadowBlur = 26
  ctx.drawImage(image, x, y + (1 - easeOut(enter)) * image.height * 1.05 - leave * leave * image.height * 1.1)
  ctx.restore()
}

/** Arriba quedan 200 px libres: ahí Instagram pone sus botones. */
const TOP = 158

let grain: HTMLCanvasElement | null = null
function noise() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 512 })
  const ctx = canvas.getContext('2d')!
  const data = ctx.createImageData(512, 512)
  for (let i = 0; i < data.data.length; i += 4) {
    data.data[i] = data.data[i + 1] = data.data[i + 2] = Math.random() * 255
    data.data[i + 3] = 13
  }
  ctx.putImageData(data, 0, 0)
  return canvas
}

export function compose(ctx: CanvasRenderingContext2D, scene: HTMLCanvasElement, t: number, scale: number) {
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.globalAlpha = 1
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(scene, 0, 0, WIDTH, HEIGHT)

  // Oscurece la franja de los títulos: el teléfono y el muro no compiten con ellos
  const shade = ctx.createLinearGradient(0, 0, 0, 640)
  shade.addColorStop(0, 'rgb(5 5 6 / .82)')
  shade.addColorStop(0.62, 'rgb(5 5 6 / .5)')
  shade.addColorStop(1, 'rgb(5 5 6 / 0)')
  ctx.globalAlpha = 1 - between(t, CUES.away, CUES.away + 0.4)
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, WIDTH, 640)
  ctx.globalAlpha = 1

  for (const { from, to, lines } of TITLES) {
    if (t < from || t >= to) continue
    let y = TOP
    lines.forEach((text, i) => {
      const image = line(text, lines.length > 1 ? 700 : 800, BONE, lines.length > 1 ? 158 : 270)
      slam(ctx, image, y, between(t, from + i * 0.09, from + i * 0.09 + 0.26), between(t, to - 0.16 + i * 0.03, to - 0.02))
      y += (image.height / 1.2) * 0.98
    })
  }

  if (t > CLOSING.name - 0.1) {
    const under = ctx.createLinearGradient(0, 880, 0, HEIGHT)
    under.addColorStop(0, 'rgb(5 5 6 / 0)')
    under.addColorStop(0.25, 'rgb(5 5 6 / .86)')
    under.addColorStop(1, 'rgb(5 5 6 / .94)')
    ctx.globalAlpha = between(t, CLOSING.name - 0.1, CLOSING.name + 0.25)
    ctx.fillStyle = under
    ctx.fillRect(0, 880, WIDTH, HEIGHT - 880)
    ctx.globalAlpha = 1
    slam(ctx, line('GAME OVER DEPT.', 900, BONE), 1090, between(t, CLOSING.name, CLOSING.name + 0.28), 0)
    slam(ctx, line('LINK EN BIO', 520, NEON), 1300, between(t, CLOSING.link, CLOSING.link + 0.28), 0)
  }

  // Destello de cámara en cada corte de lugar, menos en el apagón: nunca más de dos por segundo
  const flash = SHOTS.filter(({ from, take }, i) => from > 0 && from !== CUES.dark && t >= from && take !== SHOTS[i - 1].take).reduce((top, { from }) => Math.max(top, Math.exp(-(t - from) * 16)), 0)
  if (flash > 0.02) {
    ctx.fillStyle = `rgb(235 255 230 / ${(flash * 0.42).toFixed(3)})`
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
  }

  grain ??= noise()
  const step = Math.round(t * 60)
  const [dx, dy] = [(step * 197) % 512, (step * 331) % 512]
  for (let x = -dx; x < WIDTH; x += 512) for (let y = -dy; y < HEIGHT; y += 512) ctx.drawImage(grain, x, y)

  // Solo abre desde negro: el cierre se queda a la vista para que alcancen a leer el enlace
  const dim = 1 - clamp01(t / 0.12)
  if (dim > 0) {
    ctx.fillStyle = `rgb(0 0 0 / ${dim})`
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
  }
}
