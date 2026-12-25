import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, MeshBasicMaterial, MeshStandardMaterial, Path, Shape, ShapeGeometry, ShaderMaterial, Vector2, type Group, type Mesh } from 'three'
import { FILM } from '../hero/film'
import { garmentHeight, GLASS, graffitiColumn, MIRROR } from '../hero/framing'
import { Baked } from './Baked'
import { frontWall, GLASS_FRAGMENT, HALO_FRAGMENT, UV_VERTEX } from './glsl'
import { frontGraffiti } from './graffiti'
import { chromeMaterial } from './materials'
import { between, useResources, useRig } from './rig'
import { bevelled, ring, roundedRect, starGeometry } from './shapes'
import { digitsTexture, scissorsTexture, screenTexture, type Piece } from './textures'

/** El muro sigue por debajo del espejo: es el fondo de los stickers. */
const WALL = { width: 5, bottom: -2.6, height: 6.2 }
const CENTER = MIRROR.base + MIRROR.height / 2
const GLASS_R = 0.05
const NEON_H = GLASS.height + 0.062
const STAR_Y = MIRROR.height / 2 - 0.045
const STAR_Z = 0.125
/** Cuenta 3, 2, 1 (BEAT segundos por número) y revela la siguiente prenda durante SHOW segundos. */
const BEAT = 0.9
const COUNT = BEAT * 3
const SHOW = 3.4
const CYCLE = COUNT + SHOW

/** Muro con el hueco del espejo: al apagarse el cristal se ve el estudio de verdad. */
function wallGeometry(glassWidth: number) {
  const shape = new Shape()
  shape.moveTo(-WALL.width / 2, WALL.bottom)
  shape.lineTo(WALL.width / 2, WALL.bottom)
  shape.lineTo(WALL.width / 2, WALL.bottom + WALL.height)
  shape.lineTo(-WALL.width / 2, WALL.bottom + WALL.height)
  shape.holes.push(roundedRect(new Path(), glassWidth + 0.04, GLASS.height + 0.04, GLASS_R, GLASS.y))
  const geometry = new ShapeGeometry(shape)
  const { position, uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / WALL.width + 0.5, (position.getY(i) - WALL.bottom) / WALL.height)
  return geometry
}

