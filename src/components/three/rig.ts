import { createContext, useContext, useEffect, useMemo } from 'react'

/** Duración del viaje en segundos: apagado del CRT, dolly y llegada. */
export const TRAVEL = 2.1

/** Apertura en segundos: neón, spray y cámara que se aleja. Corre una vez por visita. */
export const INTRO = 3.6
let introPlayed = false
export const markIntroPlayed = () => {
  introPlayed = true
}

/** Estado por cuadro compartido por la escena. Se lee en useFrame, no provoca renders. */
export interface Rig {
  /** Línea de tiempo del viaje: 0 en el espejo, TRAVEL dentro del estudio. */
  t: number
  time: number
  /** Avance de la apertura, de 0 a INTRO. */
  intro: number
  /** Segundos desde que terminó la apertura: marca el 3, 2, 1. */
  show: number
  /** Dedo suavizado, de -1 a 1. */
  x: number
  /** Uniforms compartidos entre el cromo y el cristal. */
  sheen: { value: number }
  /** Encendido de la luz y avance del spray, de 0 a 1. */
  light: { value: number }
  paint: { value: number }
  /** 1 = efectos completos; 0 = modo ligero. */
  fx: { value: number }
}

export const createRig = (inside: boolean, reduced: boolean): Rig => ({
  t: inside ? TRAVEL : 0,
  time: 0,
  intro: inside || reduced || introPlayed ? INTRO : 0,
  show: 0,
  light: { value: 1 },
  paint: { value: 1 },
  x: 0,
  sheen: { value: -1 },
  fx: { value: 1 },
})

export const RigContext = createContext<Rig | null>(null)
export const useRig = () => useContext(RigContext)!

export const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1)
/** Avance de 0 a 1 entre dos momentos. */
export const between = (t: number, from: number, to: number) => clamp01((t - from) / (to - from))
export const ease = (v: number) => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2)

interface Disposable {
  dispose(): void
}

/** Crea recursos de GPU una vez y los libera al desmontar. */
export function useResources<T extends Record<string, Disposable>>(create: () => T): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const resources = useMemo(create, [])
  useEffect(() => () => Object.values(resources).forEach((resource) => resource.dispose()), [resources])
  return resources
}
