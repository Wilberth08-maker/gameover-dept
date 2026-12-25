/**
 * Encuadre de la cámara calculado a partir del espacio libre en pantalla.
 * Lo comparten el HTML (zonas táctiles) y la escena 3D, así siempre coinciden.
 * No importa three.js: vive en el paquete principal.
 */
export const FOV = 42
const TAN = Math.tan((FOV * Math.PI) / 360)

/** Medidas del espejo en metros; el suelo está en y = 0. */
export const MIRROR = { width: 1.16, height: 1.86, side: 0.1, top: 0.12, bottom: 0.2, base: 0.05, starTop: 2.15 }
export const GLASS = {
  width: MIRROR.width - MIRROR.side * 2,
  height: MIRROR.height - MIRROR.top - MIRROR.bottom,
  y: MIRROR.base + MIRROR.bottom + (MIRROR.height - MIRROR.top - MIRROR.bottom) / 2,
}

export const PHOTO = { width: 0.94, height: 1.222, x: 0.51, bottom: 0.55, z: -7 }
export const RACK = { y: 2.6, z: -8.7, width: 2.5, drop: 0.98 }

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

export interface Shot {
  /** Distancia de la cámara al plano encuadrado. */
  distance: number
  y: number
  /** Zona táctil en píxeles, relativa al escenario. */
  hit: Box
}

/** `close`: primer plano de la estrella con el que abre la portada. */
export type MirrorShot = Shot & { close: { distance: number; y: number } }
const CLOSE = 0.36

/** `top` y `bottom`: límites en píxeles del espacio libre para el espejo. */
export function frameMirror(w: number, h: number, top: number, bottom: number): MirrorShot {
  const fit = (bottom - top) / (MIRROR.starTop + 0.02)
  // En pantallas bajas el espejo se recorta por abajo antes que volverse ilegible
  const scale = Math.max(fit, (Math.min(w, 390) * 0.46) / MIRROR.width)
  const limited = Math.min(scale, (w * 0.8) / MIRROR.width)
  const y = MIRROR.starTop - (h / 2 - top) / limited
  const width = MIRROR.width * limited
  const distance = h / limited / (2 * TAN)
  const center = (top + bottom) / 2
  return {
    distance,
    y,
    close: { distance: distance * CLOSE, y: MIRROR.base + MIRROR.height - 0.045 - ((h / 2 - center) * CLOSE) / limited },
    hit: { left: (w - width) / 2, top, width, height: Math.min(bottom - top, MIRROR.starTop * limited) },
  }
}

/** Zona de la prenda en el cristal; `limit` es el borde superior de los botones de la portada. */
export function glassPiece(mirror: Box, limit: number): Box {
  const scale = mirror.width / MIRROR.width
  const bottomOfGlass = mirror.top + (MIRROR.starTop - (GLASS.y - GLASS.height / 2)) * scale
  const width = GLASS.width * scale * 0.86
  const top = bottomOfGlass - GLASS.height * scale * 0.525
  const bottom = Math.min(bottomOfGlass - GLASS.height * scale * 0.04, limit)
  return { left: mirror.left + (mirror.width - width) / 2, top, width, height: Math.max(bottom - top, 44) }
}

/** Las dos fotos llenan el ancho y se apoyan justo encima de sus botones. */
export function frameRoom(w: number, h: number, bottom: number): Shot & { pair: number } {
  const pairWidth = PHOTO.x * 2 + PHOTO.width
  const scale = Math.min((w * 0.93) / pairWidth, (h * 0.34) / PHOTO.height)
  const distance = h / scale / (2 * TAN)
  const y = PHOTO.bottom + (bottom - h / 2) / scale
  const far = h / (2 * TAN * (distance + PHOTO.z - RACK.z))
  const width = Math.min(RACK.width * far, w)
  return {
    distance,
    y,
    pair: pairWidth * scale,
    hit: { left: (w - width) / 2, top: h / 2 - (RACK.y - y) * far, width, height: RACK.drop * far * 0.95 },
  }
}
