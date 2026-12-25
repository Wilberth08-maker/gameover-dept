/** Imágenes de la silla. Las dibuja scripts/chair/render.mjs; aquí solo se sabe qué cuadro toca. */
const FILES = import.meta.glob<string>('../../assets/chair/*.webp', { eager: true, query: '?url', import: 'default' })

export const FRAME = { w: 512, h: 439, cols: 6 }
/** Cuadros de una vuelta completa: uno cada 10 grados. */
export const TURN = 36
/** La tira del reclinado está dibujada desde este ángulo. */
export const STRIP_ANGLE = 40

/** Reclinado de cada combinación, en cuadros de la tira. */
const POSES = { corte: 0, 'corte-ceja': 5, ceja: 8, 'corte-barba': 13, 'corte-barba-ceja': 17, 'barba-ceja': 20, barba: 23 }
export type Pose = keyof typeof POSES

export const poseOf = (ids: string[]) => ids.join('-') as Pose
export const stageOf = (pose: Pose) => POSES[pose]
/** El corte queda de frente; lo demás, de tres cuartos, para que se note el reclinado. */
export const restOf = (pose: Pose) => (pose === 'corte' ? 0 : STRIP_ANGLE)

/** Cada hoja ocupa unos 30 MB ya abierta: solo se conservan la tira y las dos últimas posturas. */
const sheets = new Map<string, HTMLImageElement>()

export const sheetOf = (name: Pose | 'strip') => sheets.get(name)

export async function loadSheet(name: Pose | 'strip') {
  const known = sheets.get(name)
  if (known) return known
  const image = new Image()
  image.src = FILES[`../../assets/chair/${name}.webp`]
  await image.decode()
  sheets.set(name, image)
  const poses = [...sheets.keys()].filter((key) => key !== 'strip')
  if (poses.length > 2) sheets.delete(poses[0])
  return image
}
