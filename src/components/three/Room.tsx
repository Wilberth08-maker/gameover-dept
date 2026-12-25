import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { MeshBasicMaterial, PlaneGeometry, type Group, type Texture } from 'three'
import manuel from '../../assets/barbers/manuel.webp'
import wil from '../../assets/barbers/wil.webp'
import { BARBERS } from '../../data/business'
import { PHOTO, RACK } from '../hero/framing'
import { Baked } from './Baked'
import { BACK_WALL, ROOM_FLOOR, SIDE_WALL } from './glsl'
import { backGraffiti } from './graffiti'
import { chromeMaterial } from './materials'
import { useResources, useRig } from './rig'
import { printTexture, type Piece } from './textures'

const HALF = 2.8
const DEPTH = 9
const HEIGHT = 3.9
const PHOTOS = { manuel, wil }
/** El retrato de Manuel tiene fondo blanco: se iguala con el de Wil sin perder el rostro. */
const TONE = { manuel: { gamma: 0.95, gain: 0.8 }, wil: { gamma: 0.66, gain: 1.05 } }

/** Papel ligeramente curvado. */
function paperGeometry() {
  const geometry = new PlaneGeometry(PHOTO.width, PHOTO.height, 16, 1)
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) position.setZ(i, -0.14 * position.getX(i) ** 2)
  return geometry
}

function usePrints() {
  const [prints, setPrints] = useState<Texture[]>([])
  useEffect(() => {
    let active = true
    let made: Texture[] = []
    Promise.all(BARBERS.map((b) => printTexture(PHOTOS[b.id], [b.player, b.name], TONE[b.id])))
      .then((textures) => {
        made = textures
        if (active) setPrints(textures)
        else textures.forEach((texture) => texture.dispose())
      })
      .catch(() => undefined) // Sin fotos quedan los botones, que ya llevan el nombre
    return () => {
      active = false
      made.forEach((texture) => texture.dispose())
    }
  }, [])
  return prints
}

