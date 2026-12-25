import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { MathUtils, type PerspectiveCamera } from 'three'
import { FILM, filmLight } from '../hero/film'
import { FOV, PHOTO, type MirrorShot, type Shot } from '../hero/framing'
import { FilmPath } from './FilmPath'
import { AutoQuality, maxDpr } from './AutoQuality'
import { Mirror } from './Mirror'
import { loadTagFont } from './graffiti'
import { between, createRig, ease, RigContext, TRAVEL, useRig } from './rig'
import { Room } from './Room'
import { usePieces } from './textures'

export type Place = 'mirror' | 'travel' | 'room'

interface StudioCanvasProps {
  inside: boolean
  /** La película espera al toque de PRESS START. */
  started: boolean
  /** Sin película: ya se vio, se saltó o hay movimiento reducido. */
  skip: boolean
  onFilmStart: () => void
  onFilmEnd: () => void
  mirrorShot: MirrorShot
  roomShot: Shot
  pointer: RefObject<{ x: number; at: number }>
  reduced: boolean
  onPlace: (place: Place) => void
  /** Código de la prenda visible en el cristal. */
  onPiece: (code: string | null) => void
  onReady: () => void
  onFail: () => void
}

/** Cada cuántos segundos recorre sola la luz el cromo si nadie toca. */
const IDLE_SWEEP = 6.5

type DirectorProps = Omit<StudioCanvasProps, 'onReady' | 'onFail' | 'onPiece'> & {
  /** Volvió de una pausa: aparece ya en su lugar, sin repetir el viaje. */
  jump: RefObject<boolean>
}

/** Avanza la línea de tiempo, mueve la cámara y la luz. Debe montarse antes que el resto. */
function Director({ jump, inside, started, skip, onFilmStart, onFilmEnd, mirrorShot, roomShot, pointer, reduced, onPlace }: DirectorProps) {
  const rig = useRig()
  const place = useRef<Place | null>(null)

  const path = useMemo(() => new FilmPath(), [])

  useFrame(({ camera, scene, size }, delta) => {
    const dt = Math.min(delta, 0.05)
    rig.time += dt

    if (rig.intro < FILM.end) {
      if (skip && rig.intro < FILM.ui) rig.intro = FILM.end
      else if (started || rig.intro > 0) {
        // Sigue hasta el final aunque los botones ya hayan entrado
        if (rig.intro === 0) onFilmStart()
        const before = rig.intro
        // Reloj real, para no separarse del sonido
        rig.intro += Math.min(delta, 0.2)
        if (before < FILM.ui && rig.intro >= FILM.ui) onFilmEnd()
      }
    } else rig.show += dt
    const i = rig.intro
    rig.light.value = i < FILM.end ? filmLight(i) : 1
    rig.paint.value = between(i, ...FILM.paint)
    scene.environmentIntensity = 0.05 + 0.95 * Math.min(rig.light.value, 1.3)

    const goal = inside ? TRAVEL : 0
    if (reduced || jump.current) rig.t = goal
    else if (rig.t < goal) rig.t = Math.min(rig.t + dt, goal)
    // De regreso va más rápido: ya se conoce el camino
    else if (rig.t > goal) rig.t = Math.max(rig.t - dt * 1.45, goal)

    jump.current = false

    // Se da por llegado un poco antes de frenar: los botones no hacen esperar
    const now: Place = inside && rig.t > TRAVEL - 0.4 ? 'room' : !inside && rig.t < 0.45 ? 'mirror' : 'travel'
    if (now !== place.current) {
      place.current = now
      onPlace(now)
    }

    const touching = performance.now() - pointer.current.at < 1600
    if (!reduced) {
      rig.x = MathUtils.damp(rig.x, touching ? pointer.current.x : 0, touching ? 9 : 2, dt)
      // En la apertura la luz cruza la estrella justo al encender
      const sweep = i < FILM.end ? between(i, FILM.slam, FILM.end) * 3 - 1.4 : ((rig.show % IDLE_SWEEP) / IDLE_SWEEP) * 5 - 1.6
      if (touching) rig.sheen.value = MathUtils.damp(rig.sheen.value, pointer.current.x * 0.85, 14, dt)
      else rig.sheen.value = sweep
    }
    scene.environmentRotation.y = rig.x * 0.55

    const s = ease(between(rig.t, 0.42, TRAVEL))
    const sway = reduced ? 0 : Math.sin(rig.time * 0.45) * 0.025
    camera.position.set(
      (rig.x * 0.13 + sway) * (1 - Math.sin(s * Math.PI)),
      MathUtils.lerp(mirrorShot.y, roomShot.y, s),
      MathUtils.lerp(mirrorShot.distance, PHOTO.z + roomShot.distance, s),
    )
    camera.rotation.set(0, camera.position.x * 0.14, 0)
    if (i < FILM.end) path.apply(camera, i, size.width / size.height, mirrorShot)
  })
  return null
}

