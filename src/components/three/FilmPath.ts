import { CatmullRomCurve3, Vector3, type Camera } from 'three'
import { FILM } from '../hero/film'
import { frameWall, graffitiColumn, type MirrorShot } from '../hero/framing'
import { between } from './rig'

/** Momentos de cada encuadre: muro completo, GAME, OVER y espejo. */
const TIMES = [0, FILM.on, FILM.on + 0.6, FILM.on + 1.45, FILM.on + 2.1, FILM.on + 2.85, FILM.throw + 0.25]
const ROLL = [0, 0, 0.07, 0.03, -0.07, -0.03, 0]

/** Recorrido de la cámara por el grafiti a pantalla completa. */
export class FilmPath {
  private key = ''
  private curve = new CatmullRomCurve3()
  private readonly point = new Vector3()
  private readonly rest = new Vector3()

  private build(aspect: number, shot: MirrorShot) {
    const x = graffitiColumn(shot.width)
    const wide = frameWall(aspect, 2.5, 2.7)
    const close = frameWall(aspect, 0.74, aspect > 1 ? 1.15 : 0.9)
    this.curve = new CatmullRomCurve3(
      [
        new Vector3(0, 1.2, wide),
        new Vector3(0, 1.25, wide * 0.86),
        new Vector3(-x, 1.62, close),
        new Vector3(-x, 0.85, close),
        new Vector3(x, 1.6, close),
        new Vector3(x, 0.95, close * 1.1),
        new Vector3(0, shot.y, shot.distance),
      ],
      false,
      'centripetal',
    )
  }

  apply(camera: Camera, t: number, aspect: number, shot: MirrorShot) {
    const key = `${aspect.toFixed(3)}/${shot.distance.toFixed(3)}/${shot.y.toFixed(3)}`
    if (key !== this.key) {
      this.key = key
      this.build(aspect, shot)
    }
    const last = TIMES.length - 1
    let i = 0
    while (i < last - 1 && t >= TIMES[i + 1]) i++
    const f = between(t, TIMES[i], TIMES[i + 1])
    const s = f * f * (3 - 2 * f)
    this.curve.getPoint((i + s) / last, this.point)
    // Al final se funde con el vaivén normal de la cámara, sin salto
    camera.position.lerpVectors(this.point, this.rest.copy(camera.position), between(t, FILM.slam, FILM.end))
    // Golpe de la estrella: sacudida corta que se apaga
    if (t > FILM.slam) {
      const shake = 0.05 * Math.exp(-(t - FILM.slam) * 7)
      camera.position.x += Math.sin(t * 95) * shake
      camera.position.y += Math.cos(t * 81) * shake
    }
    camera.rotation.set(0, 0, ROLL[i] + (ROLL[i + 1] - ROLL[i]) * s)
  }
}
