import {
  ACESFilmicToneMapping, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, Group, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, RepeatWrapping, Scene, WebGLRenderer, type Material,
} from 'three'
import shapeUrl from '../../assets/chair/chair.bin?url'

/** Silla de barbero en vivo: solo dibuja mientras algo se mueve; quieta no gasta nada. */
export interface LiveChair {
  canvas: HTMLCanvasElement
  resize: (width: number, height: number) => void
  /** Fuera de pantalla suelta la memoria del lienzo (~25 MB); `resize` la recupera igual que estaba. */
  sleep: () => void
  /** `front`: da la vuelta y queda de frente; si no, de tres cuartos. `still`: sin animación. */
  go: (lean: number, front: boolean, still: boolean) => void
  /** Gira un poco, para el teclado. */
  nudge: (radians: number) => void
  /** Ahorro de movimiento: al soltarla no sigue girando. */
  calm: (on: boolean) => void
  onLost: (() => void) | null
  dispose: () => void
}

const NEON = '#39ff14'
/** Encuadre en un cuadro de 640: lo comparten la escena y las imágenes de respaldo. */
export const CROP = { full: 640, x: 25, y: 62, w: 590, h: 506 }
const THREE_QUARTERS = 0.7
const RADIANS_PER_PX = 0.0131
const MAX_RATIO = 2.75
const MIN_RATIO = 1.25

const rest = () => new Promise<void>((resolve) => setTimeout(resolve, 0))
const ease = (v: number) => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2)

/** Grano fino de la piel. Con semilla: siempre igual. */
function grain() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const g = canvas.getContext('2d')!
  g.fillStyle = '#808080'
  g.fillRect(0, 0, 256, 256)
  let seed = 9
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 2300; i++) {
    const size = 1.5 + next() * 3
    g.fillStyle = `rgba(${next() > 0.5 ? '255,255,255' : '0,0,0'},${0.05 + next() * 0.09})`
    g.beginPath()
    g.ellipse(next() * 256, next() * 256, size, size * (0.5 + next() * 0.5), next() * 3, 0, 7)
    g.fill()
  }
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  // Las coordenadas vienen divididas entre 8 en el archivo
  texture.repeat.set(48, 48)
  return texture
}

function materials(): Record<string, Material> {
  const shell = { color: '#0b0b0d', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.07 }
  const rubber = new MeshStandardMaterial({ color: '#0d0d0f', roughness: 0.7 })
  const piping = new MeshStandardMaterial({ color: '#08080a', roughness: 0.35 })
  // La goma y los vivos no toman color del neón: el reposapiés se veía verde completo
  for (const material of [rubber, piping]) {
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = vec3(min(outgoingLight.r, outgoingLight.b));\n#include <opaque_fragment>')
    }
  }
  return {
    leather: new MeshPhysicalMaterial({ color: '#0c0c0e', roughness: 0.36, bumpMap: grain(), bumpScale: 0.35, clearcoat: 1, clearcoatRoughness: 0.17, side: DoubleSide }),
    piping,
    rubber,
    shell: new MeshPhysicalMaterial(shell),
    facet: new MeshPhysicalMaterial({ ...shell, side: DoubleSide }),
    chrome: new MeshStandardMaterial({ color: '#e4e5ea', metalness: 1, roughness: 0.1 }),
    dome: new MeshStandardMaterial({ color: '#e4e5ea', metalness: 1, roughness: 0.12, side: DoubleSide }),
    satin: new MeshStandardMaterial({ color: '#d4d5da', metalness: 1, roughness: 0.27 }),
    seam: new MeshStandardMaterial({ color: '#050506', roughness: 0.9 }),
  }
}

type Part = 'root' | 'back' | 'head' | 'leg' | 'plate'
type Listing = { part: Part; material: string; vertices: number; indices: number }[]

/** Forma ya calculada por scripts/chair/render.mjs: hacerla aquí congelaba el celular un segundo. */
async function loadShape() {
  const response = await fetch(shapeUrl)
  if (!response.ok || !response.body) throw new Error('Sin la forma de la silla')
  const data = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const head = new Uint32Array(data, 0, 1)[0]
  const listing = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, head))) as Listing
  let at = 4 + head
  /** Rehace las diferencias que guardó pack() en scripts/chair/export.js. */
  const unpack = (count: number, stride: number) => {
    const bytes = new Uint8Array(data, at, count * 2)
    const values = new Uint16Array(count)
    for (let i = 0; i < count; i++) values[i] = (bytes[i] | (bytes[count + i] << 8)) + (i >= stride ? values[i - stride] : 0)
    at += count * 2
    return values
  }
  const signed = (values: Uint16Array<ArrayBuffer>) => new Int16Array(values.buffer)
  return listing.map(({ part, material, vertices, indices }) => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(signed(unpack(vertices * 3, 3)), 3, true))
    geometry.setAttribute('normal', new BufferAttribute(Int8Array.from(signed(unpack(vertices * 3, 3))), 3, true))
    geometry.setAttribute('uv', new BufferAttribute(signed(unpack(vertices * 2, 2)), 2, true))
    geometry.setIndex(new BufferAttribute(unpack(indices, 1), 1))
    return { part, material, geometry }
  })
}

