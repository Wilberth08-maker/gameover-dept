import { memo, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, type RootState } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { AdditiveBlending, CanvasTexture, Group, MathUtils, ShaderMaterial, type Mesh, type PerspectiveCamera } from 'three'
import { DAGGER, EIGHT, HEART, RAZOR, ROSE, SMILEY, SWALLOW, type Flash } from '../src/components/three/flash'
import { BACK_WALL, UV_VERTEX } from '../src/components/three/glsl'
import { chromeMaterial } from '../src/components/three/materials'
import { starGeometry } from '../src/components/three/shapes'
import { useBaked } from '../src/components/three/textures'
import { Phone } from './Phone'
import { between, CUES, easeOut, lightAt, poseAt, shotAt, smooth } from './script'

/** Ruido, concreto y juntas de la portada: el mismo muro de la web. */
const TOOLS = BACK_WALL.slice(0, BACK_WALL.indexOf('void main'))
const EYE = 6
const WALL = { size: 9, z: -2.9 }

const CONCRETE = `${TOOLS}
void main() {
  vec2 p = (vUv - 0.5) * ${WALL.size.toFixed(1)};
  float c = concrete(p * 0.8 + 5.0) * seams(p * 0.8 + vec2(0.13, 0.07));
  gl_FragColor = vec4(vec3(c), 1.0);
}`

/** La luz va aparte del concreto: el neón sigue al teléfono aunque cambie el rincón del muro. */
const LIT_WALL = `${TOOLS}
uniform sampler2D uWall; uniform sampler2D uInk; uniform float uLight; uniform vec2 uShift; uniform vec3 uPhone;
void main() {
  vec2 p = (vUv - 0.5) * ${WALL.size.toFixed(1)};
  float c = texture2D(uWall, fract(vUv + uShift / ${WALL.size.toFixed(1)})).r;
  vec4 ink = texture2D(uInk, vUv + uShift / ${WALL.size.toFixed(1)});
  vec2 d = max(abs(p - uPhone.xy) - vec2(0.42, 0.95) * uPhone.z, 0.0);
  float halo = 0.60 * exp(-length(d) * 3.4) + 0.07 * exp(-length(d) * 1.1);
  vec2 k = p - vec2(-0.9, 1.5);
  float key = 0.62 * exp(-dot(k, k) * 0.34) + 0.10;
  vec3 base = mix(vec3(c), ink.rgb * (0.55 + 0.5 * c), ink.a);
  vec3 lamp = mix(NEON, vec3(dot(NEON, vec3(0.4))), ink.a * 0.55);
  vec3 col = BG * 0.5 + base * (lamp * halo + FLASH * key * (1.0 + 0.5 * ink.a)) * uLight;
  gl_FragColor = vec4(grade(col), 1.0);
}`

const SMOKE = `${TOOLS}
uniform float uTime; uniform float uPower;
void main() {
  vec2 p = vUv * vec2(2.2, 3.0);
  float n = fbm(p + vec2(uTime * 0.10, -uTime * 0.16) + fbm(p * 1.4 - uTime * 0.07) * 1.2);
  float edge = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x) * smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.4, vUv.y);
  gl_FragColor = vec4(mix(vec3(0.6), NEON, 0.35) * smoothstep(0.42, 0.85, n) * edge * uPower, 1.0);
}`

const INK = { pink: '#e03584', green: '#46c234', black: '#0a0a0c', bone: '#d9d5c9' }
/** Tatuajes de la portada: [dibujo, x, y, tamaño, giro]. Uno manda en cada rincón y los demás se cortan. */
const TATTOOS: [Flash, number, number, number, number][] = [
  [ROSE, -1.05, 0.5, 1.3, -14], [DAGGER, 1.0, -0.35, 1.5, 24], [EIGHT, 0.98, 1.05, 0.42, 10],
  [SMILEY, -2.35, 1.2, 1.1, -12], [SWALLOW, -0.62, 1.62, 0.6, 8], [RAZOR, -2.4, -0.5, 1.1, 40],
  [HEART, 2.3, 0.45, 1.05, 12], [SWALLOW, 2.5, -1.15, 1.2, -18], [ROSE, 0.5, -1.7, 0.95, 20], [DAGGER, -2.0, -1.9, 0.9, -60],
]

