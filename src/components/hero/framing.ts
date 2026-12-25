/**
 * Encuadre de la cámara calculado a partir del espacio libre en pantalla.
 * Lo comparten el HTML (zonas táctiles) y la escena 3D, así siempre coinciden.
 * No importa three.js: vive en el paquete principal.
 */
export const FOV = 42
const TAN = Math.tan((FOV * Math.PI) / 360)

/** Medidas del espejo en metros; el suelo está en y = 0. */
export const MIRROR = { height: 1.86, side: 0.1, top: 0.12, bottom: 0.2, base: 0.05, starTop: 2.15 }
const GLASS_HEIGHT = MIRROR.height - MIRROR.top - MIRROR.bottom
export const GLASS = { height: GLASS_HEIGHT, y: MIRROR.base + MIRROR.bottom + GLASS_HEIGHT / 2 }

/** Angosto en vertical; ancho en computadora y pantallas horizontales. */
export const mirrorWidth = (w: number, h: number) => (w > h * 1.05 ? 1.8 : 1.16)
/** Alto de la prenda como fracción del cristal. */
export const garmentHeight = (width: number) => (width > 1.5 ? 0.76 : 0.42)
/** Del centro a cada columna de grafiti. */
export const graffitiColumn = (width: number) => width / 2 + 0.265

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

/** `overlap`: píxeles del espejo que quedan detrás de los botones en pantallas bajas. */
export type MirrorShot = Shot & { width: number; overlap: number }

/** `top` y `bottom`: límites en píxeles del espacio libre para el espejo. */
export function frameMirror(w: number, h: number, top: number, bottom: number): MirrorShot {
  const mirror = mirrorWidth(w, h)
  const fit = (bottom - top) / (MIRROR.starTop + 0.02)
  // En pantallas bajas el espejo se recorta por abajo antes que volverse ilegible
  const scale = Math.max(fit, (Math.min(w, 390) * 0.42) / mirror)
  const limited = Math.min(scale, (w * 0.8) / mirror)
  const y = MIRROR.starTop - (h / 2 - top) / limited
  const width = mirror * limited
  return {
    distance: h / limited / (2 * TAN),
    y,
    width: mirror,
    overlap: Math.max(top + MIRROR.starTop * limited - bottom, 0),
    hit: { left: (w - width) / 2, top, width, height: Math.min(bottom - top, MIRROR.starTop * limited) },
  }
}

/** Zona de la prenda en el cristal; `limit` es el borde superior de los botones de la portada. */
export function glassPiece({ hit: mirror, width: meters }: MirrorShot, limit: number): Box {
  const scale = mirror.width / meters
  const bottomOfGlass = mirror.top + (MIRROR.starTop - (GLASS.y - GLASS.height / 2)) * scale
  const width = 0.96 * scale * 0.86
  const top = bottomOfGlass - GLASS.height * scale * (garmentHeight(meters) + 0.12)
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

/** Encuadre de cine: caja del muro, en metros, que debe caber completa a pantalla completa. */
export function frameWall(aspect: number, width: number, height: number) {
  return Math.max(height, width / aspect) / (2 * TAN)
}