/** Cajas de luz que se reflejan en la piel y el cromo. */
function reflections(renderer: WebGLRenderer) {
  const room = new Scene()
  room.background = new Color('#070708')
  const card = (x: number, y: number, z: number, w: number, h: number, light: number, color = '#ffffff') => {
    const box = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(light), side: DoubleSide }))
    box.position.set(x, y, z)
    box.lookAt(0, 0.4, 0)
    room.add(box)
  }
  // Techo y frente
  card(0, 4.5, 0.8, 6.5, 3.6, 2.7)
  card(0, 3.2, 4.6, 5, 1.4, 2.6)
  card(-1.2, 3.4, 4.4, 1.6, 0.7, 9)
  card(0, 1.2, 5, 5, 1, 0.9)
  // Tiras laterales: el brillo de la piel
  card(-3.6, 1.9, 2.6, 1.1, 4.4, 13)
  card(3.9, 1.8, 1.9, 0.7, 4.4, 11)
  // Bajas: el brillo de los costados
  card(-3.9, -0.5, -0.7, 2.2, 1, 3.2)
  card(-3.6, 0.5, 1.8, 1.4, 0.5, 4)
  card(3.9, -0.5, -0.7, 2.2, 1, 2.6)
  card(3.6, 0.5, 1.8, 1.4, 0.5, 3)
  // Atrás: el cromo de la base
  card(0, 4, -5, 9, 1.5, 1.7)
  card(-1.6, 1.5, -5, 3, 0.8, 1.1)
  card(2.6, 2.2, -5, 0.5, 2, 2.4)
  card(3.4, 1.8, -3.4, 0.7, 4, 4)
  card(-3.4, 1.8, -3.4, 0.25, 4.5, 4, NEON)
  card(0, -2.2, 0, 9, 9, 0.22)
  const baker = new PMREMGenerator(renderer)
  const map = baker.fromScene(room, 0.015).texture
  baker.dispose()
  room.traverse((item) => {
    if (!(item instanceof Mesh)) return
    item.geometry.dispose()
    ;(item.material as Material).dispose()
  })
  return map
}

function lights(scene: Scene) {
  const key = new DirectionalLight('#fff8f0', 2.6)
  key.position.set(-1.6, 3, 2.6)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.012
  key.shadow.radius = 5
  Object.assign(key.shadow.camera, { left: -1, right: 1, top: 1.4, bottom: -1, near: 0.5, far: 8 })
  // Contraluz del neón: solo un filo
  const left = new DirectionalLight(NEON, 0.45)
  left.position.set(-1.7, 0.4, -4)
  const right = new DirectionalLight(NEON, 0.55)
  right.position.set(1.5, 0.5, -4)
  scene.add(key, left, right)
}

