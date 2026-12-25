import { ExtrudeGeometry, Path, Shape, type BufferGeometry, type ExtrudeGeometryOptions } from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { GO_COUNTER_PATH, GO_STAR_PATH } from '../brand/logoPath'

/** Rectángulo redondeado centrado en (0, cy). */
export function roundedRect<T extends Path>(path: T, w: number, h: number, r: number, cy = 0): T {
  const x = w / 2
  const y = h / 2
  path.moveTo(-x + r, cy - y)
  path.lineTo(x - r, cy - y)
  path.absarc(x - r, cy - y + r, r, -Math.PI / 2, 0, false)
  path.lineTo(x, cy + y - r)
  path.absarc(x - r, cy + y - r, r, 0, Math.PI / 2, false)
  path.lineTo(-x + r, cy + y)
  path.absarc(-x + r, cy + y - r, r, Math.PI / 2, Math.PI, false)
  path.lineTo(-x, cy - y + r)
  path.absarc(-x + r, cy - y + r, r, Math.PI, Math.PI * 1.5, false)
  return path
}

/** Extrusión biselada y con bordes suaves, apoyada en z = 0. */
export function bevelled(shape: Shape, options: ExtrudeGeometryOptions): BufferGeometry {
  const extruded = new ExtrudeGeometry(shape, { bevelSegments: 4, curveSegments: 16, ...options })
  extruded.translate(0, 0, options.bevelThickness ?? 0)
  const smooth = toCreasedNormals(extruded, 0.7)
  if (smooth !== extruded) extruded.dispose()
  return smooth
}

/** Marco rectangular: exterior e interior con su propio centro vertical. */
export function ring(
  outer: { w: number; h: number; r: number; cy?: number },
  inner: { w: number; h: number; r: number; cy?: number },
  depth: number,
  bevel: number,
) {
  const shape = roundedRect(new Shape(), outer.w - bevel * 2, outer.h - bevel * 2, outer.r, outer.cy)
  shape.holes.push(roundedRect(new Path(), inner.w + bevel * 2, inner.h + bevel * 2, inner.r, inner.cy))
  return bevelled(shape, { depth, bevelSize: bevel, bevelThickness: bevel })
}

/** Lee los trazados del logo (solo comandos absolutos M, L, C, Z) centrados y con ancho 1. */
function logoPath<T extends Path>(path: T, d: string): T {
  const k = 1 / 407.5
  const x = (v: string) => (Number(v) - 215.3) * k
  const y = (v: string) => (151.5 - Number(v)) * k
  for (const [, command, rest] of d.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = rest.trim().split(/[\s,]+/)
    const step = command === 'C' ? 6 : 2
    if (command === 'Z') continue
    for (let i = 0; i + step <= n.length; i += step) {
      if (command === 'M') path.moveTo(x(n[i]), y(n[i + 1]))
      else if (command === 'L') path.lineTo(x(n[i]), y(n[i + 1]))
      else path.bezierCurveTo(x(n[i]), y(n[i + 1]), x(n[i + 2]), y(n[i + 3]), x(n[i + 4]), y(n[i + 5]))
    }
  }
  return path
}

/** Estrella GO en relieve, ancho 1. */
export function starGeometry(): BufferGeometry {
  const shape = logoPath(new Shape(), GO_STAR_PATH)
  shape.holes.push(logoPath(new Path(), GO_COUNTER_PATH))
  const geometry = bevelled(shape, { depth: 0.03, bevelSize: 0.006, bevelThickness: 0.016 })
  // Cara ligeramente abombada: una cara plana refleja un solo tono y no se lee como cromo
  const position = geometry.attributes.position
  const normal = geometry.attributes.normal
  for (let i = 0; i < normal.count; i++) {
    if (normal.getZ(i) < 0.95) continue
    const nx = position.getX(i) * 0.7
    const ny = position.getY(i) * 2.6
    const length = Math.hypot(nx, ny, 1)
    normal.setXYZ(i, nx / length, ny / length, 1 / length)
  }
  return geometry
}