function inkTexture() {
  const size = 2048
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size })
  const ctx = canvas.getContext('2d')!
  ctx.lineJoin = ctx.lineCap = 'round'
  const k = size / WALL.size
  for (const [art, x, y, scale, turn] of TATTOOS) {
    ctx.save()
    ctx.translate(size / 2 + x * k, size / 2 - y * k)
    ctx.rotate((turn * Math.PI) / 180)
    ctx.scale((scale * k) / 110, (scale * k) / 110)
    const shape = new Path2D(art.shape)
    ctx.fillStyle = ctx.strokeStyle = INK.bone
    ctx.lineWidth = 7
    ctx.fill(shape)
    ctx.stroke(shape)
    for (const { d, fill, line } of art.parts) {
      const path = new Path2D(d)
      if (fill) {
        ctx.fillStyle = INK[fill]
        ctx.fill(path)
      }
      if (line) {
        ctx.strokeStyle = INK.black
        ctx.lineWidth = line
        ctx.stroke(path)
      }
    }
    ctx.restore()
  }
  const texture = new CanvasTexture(canvas)
  texture.anisotropy = 4
  return texture
}

type Clock = RefObject<number>

function Wall({ clock, phone }: { clock: Clock; phone: RefObject<Group | null> }) {
  const concrete = useBaked(CONCRETE, 2048, 2048)
  const material = useMemo(
    () =>
      concrete &&
      new ShaderMaterial({
        uniforms: { uWall: { value: concrete }, uInk: { value: inkTexture() }, uLight: { value: 0 }, uShift: { value: [0, 0] }, uPhone: { value: [0, 0, 1] } },
        vertexShader: UV_VERTEX,
        fragmentShader: LIT_WALL,
      }),
    [concrete],
  )
  useFrame(() => {
    if (!material) return
    const t = clock.current
    material.uniforms.uLight.value = lightAt(t)
    material.uniforms.uShift.value = shotAt(t).wall
    // Lugar del teléfono proyectado en el muro
    const { x, y, z } = phone.current!.position
    const reach = (EYE - WALL.z) / (EYE - z)
    material.uniforms.uPhone.value = [x * reach, y * reach, reach]
  })
  if (!material) return null
  return (
    <mesh material={material} position-z={WALL.z}>
      <planeGeometry args={[WALL.size, WALL.size]} />
    </mesh>
  )
}

function Smoke({ clock, z, power, size }: { clock: Clock; z: number; power: number; size: number }) {
  const material = useMemo(
    () => new ShaderMaterial({ uniforms: { uTime: { value: 0 }, uPower: { value: 0 } }, vertexShader: UV_VERTEX, fragmentShader: SMOKE, transparent: true, blending: AdditiveBlending, depthWrite: false }),
    [],
  )
  useFrame(() => {
    material.uniforms.uTime.value = clock.current + z * 7
    material.uniforms.uPower.value = power * Math.min(lightAt(clock.current), 1.4)
  })
  return (
    <mesh material={material} position={[0, -0.4, z]} renderOrder={z > 0 ? 9 : 1}>
      <planeGeometry args={[size, size * 1.6]} />
    </mesh>
  )
}

