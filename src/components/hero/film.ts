/** Guion de la apertura, en segundos. Lo comparten la cámara, la luz, el spray y el sonido. */
export const FILM = {
  /** A oscuras, alguien agita la lata. */
  shake: 0.15,
  /** Intentos de encender el neón: inicio, duración y brillo. Menos de 3 destellos por segundo. */
  tries: [
    [1.3, 0.09, 0.5],
    [1.85, 0.07, 0.35],
    [2.4, 0.2, 0.75],
  ],
  on: 2.95,
  paint: [3.05, 6.1],
  /** La estrella sale de la cámara y golpea el marco. */
  throw: 6.15,
  slam: 6.65,
  screen: [6.8, 7.25],
  /** Entran los botones, la barra y el Dock. */
  ui: 7.05,
  end: 7.6,
} as const

export type FilmState = 'gate' | 'playing' | 'done'

const between = (t: number, from: number, to: number) => Math.min(Math.max((t - from) / (to - from), 0), 1)

/** Brillo de la escena: casi a oscuras, intentos fallidos, encendido y golpe de la estrella. */
export function filmLight(t: number) {
  let light = 0.05
  for (const [start, length, level] of FILM.tries) {
    light = Math.max(light, level * between(t, start, start + 0.03) * (1 - between(t, start + length, start + length + 0.12)))
  }
  light = Math.max(light, between(t, FILM.on, FILM.on + 0.12))
  if (t > FILM.slam) light += 0.55 * Math.exp(-(t - FILM.slam) * 5) * (1 - between(t, FILM.end - 0.3, FILM.end))
  return light
}
