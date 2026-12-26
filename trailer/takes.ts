import { FPS, SHOTS } from './script'

export interface Take {
  frames: number
  from: number
  fps: number
  touches: ([number, number] | null)[]
}

/** Tomas grabadas de la app. Los cuadros se piden de uno en uno: tenerlos todos no cabría en 8 GB. */
export class Takes {
  private info = new Map<string, Take>()
  private images = new Map<string, Promise<ImageBitmap | null>>()
  private done = new Map<string, ImageBitmap>()

  async load() {
    for (const name of new Set(SHOTS.map((shot) => shot.take))) {
      const info = await fetch(`/trailer/takes/${name}/take.json`).then((res) => res.json()).catch(() => null)
      if (!info) throw new Error(`Falta la toma "${name}"`)
      this.info.set(name, info)
    }
  }

  index(name: string, seconds: number) {
    const { from, frames } = this.info.get(name)!
    return Math.min(Math.max(Math.round((seconds - from) * FPS), 0), frames - 1)
  }

  /** Fotos que cubre un cuadro del video y cuánto pesa cada una. En tiempo real, una sola. */
  blend(name: string, seconds: number, speed: number): [number, number][] {
    if (speed < 1.15) return [[this.index(name, seconds), 1]]
    const { from, frames } = this.info.get(name)!
    const at = (seconds - from) * FPS
    const [a, b] = [at - speed / 2, at + speed / 2]
    const parts: [number, number][] = []
    for (let i = Math.round(a); i - 0.5 < b; i++) {
      const weight = Math.min(i + 0.5, b) - Math.max(i - 0.5, a)
      if (weight > 0.02 && i >= 0 && i < frames) parts.push([i, weight])
    }
    return parts.length ? parts : [[this.index(name, seconds), 1]]
  }

  touch(name: string, index: number) {
    return this.info.get(name)!.touches[index]
  }

  /** `width` reduce la foto al decodificar: la vista previa no necesita la completa. */
  image(name: string, index: number, width?: number) {
    const key = `${name}/${index}/${width ?? ''}`
    let image = this.images.get(key)
    if (!image) {
      image = fetch(`/trailer/takes/${name}/${String(index).padStart(4, '0')}.jpg`)
        .then((res) => res.blob())
        .then((blob) => createImageBitmap(blob, width ? { resizeWidth: width, resizeQuality: 'medium' } : undefined))
        .then((bitmap) => {
          if (this.images.has(key)) this.done.set(key, bitmap)
          return bitmap
        })
        .catch(() => null)
      this.images.set(key, image)
      const limit = width ? 80 : 8
      for (const old of this.images.keys()) {
        if (this.images.size <= limit) break
        this.images.delete(old)
        this.done.get(old)?.close()
        this.done.delete(old)
      }
    }
    return image
  }

  /** Solo si ya llegó: la vista previa nunca espera. */
  ready(name: string, index: number, width: number) {
    return this.done.get(`${name}/${index}/${width}`) ?? null
  }

  clear() {
    for (const bitmap of this.done.values()) bitmap.close()
    this.images.clear()
    this.done.clear()
  }
}