function Print({ map, x, phase, chrome, reduced }: { map: Texture; x: number; phase: number; chrome: ReturnType<typeof chromeMaterial>; reduced: boolean }) {
  const rig = useRig()
  const swing = useRef<Group>(null)
  const geometry = useMemo(paperGeometry, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  const top = PHOTO.bottom + PHOTO.height

  useFrame(() => {
    if (reduced) return
    swing.current!.rotation.y = Math.sin(rig.time * 0.7 + phase) * 0.05 + rig.x * 0.09
    swing.current!.rotation.z = Math.sin(rig.time * 0.9 + phase * 2) * 0.006
  })

  return (
    <group ref={swing} position={[x, top, PHOTO.z]}>
      <mesh geometry={geometry} position-y={-PHOTO.height / 2}>
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
      {[-0.34, 0.34].map((clip) => (
        <group key={clip} position={[clip, 0, -0.012]}>
          <RoundedBox args={[0.055, 0.075, 0.022]} radius={0.007} smoothness={3} material={chrome} />
          <mesh position-y={(HEIGHT - top) / 2 + 0.03} material={chrome}>
            <cylinderGeometry args={[0.0028, 0.0028, HEIGHT - top, 6]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Rack({ pieces, chrome, reduced }: { pieces: Piece[]; chrome: ReturnType<typeof chromeMaterial>; reduced: boolean }) {
  const rig = useRig()
  const rail = useRef<Group>(null)
  const spacing = (RACK.width - 0.5) / Math.max(pieces.length - 1, 1)

  useFrame(() => {
    if (reduced || !rail.current) return
    rail.current.children.forEach((piece, i) => {
      piece.rotation.z = Math.sin(rig.time * 0.8 + i * 1.3) * 0.012
    })
  })

  return (
    <group position={[0, RACK.y, RACK.z]}>
      <mesh rotation-z={Math.PI / 2} material={chrome}>
        <capsuleGeometry args={[0.02, RACK.width, 6, 16]} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[(side * RACK.width) / 2, -RACK.y / 2, 0]} material={chrome}>
          <capsuleGeometry args={[0.018, RACK.y, 6, 16]} />
        </mesh>
      ))}
      <group ref={rail}>
        {pieces.map((piece, i) => {
          const height = 0.96
          const width = height * piece.aspect
          return (
            <group key={piece.code} position={[(i - (pieces.length - 1) / 2) * spacing, 0.025, 0.03 + i * 0.012]}>
              {/* Sombra dura del flash directo sobre el muro */}
              <mesh position={[0.07, -height / 2 - 0.05, -0.16]} renderOrder={1}>
                <planeGeometry args={[width * 1.03, height * 1.03]} />
                <meshBasicMaterial map={piece.texture} color="#000" transparent opacity={0.5} depthWrite={false} />
              </mesh>
              <mesh position-y={-height / 2} rotation-y={0.3} renderOrder={2 + i}>
                <planeGeometry args={[width, height]} />
                <meshBasicMaterial map={piece.texture} color="#ffffff" transparent depthWrite={false} toneMapped={false} />
              </mesh>
            </group>
          )
        })}
      </group>
    </group>
  )
}

export function Room({ pieces, reduced }: { pieces: Piece[]; reduced: boolean }) {
  const rig = useRig()
  const group = useRef<Group>(null)
  const { gl, scene, camera } = useThree()
  const prints = usePrints()
  const r = useResources(() => {
    const graffiti = backGraffiti()
    return {
    chrome: chromeMaterial(rig.sheen, 0.2),
    steel: chromeMaterial(rig.sheen, 0.3, '#6f7178'),
    ink: graffiti.ink,
    when: graffiti.when,
    tube: new MeshBasicMaterial({ color: '#b6ff9e', toneMapped: false }),
    }
  })

  const paint = useMemo(() => ({ graffiti: r, progress: { value: 1 } }), [r])

  // Compila y sube texturas mientras se ve el espejo, para que el viaje no dé tirones
  useEffect(() => {
    if (prints.length === 0) return
    for (const texture of [r.ink, r.when, ...prints, ...pieces.map((piece) => piece.texture)]) gl.initTexture(texture)
    const visible = group.current!.visible
    group.current!.visible = true
    gl.compile(scene, camera)
    group.current!.visible = visible
  }, [gl, scene, camera, prints, pieces, r])

  useFrame(() => {
    group.current!.visible = rig.t > 0.4
  })

  return (
    <group ref={group} visible={false}>
      <Baked fragment={BACK_WALL} resolution={[1024, 712]} size={[HALF * 2, HEIGHT]} paint={paint} position={[0, HEIGHT / 2, -DEPTH]} />
      <Baked fragment={ROOM_FLOOR} resolution={[512, 824]} size={[HALF * 2, DEPTH]} rotation-x={-Math.PI / 2} position={[0, 0, -DEPTH / 2]} />
      <Baked fragment={SIDE_WALL} resolution={[1024, 444]} size={[DEPTH, HEIGHT]} rotation-y={Math.PI / 2} position={[-HALF, HEIGHT / 2, -DEPTH / 2]} />
      <Baked fragment={SIDE_WALL} resolution={[1024, 444]} size={[DEPTH, HEIGHT]} rotation-y={-Math.PI / 2} scale-x={-1} position={[HALF, HEIGHT / 2, -DEPTH / 2]} />
      <mesh position={[0, 3.08, -DEPTH + 0.05]} rotation-z={Math.PI / 2} material={r.tube}>
        <capsuleGeometry args={[0.018, 2.1, 6, 12]} />
      </mesh>
      <Rack pieces={pieces} chrome={r.steel} reduced={reduced} />
      {prints.map((map, i) => (
        <Print key={BARBERS[i].id} map={map} x={i === 0 ? -PHOTO.x : PHOTO.x} phase={i * 2.1} chrome={r.chrome} reduced={reduced} />
      ))}
    </group>
  )
}
