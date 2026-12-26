/** Puntos de 0 a 1 sobre la foto completa. */
export type Point = [number, number]

export const MIN_POINTS = 3
export const MAX_POINTS = 40

export const isNeck = (value: unknown): value is Point[] =>
  Array.isArray(value) &&
  value.length >= MIN_POINTS &&
  value.length <= MAX_POINTS &&
  value.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === 'number' && v >= 0 && v <= 1)) &&
  value.every((p, i) => i === 0 || p[0] > value[i - 1][0])

/** Curva suave que pasa por cada toque sin subir ni bajar de más entre dos puntos (Fritsch-Carlson). */
export function smoothNeck(points: Point[], steps = 6): Point[] {
  const n = points.length
  if (n < 3) return points
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]))
  const tangent = points.map((_, i) => {
    if (i === 0) return slope[0]
    if (i === n - 1) return slope[n - 2]
    const [a, b] = [slope[i - 1], slope[i]]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  const curve: Point[] = []
  for (let i = 0; i < n - 1; i++) {
    const [[x0, y0], [x1, y1]] = [points[i], points[i + 1]]
    const h = x1 - x0
    for (let k = 0; k < steps; k++) {
      const u = k / steps
      const [u2, u3] = [u * u, u * u * u]
      curve.push([x0 + h * u, (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * h * tangent[i] + (3 * u2 - 2 * u3) * y1 + (u3 - u2) * h * tangent[i + 1]])
    }
  }
  return [...curve, points[n - 1]]
}
