import { useEffect, useState } from 'react'
import { useThree } from '@react-three/fiber'
import {
  Camera,
  CanvasTexture,
  LinearMipmapLinearFilter,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderTarget,
  type Texture,
  type WebGLRenderer,
} from 'three'
import { DROPS } from '../../data/drops'

/** Pinta un shader costoso una sola vez en una textura: concreto detallado sin costo por cuadro. */
function bake(gl: WebGLRenderer, fragmentShader: string, w: number, h: number) {
  const target = new WebGLRenderTarget(w, h, {
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    depthBuffer: false,
    anisotropy: 4,
  })
  const material = new ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader,
    depthTest: false,
  })
  const quad = new Mesh(new PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  const previous = gl.getRenderTarget()
  gl.setRenderTarget(target)
  gl.render(quad, new Camera())
  gl.setRenderTarget(previous)
  quad.geometry.dispose()
  material.dispose()
  return target
}

export function useBaked(fragment: string, w: number, h: number): Texture | null {
  const gl = useThree((state) => state.gl)
  const [texture, setTexture] = useState<Texture | null>(null)
  useEffect(() => {
    const target = bake(gl, fragment, w, h)
    setTexture(target.texture)
    return () => target.dispose()
  }, [gl, fragment, w, h])
  return texture
}

function canvas(w: number, h: number) {
  const element = document.createElement('canvas')
  element.width = w
  element.height = h
  return [element, element.getContext('2d')!] as const
}

/** Escribe una línea ajustada a un ancho exacto. */
function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, font: (px: number) => string) {
  ctx.font = font(100)
  ctx.font = font((100 * width) / ctx.measureText(text).width)
  ctx.fillText(text, x, y)
}

const MONO = (px: number) => `700 ${px}px "JetBrains Mono Variable", monospace`
const ANTON = (px: number) => `400 ${px}px Anton, Impact, sans-serif`

export function screenTexture(aspect: number) {
  const width = Math.round(1027 * aspect)
  const wide = width > 700
  const [element, ctx] = canvas(width, 1027)
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, width, 1027)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#f4f4f5'
  fitText(ctx, 'CONTINUE?', width / 2, 366, wide ? 640 : 540, ANTON)
  fitText(ctx, 'TAP TO ENTER STUDIO', width / 2, 444, wide ? 600 : 536, MONO)
  return new CanvasTexture(element)
}

/** Números 1, 2 y 3 de la cuenta que revela cada prenda. */
export function digitsTexture() {
  const [element, ctx] = canvas(768, 300)
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, 768, 300)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#f4f4f5'
  ctx.font = ANTON(270)
  for (let i = 0; i < 3; i++) ctx.fillText(String(i + 1), i * 256 + 128, 268)
  return new CanvasTexture(element)
}