/** Se arma por pasos, soltando la página entre uno y otro para no trabar el desplazamiento. */
export async function createChair(): Promise<LiveChair> {
  const shape = await loadShape()
  await rest()
  const canvas = document.createElement('canvas')
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  // Revisar errores obliga a esperar a que cada material compile: congelaba la página
  renderer.debug.checkShaderErrors = import.meta.env.DEV
  let ratio = Math.min(window.devicePixelRatio, MAX_RATIO)
  renderer.setPixelRatio(ratio)
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.18
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  await rest()

  const scene = new Scene()
  scene.environment = reflections(renderer)
  lights(scene)
  const camera = new PerspectiveCamera(24, 1, 0.1, 20)
  camera.position.set(0, 1.62, 4.35)
  camera.lookAt(0, 0.555, 0)
  camera.setViewOffset(CROP.full, CROP.full, CROP.x, CROP.y, CROP.w, CROP.h)
  await rest()

  const parts: Record<Part, Group> = { root: new Group(), back: new Group(), head: new Group(), leg: new Group(), plate: new Group() }
  parts.back.position.set(0, 0.575, -0.225)
  parts.leg.position.set(0, 0.47, 0.25)
  parts.plate.position.set(0, -0.372, -0.005)
  parts.root.add(parts.back, parts.leg)
  parts.back.add(parts.head)
  parts.leg.add(parts.plate)
  const skin = materials()
  for (const { part, material, geometry } of shape) {
    const piece = new Mesh(geometry, skin[material])
    piece.castShadow = piece.receiveShadow = true
    piece.frustumCulled = false
    parts[part].add(piece)
  }
  scene.add(parts.root)

  let angle = 0
  let lean = 0
  let speed = 0
  let frame = 0
  let before = 0
  let slow = 0
  let quiet = false
  let drag: { id: number; x: number; at: number; speed: number; moved: boolean } | null = null
  let trip: { at: number; ms: number; from: number; to: number; lean: number; goal: number; spin: boolean } | null = null

  const paint = () => {
    // El descansapiés sube solo cuando el respaldo ya va reclinado
    const foot = Math.max((lean - 0.35) / 0.65, 0)
    parts.root.rotation.y = angle
    parts.back.rotation.x = -0.2 - lean * 0.74
    parts.head.position.y = lean * 0.025
    parts.leg.rotation.x = -0.3 - foot * 0.98
    parts.plate.rotation.x = 0.3 + foot * 0.25
    renderer.render(scene, camera)
  }

  const tick = (time: number) => {
    const gap = time - before
    const ms = Math.min(Math.max(gap, 0), 34)
    before = time
    // Si el teléfono no da el ancho, baja la nitidez antes que trabarse
    slow = gap > 24 && gap < 200 ? slow + 1 : Math.max(slow - 1, 0)
    if (slow > 14 && ratio > MIN_RATIO) {
      ratio = Math.max(ratio * 0.8, MIN_RATIO)
      renderer.setPixelRatio(ratio)
      slow = 0
    }
    if (trip) {
      trip.at += ms
      const k = Math.min(trip.at / trip.ms, 1)
      if (trip.spin) angle = trip.from + (trip.to - trip.from) * ease(k)
      lean = trip.lean + (trip.goal - trip.lean) * ease(k)
      if (k === 1) trip = null
    }
    if (!drag && speed) {
      angle += speed * ms
      speed *= Math.exp(-ms / 420)
      if (Math.abs(speed) < 0.00004) speed = 0
    }
    paint()
    const moving = trip || speed || drag?.moved
    if (drag) drag.moved = false
    frame = moving ? requestAnimationFrame(tick) : 0
  }
  const wake = () => {
    if (frame) return
    before = performance.now()
    frame = requestAnimationFrame(tick)
  }

  /** Quien la toca manda en el giro; el reclinado sigue su curso. */
  const hold = () => {
    speed = 0
    if (trip) trip.spin = false
  }
  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary) return
    canvas.setPointerCapture(event.pointerId)
    hold()
    drag = { id: event.pointerId, x: event.clientX, at: event.timeStamp, speed: 0, moved: false }
  })
  canvas.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return
    const turn = (event.clientX - drag.x) * RADIANS_PER_PX
    const ms = Math.max(event.timeStamp - drag.at, 1)
    angle += turn
    drag = { ...drag, x: event.clientX, at: event.timeStamp, speed: drag.speed * 0.5 + (turn / ms) * 0.5, moved: true }
    wake()
  })
  const release = (event: PointerEvent) => {
    if (drag?.id !== event.pointerId) return
    // Si el dedo se detuvo antes de soltar, no sale girando
    if (event.type === 'pointerup' && !quiet && event.timeStamp - drag.at < 60) speed = Math.max(Math.min(drag.speed, 0.028), -0.028)
    drag = null
    if (speed) wake()
  }
  canvas.addEventListener('pointerup', release)
  canvas.addEventListener('pointercancel', release)

  const chair: LiveChair = {
    canvas,
    resize(width, height) {
      renderer.setSize(width, height, false)
      paint()
    },
    sleep() {
      cancelAnimationFrame(frame)
      frame = 0
      speed = 0
      drag = null
      trip = null
      renderer.setSize(1, 1, false)
    },
    go(goal, front, still) {
      const full = Math.PI * 2
      const end = front ? 0 : THREE_QUARTERS
      hold()
      if (still) {
        trip = null
        angle = end
        lean = goal
        return paint()
      }
      // Para el corte da la vuelta y termina de frente; lo demás toma el camino corto
      const to = front && lean > 0 ? end + Math.ceil((angle + 2 - end) / full) * full : end + Math.round((angle - end) / full) * full
      trip = { at: 0, ms: 650 + Math.abs(to - angle) * 170, from: angle, to, lean, goal, spin: true }
      wake()
    },
    nudge(radians) {
      hold()
      angle += radians
      wake()
    },
    calm(on) {
      quiet = on
    },
    onLost: null,
    dispose() {
      cancelAnimationFrame(frame)
      shape.forEach(({ geometry }) => geometry.dispose())
      Object.values(skin).forEach((material) => material.dispose())
      scene.environment?.dispose()
      renderer.dispose()
    },
  }
  canvas.addEventListener('webglcontextlost', () => chair.onLost?.())

  renderer.setSize(CROP.w / 2, CROP.h / 2, false)
  await renderer.compileAsync(scene, camera)
  await rest()
  paint()
  return chair
}
