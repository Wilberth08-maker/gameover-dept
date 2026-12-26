import { useMemo, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { AdditiveBlending, CanvasTexture, Color, Group, MeshBasicMaterial, MeshStandardMaterial, Path, Shape, ShapeGeometry, SRGBColorSpace } from 'three'
import { useRef } from 'react'
import { chromeMaterial } from '../src/components/three/materials'
import { bevelled, ring, roundedRect, starGeometry } from '../src/components/three/shapes'

/** Medidas en unidades de escena. La pantalla conserva la proporción de las tomas más la franja de la hora. */
const SCREEN = { w: 0.9, h: (0.9 * 844) / 390, r: 0.115 }
export const BODY = { w: 0.955, h: SCREEN.h + 0.055, r: 0.14, depth: 0.092 }
const FRONT = BODY.depth / 2

function face(w: number, h: number, r: number) {
  const geometry = new ShapeGeometry(roundedRect(new Shape(), w, h, r), 20)
  const { position, uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5)
  return geometry
}

const disc = (r: number) => {
  const shape = new Shape()
  shape.absarc(0, 0, r, 0, Math.PI * 2, false)
  return shape
}
const hoop = (outer: number, inner: number) => {
  const shape = disc(outer)
  const hole = new Path()
  hole.absarc(0, 0, inner, 0, Math.PI * 2, true)
  shape.holes.push(hole)
  return shape
}

/** Teléfono propio, sin copiar a ninguna marca: titanio negro, canto cromado y la estrella GO en la espalda. */
export function Phone({ screen, glow, sheen }: { screen: HTMLCanvasElement; glow: RefObject<number>; sheen: { value: number } }) {
  const group = useRef<Group>(null)
  const r = useMemo(() => {
    const map = new CanvasTexture(screen)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 8
    return {
      map,
      body: bevelled(roundedRect(new Shape(), BODY.w - 0.036, BODY.h - 0.036, BODY.r - 0.01), { depth: BODY.depth - 0.036, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 6, curveSegments: 24 }).translate(0, 0, -FRONT),
      band: ring({ w: BODY.w + 0.012, h: BODY.h + 0.012, r: BODY.r }, { w: BODY.w - 0.03, h: BODY.h - 0.03, r: BODY.r - 0.02 }, 0.026, 0.008).translate(0, 0, -0.021),
      bezel: face(BODY.w - 0.03, BODY.h - 0.03, BODY.r - 0.006),
      screen: face(SCREEN.w, SCREEN.h, SCREEN.r),
      star: starGeometry(),
      bump: bevelled(roundedRect(new Shape(), 0.36, 0.36, 0.09), { depth: 0.012, bevelSize: 0.01, bevelThickness: 0.01 }),
      lens: bevelled(hoop(0.066, 0.05), { depth: 0.016, bevelSize: 0.005, bevelThickness: 0.005 }),
      glass: new ShapeGeometry(disc(0.056), 32),
      titanium: new MeshStandardMaterial({ color: '#101013', metalness: 0.85, roughness: 0.42, envMapIntensity: 1.1 }),
      black: new MeshStandardMaterial({ color: '#020203', metalness: 0, roughness: 0.12 }),
      chrome: chromeMaterial(sheen),
      lit: new MeshBasicMaterial({ map, toneMapped: false }),
      // Solo suma el reflejo del cristal sobre la imagen
      gloss: new MeshStandardMaterial({ color: '#000', roughness: 0.1, metalness: 0, transparent: true, blending: AdditiveBlending, depthWrite: false, envMapIntensity: 0.45 }),
    }
  }, [screen, sheen])

  useFrame(() => {
    r.map.needsUpdate = true
    r.lit.color = new Color().setScalar(glow.current ?? 1)
  })

  return (
    <group ref={group}>
      <mesh geometry={r.body} material={r.titanium} />
      <mesh geometry={r.band} material={r.chrome} />
      <mesh geometry={r.bezel} material={r.black} position-z={FRONT + 0.0008} />
      <mesh geometry={r.screen} material={r.lit} position-z={FRONT + 0.002} />
      <mesh geometry={r.screen} material={r.gloss} position-z={FRONT + 0.0035} renderOrder={5} />
      <group rotation-y={Math.PI} position-z={-FRONT}>
        <mesh geometry={r.star} material={r.chrome} scale={[0.62, 0.62, 0.5]} position-y={-0.12} />
        <group position={[BODY.w / 2 - 0.24, BODY.h / 2 - 0.25, 0]}>
          <mesh geometry={r.bump} material={r.titanium} />
          {[[-0.08, 0.08], [0.08, 0.08], [-0.08, -0.08]].map(([x, y]) => (
            <group key={`${x}${y}`} position={[x, y, 0.03]}>
              <mesh geometry={r.lens} material={r.chrome} />
              <mesh geometry={r.glass} material={r.black} position-z={0.004} />
            </group>
          ))}
        </group>
      </group>
      {([[1, 0.42, 0.24], [-1, 0.5, 0.15], [-1, 0.28, 0.15]] as const).map(([side, y, length]) => (
        <RoundedBox key={`${side}${y}`} args={[0.018, length, 0.034]} radius={0.007} smoothness={3} position={[side * (BODY.w / 2 + 0.006), y, 0]} material={r.chrome} />
      ))}
    </group>
  )
}