/** Tijeras de barbero grabadas: sombra del corte y filo iluminado. */
export function scissorsTexture() {
  const [element, ctx] = canvas(512, 144)
  const half = (flip: number) => {
    ctx.save()
    ctx.translate(236, 72)
    ctx.scale(1, flip)
    ctx.rotate(0.13)
    // Hoja
    ctx.beginPath()
    ctx.moveTo(-20, -9)
    ctx.lineTo(120, -8)
    ctx.quadraticCurveTo(215, -4, 246, 6)
    ctx.lineTo(-10, 8)
    ctx.closePath()
    ctx.fill()
    // Brazo
    ctx.beginPath()
    ctx.moveTo(-8, -6)
    ctx.quadraticCurveTo(-70, -2, -112, -10)
    ctx.lineTo(-112, 4)
    ctx.quadraticCurveTo(-66, 12, -8, 8)
    ctx.closePath()
    ctx.fill()
    // Ojo
    ctx.lineWidth = 10
    ctx.beginPath()
    ctx.ellipse(-150, -8, 40, 25, 0, 0, Math.PI * 2)
    ctx.stroke()
    // Apoyo del meñique, solo en una mitad como en las tijeras de barbero
    if (flip < 0) {
      ctx.lineWidth = 8
      ctx.beginPath()
      ctx.moveTo(-188, -14)
      ctx.quadraticCurveTo(-208, -22, -222, -12)
      ctx.stroke()
    }
    ctx.restore()
  }
  const draw = (color: string, dx: number, dy: number) => {
    ctx.save()
    ctx.translate(dx, dy)
    ctx.fillStyle = ctx.strokeStyle = color
    half(1)
    half(-1)
    ctx.restore()
  }
  draw('rgba(255,255,255,.85)', 2, 3)
  draw('#101013', 0, 0)
  ctx.fillStyle = '#c9cad0'
  ctx.beginPath()
  ctx.arc(236, 72, 7, 0, Math.PI * 2)
  ctx.fill()
  const texture = new CanvasTexture(element)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

/** Copia en papel, blanco y negro con flash directo y su pie impreso. */
export async function printTexture(src: string, caption: [string, string], tone: { gamma: number; gain: number }) {
  const image = new Image()
  image.src = src
  await image.decode()
  const [element, ctx] = canvas(600, 780)
  ctx.fillStyle = '#e6e6e3'
  ctx.fillRect(0, 0, 600, 780)

  const box = { x: 26, y: 26, w: 548, h: 648 }
  const scale = Math.max(box.w / image.width, box.h / image.height)
  const [photo, pctx] = canvas(box.w, box.h)
  pctx.imageSmoothingQuality = 'high'
  pctx.drawImage(image, (box.w - image.width * scale) / 2, 0, image.width * scale, image.height * scale)
  // Píxel a píxel: Safari no admite ctx.filter
  const pixels = pctx.getImageData(0, 0, box.w, box.h)
  const data = pixels.data
  for (let i = 0; i < data.length; i += 4) {
    const x = ((i / 4) % box.w) / box.w - 0.5
    const y = Math.floor(i / 4 / box.w) / box.h - 0.42
    let v = (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255
    v = v ** tone.gamma
    v = (v + 0.6 * (v * v * (3 - 2 * v) - v)) * tone.gain
    v *= 1.06 - 0.95 * (x * x + y * y)
    v += (Math.random() - 0.5) * 0.05
    data[i] = data[i + 1] = data[i + 2] = Math.max(0.03, v) * 255
  }
  pctx.putImageData(pixels, 0, 0)
  ctx.drawImage(photo, box.x, box.y)

  ctx.fillStyle = '#121215'
  ctx.textBaseline = 'middle'
  ctx.font = MONO(30)
  ctx.fillText(`${caption[0]} //`, 28, 728)
  ctx.textAlign = 'right'
  ctx.font = ANTON(56)
  ctx.fillText(caption[1], 572, 728)
  const texture = new CanvasTexture(element)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export interface Piece {
  code: string
  texture: Texture
  aspect: number
}

const PIECES = 7

/** Prendas disponibles, enteras y nítidas, en orden de catálogo: camisas, deportivas y hoodies. Cambian en cada visita. */
function pickPieces() {
  const pool = DROPS.filter(
    ({ status, category, frontImage }) =>
      status === 'disponible' &&
      (category === 'camisas' || category === 'hoodies' || category === 'deportivo') &&
      frontImage!.height >= 560 &&
      !frontImage!.cropped,
  )
  const step = Math.max(Math.floor(pool.length / PIECES), 1)
  const start = Math.floor(Math.random() * step)
  return pool.filter((_, i) => i >= start && (i - start) % step === 0).slice(0, PIECES)
}

/** Descarga las prendas cuando el espejo ya se ve, para no competir con la portada. */
export function usePieces(enabled: boolean): Piece[] {
  const [pieces, setPieces] = useState<Piece[]>([])
  useEffect(() => {
    if (!enabled) return
    let active = true
    let loaded: Piece[] = []
    const loader = new TextureLoader()
    void Promise.allSettled(
      pickPieces().map(async ({ code, frontImage }): Promise<Piece> => {
        const texture = await loader.loadAsync(frontImage!.src)
        texture.colorSpace = SRGBColorSpace
        return { code, texture, aspect: frontImage!.width / frontImage!.height }
      }),
    ).then((results) => {
      loaded = results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []))
      if (active) setPieces(loaded)
      else loaded.forEach((piece) => piece.texture.dispose())
    })
    return () => {
      active = false
      loaded.forEach((piece) => piece.texture.dispose())
    }
  }, [enabled])
  return pieces
}