/** Estudio de luz para los reflejos: cajas blancas, tiras laterales y un toque de neón. */
function Reflections() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={['#0b0b0e']} />
      {/* Horizonte de cromo: cielo claro arriba, corte duro y suelo gris */}
      <Lightformer form="rect" intensity={1.5} position={[0, 3.1, 7]} scale={[16, 4.6, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={0.5} position={[0, -2.6, 7]} scale={[16, 3, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={3} position={[0, 5, 2]} scale={[8, 2.4, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={6} position={[-5, 1, 2.5]} scale={[0.8, 7, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={3} position={[5, 0.5, 3]} scale={[1.4, 7, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" color="#39ff14" intensity={0.8} position={[0, -4.5, 3]} scale={[5, 0.8, 1]} target={[0, 0, 0]} />
    </Environment>
  )
}

/** Avisa cuando ya hay algo que ver y vigila que el teléfono no retire WebGL. */
function Lifecycle({ onReady, onFail, onSettled }: { onReady: () => void; onFail: () => void; onSettled: () => void }) {
  const gl = useThree((state) => state.gl)
  const frames = useRef(0)

  useEffect(() => {
    const canvas = gl.domElement
    canvas.addEventListener('webglcontextlost', onFail)
    return () => canvas.removeEventListener('webglcontextlost', onFail)
  }, [gl, onFail])

  useFrame(() => {
    frames.current++
    if (frames.current === 3) onReady()
    if (frames.current === 20) onSettled()
  })
  return null
}

function Scene({ onReady, onFail, onDpr, onPiece, ...director }: StudioCanvasProps & { jump: RefObject<boolean>; onDpr: (dpr: number) => void }) {
  const [settled, setSettled] = useState(false)
  const pieces = usePieces(settled || director.inside)
  return (
    <>
      <color attach="background" args={['#09090b']} />
      <Director {...director} />
      <Reflections />
      <Mirror width={director.mirrorShot.width} pieces={pieces} reduced={director.reduced} onPiece={onPiece} />
      <Room pieces={pieces} reduced={director.reduced} />
      <AutoQuality onDpr={onDpr} />
      <Lifecycle onReady={onReady} onFail={onFail} onSettled={() => setSettled(true)} />
    </>
  )
}

// La firma del grafiti se dibuja una sola vez: la fuente debe estar lista antes
export const prepare = () => Promise.race([loadTagFont(), new Promise((resolve) => setTimeout(resolve, 2500))])

export default function StudioCanvas(props: StudioCanvasProps) {
  const host = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  const jump = useRef(false)
  const [dpr, setDpr] = useState(maxDpr)
  // Solo importa el valor inicial: después manda la línea de tiempo
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const rig = useMemo(() => createRig(props.inside, !props.skip), [])

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) jump.current = true
      setVisible(entry.isIntersecting)
    })
    observer.observe(host.current!)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={host} className="absolute inset-0">
      <Canvas
        dpr={dpr}
        frameloop={visible ? 'always' : 'never'}
        camera={{ fov: FOV, near: 0.05, far: 30, position: [0, props.mirrorShot.y, props.mirrorShot.distance] }}
        gl={{ antialias: true, alpha: false, stencil: false, powerPreference: 'high-performance' }}
        resize={{ scroll: false }}
        style={{ pointerEvents: 'none' }}
        onCreated={({ camera }) => (camera as PerspectiveCamera).rotation.set(0, 0, 0)}
      >
        <RigContext.Provider value={rig}>
          <Scene {...props} jump={jump} onDpr={setDpr} />
        </RigContext.Provider>
      </Canvas>
    </div>
  )
}
