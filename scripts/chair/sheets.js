import { buildChair, studio } from './model.js'

/** Lienzo de trabajo cuadrado y recorte común a todos los cuadros. */
const SIZE = 640
const CROP = { x: 25, y: 62, w: 590, h: 506 }
const OUT = { w: 512, h: 439 }

const canvas = document.createElement('canvas')
const { r, scene, cam } = studio(canvas, SIZE, SIZE)
const { chair, pose } = buildChair()
scene.add(chair)

/** Una hoja: cada cuadro es [ángulo en grados, reclinado de 0 a 1]. Devuelve PNG en base64 y si algo toca el borde. */
window.sheet = (frames, cols) => {
  const out = document.createElement('canvas')
  out.width = OUT.w * cols
  out.height = OUT.h * Math.ceil(frames.length / cols)
  const g = out.getContext('2d', { willReadFrequently: true })
  g.imageSmoothingQuality = 'high'
  let cut = 0
  frames.forEach(([angle, lean], i) => {
    chair.rotation.y = (angle * Math.PI) / 180
    pose(lean, Math.max((lean - 0.35) / 0.65, 0))
    r.render(scene, cam)
    const x = (i % cols) * OUT.w
    const y = Math.floor(i / cols) * OUT.h
    g.drawImage(canvas, CROP.x * 2, CROP.y * 2, CROP.w * 2, CROP.h * 2, x, y, OUT.w, OUT.h)
    const px = g.getImageData(x, y, OUT.w, OUT.h).data
    for (let c = 0; c < OUT.w; c++) for (const row of [0, OUT.h - 1]) if (px[(row * OUT.w + c) * 4 + 3] > 40) cut++
    for (let c = 0; c < OUT.h; c++) for (const col of [0, OUT.w - 1]) if (px[(c * OUT.w + col) * 4 + 3] > 40) cut++
  })
  return { cut, data: out.toDataURL('image/png').split(',')[1] }
}
window.ready = true
