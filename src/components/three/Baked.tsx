import { useEffect, useMemo } from 'react'
import type { ThreeElements } from '@react-three/fiber'
import { bakedMaterial } from './materials'
import { useBaked } from './textures'

type BakedProps = Omit<ThreeElements['mesh'], 'args'> & {
  fragment: string
  /** Resolución de la textura. */
  resolution: [number, number]
  /** Plano en metros; se omite si la malla trae su propia geometría. */
  size?: [number, number]
}

/** Superficie con la iluminación pintada una sola vez al montar. */
export function Baked({ fragment, resolution, size, ...mesh }: BakedProps) {
  const texture = useBaked(fragment, resolution[0], resolution[1])
  const material = useMemo(() => (texture ? bakedMaterial(texture) : null), [texture])
  useEffect(() => () => material?.dispose(), [material])
  if (!material) return null
  return (
    <mesh {...mesh} material={material}>
      {size && <planeGeometry args={size} />}
    </mesh>
  )
}
