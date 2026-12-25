import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { TRAVEL, useRig } from './rig'

const SAMPLE = 75
const TARGET_FPS = 50
const LEVELS = [2, 1.5, 1.2, 1]

export const maxDpr = () => Math.min(window.devicePixelRatio, LEVELS[0])

/** Baja la resolución y luego los efectos si caen los FPS. Solo entre viajes, para que no se note. */
export function AutoQuality({ onDpr }: { onDpr: (dpr: number) => void }) {
  const rig = useRig()
  const state = useRef({ level: 0, frames: 0, elapsed: 0, before: 0, warmup: 1.5, done: false })

  useFrame(({ setDpr }, delta) => {
    const s = state.current
    const still = rig.t === 0 || rig.t === TRAVEL
    // Los primeros segundos (compilar, descargar) y las pausas no cuentan
    if (s.done || !still || delta > 0.25) {
      s.frames = s.elapsed = 0
      return
    }
    if (s.warmup > 0) {
      s.warmup -= delta
      return
    }
    s.frames++
    s.elapsed += delta
    if (s.frames < SAMPLE) return
    const fps = s.frames / s.elapsed
    s.frames = s.elapsed = 0

    const apply = (level: number) => {
      s.level = level
      s.warmup = 0.4
      rig.fx.value = level >= 2 ? 0 : 1
      const dpr = Math.min(window.devicePixelRatio, LEVELS[level])
      // Dentro del cuadro para que no parpadee; el estado evita que otro render lo deshaga
      setDpr(dpr)
      onDpr(dpr)
    }

    if (s.before > 0 && fps < s.before * 1.08) {
      // Bajar no ayudó: el límite es del teléfono (p. ej. ahorro de batería a 30 FPS)
      s.done = true
      apply(s.level - 1)
      return
    }
    s.before = 0
    if (fps >= TARGET_FPS) return
    let next = s.level + 1
    while (next < LEVELS.length - 1 && LEVELS[next] >= window.devicePixelRatio) next++
    if (next >= LEVELS.length) s.done = true
    else {
      s.before = fps
      apply(next)
    }
  })
  return null
}