/** Mueve teléfono, estrella, luz y cámara. Todo sale del segundo del tráiler: el mismo cuadro sale siempre igual. */
function Director({ clock, phone, star, glow, sheen }: { clock: Clock; phone: RefObject<Group | null>; star: RefObject<Mesh | null>; glow: RefObject<number>; sheen: { value: number } }) {
  useFrame(({ camera, scene }) => {
    const t = clock.current
    const light = lightAt(t)
    const [distance, x, y, rx, ry, rz] = poseAt(shotAt(t), t)
    const body = phone.current!
    body.position.set(x, y - 0.05 + Math.sin(t * 1.3) * 0.008, EYE - distance)
    body.rotation.set(MathUtils.degToRad(rx + Math.sin(t * 0.9) * 0.8), MathUtils.degToRad(ry), MathUtils.degToRad(rz + Math.sin(t * 0.7) * 0.5))
    const closing = between(t, CUES.away + 0.2, CUES.star)
    glow.current = (t < CUES.on ? 0.35 + 0.65 * Math.min(light, 1) : 1) * (1 - 0.9 * smooth(closing))
    scene.environmentIntensity = 0.12 + 0.88 * Math.min(light, 1.5)
    scene.environmentRotation.y = Math.sin(t * 0.5) * 0.35
    sheen.value = ((t % 3.2) / 3.2) * 5 - 2.2

    // Golpe de la estrella, en la película y en el cierre
    const hit = [CUES.slam, CUES.star].reduce((sum, at) => sum + (t > at ? Math.exp(-(t - at) * 9) * Math.sin((t - at) * 62) : 0), 0)
    camera.position.set(Math.sin(t * 0.45) * 0.03, hit * 0.022, EYE)
    camera.rotation.set(0, 0, hit * 0.004)

    const fly = between(t, CUES.star - 0.62, CUES.star)
    const left = 1 - easeOut(fly)
    const mark = star.current!
    mark.visible = fly > 0
    mark.position.set(0, 0.42 - left * 0.7, 1.7 + left * 2.4)
    mark.rotation.set(left * 1.3, left * Math.PI * 1.6 + Math.sin((t - CUES.star) * 0.9) * 0.14 * fly, 0)
    mark.scale.setScalar(0.98 + 0.02 * between(t, CUES.star, 22))
  })
  return null
}

function Scene({ clock, screen }: { clock: Clock; screen: HTMLCanvasElement }) {
  const phone = useRef<Group>(null)
  const star = useRef<Mesh>(null)
  const glow = useRef(1)
  const sheen = useMemo(() => ({ value: 0 }), [])
  const r = useMemo(() => ({ star: starGeometry(), chrome: chromeMaterial(sheen, 0.12) }), [sheen])
  return (
    <>
      <color attach="background" args={['#050506']} />
      <Director clock={clock} phone={phone} star={star} glow={glow} sheen={sheen} />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#070709']} />
        <Lightformer form="rect" intensity={1.5} position={[0, 3.1, 7]} scale={[16, 4.6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.5} position={[0, -2.6, 7]} scale={[16, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={6} position={[-5, 1, 1.5]} scale={[0.7, 8, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" color="#39ff14" intensity={4} position={[5, 0.5, -1]} scale={[1.4, 8, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" color="#39ff14" intensity={1.6} position={[-4, -1, -4]} scale={[3, 6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2.5} position={[2, 4, -4]} scale={[5, 1.2, 1]} target={[0, 0, 0]} />
      </Environment>
      <Wall clock={clock} phone={phone} />
      <Smoke clock={clock} z={-0.9} power={0.2} size={4.6} />
      <group ref={phone}>
        <Phone screen={screen} glow={glow} sheen={sheen} />
      </group>
      <Smoke clock={clock} z={2.4} power={0.045} size={2.6} />
      <mesh ref={star} geometry={r.star} material={r.chrome} visible={false} />
    </>
  )
}

/** `memo`: al repintar los controles, el lienzo regresaría a media resolución. `frameloop="never"`: cada cuadro se pide a mano con `advance`, tarde lo que tarde la laptop. */
export const Studio = memo(function Studio({ clock, screen, dpr, onReady }: { clock: Clock; screen: HTMLCanvasElement; dpr: number; onReady: (state: RootState) => void }) {
  return (
    <div className="trailer-stage" aria-hidden>
      <Canvas
        frameloop="never"
        dpr={dpr}
        camera={{ fov: 30, near: 0.1, far: 30, position: [0, 0, EYE] }}
        gl={{ antialias: true, alpha: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }}
        resize={{ offsetSize: true, scroll: false }}
        onCreated={(state) => {
          ;(state.camera as PerspectiveCamera).rotation.set(0, 0, 0)
          onReady(state)
        }}
      >
        <Scene clock={clock} screen={screen} />
      </Canvas>
    </div>
  )
})