export function Mirror({ width, pieces, reduced, onPiece }: { width: number; pieces: Piece[]; reduced: boolean; onPiece: (code: string | null) => void }) {
  const rig = useRig()
  const group = useRef<Group>(null)
  const star = useRef<Mesh>(null)
  const shown = useRef<string | null>(null)
  const glassCy = GLASS.y - CENTER
  const glassWidth = width - MIRROR.side * 2
  const neonWidth = glassWidth + 0.062
  const wall = useMemo(() => frontWall((width / 2).toFixed(3)), [width])

  const r = useResources(() => {
    const glassUniforms = {
      uText: { value: screenTexture(glassWidth / GLASS.height) },
      uPiece: { value: null },
      uCollapse: { value: new Vector2(1, 1) },
      uAspect: { value: glassWidth / GLASS.height },
      uGarment: { value: garmentHeight(width) },
      uDim: { value: width > 1.5 ? 1 : 0 },
      uTime: { value: 0 },
      uSheen: { value: -1 },
      uDigits: { value: digitsTexture() },
      uDigit: { value: 3 },
      uPop: { value: 0 },
      uPieceMix: { value: 0 },
      uPieceAspect: { value: 1 },
      uAlpha: { value: 1 },
      uBlink: { value: 1 },
      uFx: rig.fx,
    }
    const graffiti = frontGraffiti(graffitiColumn(width), width > 1.5)
    return {
      wall: wallGeometry(glassWidth),
      ink: graffiti.ink,
      when: graffiti.when,
      body: ring(
        { w: width, h: MIRROR.height, r: 0.08 },
        { w: glassWidth + 0.075, h: GLASS.height + 0.075, r: GLASS_R + 0.03, cy: glassCy },
        0.075,
        0.02,
      ),
      edge: ring(
        { w: width + 0.03, h: MIRROR.height + 0.03, r: 0.085 },
        { w: width - 0.06, h: MIRROR.height - 0.06, r: 0.06 },
        0.022,
        0.007,
      ),
      lip: ring(
        { w: glassWidth + 0.044, h: GLASS.height + 0.044, r: GLASS_R + 0.012 },
        { w: glassWidth - 0.006, h: GLASS.height - 0.006, r: GLASS_R - 0.008 },
        0.05,
        0.009,
      ),
      neon: ring({ w: neonWidth + 0.007, h: NEON_H + 0.007, r: GLASS_R + 0.026 }, { w: neonWidth - 0.007, h: NEON_H - 0.007, r: GLASS_R + 0.016 }, 0.004, 0.003),
      star: starGeometry(),
      plate: bevelled(roundedRect(new Shape(), 0.6, 0.15, 0.035), { depth: 0.006, bevelSize: 0.006, bevelThickness: 0.006 }),
      chrome: chromeMaterial(rig.sheen),
      brushed: chromeMaterial(rig.sheen, 0.34),
      black: new MeshStandardMaterial({ color: '#0d0d10', metalness: 0.35, roughness: 0.42, envMapIntensity: 0.9 }),
      tube: new MeshBasicMaterial({ color: '#39ff14', toneMapped: false }),
      scissors: scissorsTexture(),
      text: glassUniforms.uText.value,
      digits: glassUniforms.uDigits.value,
      glass: new ShaderMaterial({ uniforms: glassUniforms, vertexShader: UV_VERTEX, fragmentShader: GLASS_FRAGMENT, transparent: true }),
      halo: new ShaderMaterial({
        uniforms: {
          uSize: { value: new Vector2(width + 0.74, 2.5) },
          uHalf: { value: new Vector2(neonWidth / 2, NEON_H / 2) },
          uPower: { value: 1 },
        },
        vertexShader: UV_VERTEX,
        fragmentShader: HALO_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    }
  })

  const paint = useMemo(() => ({ graffiti: r, progress: rig.paint }), [r, rig])
  const halo = useMemo(() => ({ y: glassCy, z: 0.115 }), [glassCy])

  useFrame(({ camera }) => {
    // El espejo deja de existir cuando la cámara ya lo atravesó
    group.current!.visible = rig.t < 1.75
    if (!group.current!.visible) return
    // La estrella sale de la cámara girando y se clava en el marco
    const flight = between(rig.intro, FILM.throw, FILM.slam)
    const left = 1 - flight ** 3
    star.current!.visible = flight > 0
    star.current!.position.set(camera.position.x * left, STAR_Y + (camera.position.y - CENTER - STAR_Y) * left, STAR_Z + (camera.position.z - 0.5) * left)
    star.current!.rotation.set(left * 1.2, 0, left * Math.PI * 1.5)
    const u = r.glass.uniforms
    const { time, show } = rig
    // En la apertura el CRT se enciende: el mismo apagado, al revés
    const t = rig.intro < FILM.end ? Math.max(rig.t, 0.44 * (1 - between(rig.intro, ...FILM.screen))) : rig.t
    r.tube.color.setRGB(0.04, 1, 0.007).multiplyScalar(rig.light.value)

    u.uCollapse.value.set(1 - between(t, 0.26, 0.46) ** 2 * 0.996, 1 - (1 - (1 - between(t, 0, 0.26)) ** 3) * 0.994)
    u.uAlpha.value = 1 - between(t, 0.44, 0.75)
    r.glass.visible = u.uAlpha.value > 0
    u.uSheen.value = rig.sheen.value * 0.62 + 0.5
    r.halo.uniforms.uPower.value = rig.light.value * rig.fx.value * (reduced ? 1 : 0.94 + 0.06 * Math.sin(time * 1.7))

    u.uTime.value = time % 100
    if (!reduced) u.uBlink.value = 0.82 + 0.18 * Math.cos(time * 2.6)
    // Con movimiento reducido queda una sola prenda, fija
    const f = reduced ? 1 : (show % CYCLE) - COUNT
    if (f < 0) {
      const beat = (show % CYCLE) / BEAT
      u.uDigit.value = 3 - Math.floor(beat)
      u.uPop.value = (1 - between(beat % 1, 0, 0.28)) ** 3
    }
    const piece = pieces.length > 0 && f >= 0 ? pieces[reduced ? 0 : Math.floor(show / CYCLE) % pieces.length] : null
    u.uPieceMix.value = !piece ? 0 : reduced ? 1 : Math.min(between(f, 0, 0.25), 1 - between(f, SHOW - 0.25, SHOW))
    if (piece) {
      u.uPiece.value = piece.texture
      u.uPieceAspect.value = piece.aspect
    }
    const code = piece && t === 0 ? piece.code : null
    if (code !== shown.current) {
      shown.current = code
      onPiece(code)
    }
  })

  return (
    <group ref={group}>
      <Baked fragment={wall} resolution={[1280, 1588]} geometry={r.wall} light={rig.light} paint={paint} />
      <group position={[0, CENTER, 0]}>
        <mesh geometry={r.edge} material={r.chrome} />
        <mesh geometry={r.body} material={r.black} position-z={0.012} />
        <mesh geometry={r.neon} material={r.tube} position={[0, glassCy, 0.082]} />
        <mesh geometry={r.lip} material={r.chrome} position={[0, glassCy, 0.035]} />
        <mesh material={r.glass} position={[0, glassCy, 0.05]} renderOrder={2}>
          <planeGeometry args={[glassWidth, GLASS.height]} />
        </mesh>
        <mesh material={r.halo} position={[0, halo.y, halo.z]} renderOrder={3}>
          <planeGeometry args={[width + 0.74, 2.5]} />
        </mesh>
        <mesh ref={star} geometry={r.star} material={r.chrome} position={[0, STAR_Y, STAR_Z]} scale={0.84} />
        <group position={[0, -MIRROR.height / 2 + 0.102, 0.122]}>
          <mesh geometry={r.plate} material={r.brushed} />
          <mesh position-z={0.0195}>
            <planeGeometry args={[0.52, 0.146]} />
            <meshBasicMaterial map={r.scissors} transparent />
          </mesh>
        </group>
      </group>
    </group>
  )
}
