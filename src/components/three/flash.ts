/**
 * Dibujos propios estilo flash de tatuaje, en una caja de unos 100 x 100 con la y hacia abajo.
 * `shape` es la silueta que se recorta como sticker; `parts` son las capas de tinta.
 */
export interface Flash {
  shape: string
  parts: { d: string; fill?: 'pink' | 'green' | 'black' | 'bone'; line?: number }[]
}

const circle = (x: number, y: number, r: number) => `M${x - r},${y}a${r},${r} 0 1,0 ${r * 2},0a${r},${r} 0 1,0 ${-r * 2},0Z`

const SWALLOW_BODY =
  'M-46,-6C-38,-17 -24,-19 -14,-11C-10,-30 6,-46 38,-50C30,-36 24,-20 10,-7C22,0 34,9 52,20C38,22 30,21 22,16C29,27 35,38 38,52C22,42 10,29 2,16C-6,24 -20,40 -44,44C-40,26 -35,11 -26,2C-33,2 -40,-2 -46,-6Z'
export const SWALLOW: Flash = {
  shape: SWALLOW_BODY,
  parts: [
    { d: SWALLOW_BODY, fill: 'black', line: 3 },
    { d: 'M-30,-1C-18,10 -8,13 4,12C-2,2 -16,-4 -30,-1Z', fill: 'pink' },
    { d: 'M2,-16C8,-28 18,-37 29,-43C24,-32 16,-21 6,-12Z', fill: 'green' },
    { d: 'M-20,9C-26,18 -32,28 -36,37C-26,33 -17,24 -9,14Z', fill: 'green' },
    { d: circle(-33, -9, 2.6), fill: 'bone' },
  ],
}

const HILT = 'M-24,-20C-12,-26 12,-26 24,-20C27,-13 20,-9 14,-13L-14,-13C-20,-9 -27,-13 -24,-20Z'
const BLADE = 'M-8,-13L8,-13L7,30L0,52L-7,30Z'
export const DAGGER: Flash = {
  shape: `${BLADE}${HILT}M-5,-22L5,-22L5,-42L-5,-42Z${circle(0, -47, 7)}`,
  parts: [
    { d: BLADE, fill: 'bone', line: 2.6 },
    { d: 'M0,-11L8,-13L7,30L0,52Z', fill: 'black' },
    { d: 'M-5,-22L5,-22L5,-42L-5,-42Z', fill: 'black', line: 2.6 },
    { d: 'M-5,-27L5,-31M-5,-34L5,-38', fill: undefined, line: 0 },
    { d: HILT, fill: 'green', line: 2.6 },
    { d: circle(0, -47, 6), fill: 'pink', line: 2.6 },
  ],
}

const ROSE_HEAD = 'M0,-40C18,-48 38,-32 34,-12C46,2 34,26 14,26C4,36 -22,34 -28,20C-46,12 -44,-14 -32,-20C-32,-38 -14,-48 0,-40Z'
const LEAF_R = 'M22,24C36,18 50,26 56,42C40,46 26,40 22,24Z'
const LEAF_L = 'M-24,24C-40,20 -52,30 -56,44C-40,48 -26,40 -24,24Z'
export const ROSE: Flash = {
  shape: ROSE_HEAD + LEAF_R + LEAF_L,
  parts: [
    { d: LEAF_R, fill: 'green', line: 2.8 },
    { d: LEAF_L, fill: 'green', line: 2.8 },
    { d: 'M26,27C36,30 46,36 52,40M-28,27C-38,31 -46,38 -52,42', line: 1.8 },
    { d: ROSE_HEAD, fill: 'pink', line: 3 },
    // Pétalos por capas, de afuera hacia el botón
    { d: 'M-32,-20C-46,-8 -44,14 -28,20C-14,22 -14,8 -20,-4C-23,-12 -26,-18 -32,-20Z', line: 2.4 },
    { d: 'M34,-12C46,4 34,26 14,26C8,20 16,10 24,2C30,-4 32,-8 34,-12Z', line: 2.4 },
    { d: 'M-28,20C-20,34 4,36 14,26C22,14 10,10 0,15C-10,19 -20,12 -28,20Z', line: 2.4 },
    { d: 'M-28,20C-22,14 -12,18 -2,15C-8,24 -18,26 -28,20ZM14,26C10,18 18,8 25,1C28,10 24,20 14,26ZM-36,-14C-32,-4 -34,8 -28,19C-42,12 -42,-6 -36,-14Z', fill: 'black' },
    { d: 'M-21,-14C-24,6 -10,17 4,15C20,13 27,-4 23,-20C12,-10 -8,-8 -21,-14Z', fill: 'pink', line: 2.4 },
    { d: 'M-20,-2C-14,8 4,10 23,-10C21,6 14,15 4,15C-8,16 -18,8 -20,-2Z', fill: 'black' },
    { d: 'M-21,-14C-17,-31 19,-35 23,-20C12,-10 -8,-8 -21,-14Z', fill: 'black', line: 2.4 },
    { d: 'M-13,-17C-9,-27 11,-29 15,-21C8,-14 -5,-13 -13,-17Z', fill: 'pink' },
    { d: 'M-4,-18C-1,-24 8,-24 8,-20C5,-17 0,-17 -4,-18Z', fill: 'black' },
  ],
}

const RAZOR_BLADE = 'M-50,-22L12,-26C20,-26 22,-18 20,-12L-44,0C-54,0 -56,-14 -50,-22Z'
const RAZOR_GRIP = 'M10,-24C32,-16 48,6 52,36C52,45 43,46 40,38C34,16 24,0 6,-8Z'
export const RAZOR: Flash = {
  shape: RAZOR_BLADE + RAZOR_GRIP,
  parts: [
    { d: RAZOR_BLADE, fill: 'bone', line: 2.8 },
    { d: 'M-52,-8L20,-17L20,-12L-44,0C-50,0 -52,-4 -52,-8Z', fill: 'black' },
    { d: RAZOR_GRIP, fill: 'pink', line: 2.8 },
    { d: circle(15, -17, 3), fill: 'bone', line: 2 },
    { d: circle(44, 30, 2.4), fill: 'bone', line: 2 },
  ],
}

const HEART_SHAPE = 'M0,42C-52,8 -46,-38 -18,-36C-6,-35 0,-24 0,-20C0,-24 6,-35 18,-36C46,-38 52,8 0,42Z'
const RIBBON = 'M-46,-6C-24,-14 22,4 48,-8L46,10C22,20 -22,2 -48,12Z'
export const HEART: Flash = {
  shape: HEART_SHAPE + RIBBON,
  parts: [
    { d: HEART_SHAPE, fill: 'pink', line: 3 },
    { d: 'M0,42C28,24 42,2 36,-22C34,2 20,20 0,42Z', fill: 'black' },
    { d: 'M-30,-22C-28,-28 -24,-30 -19,-29', line: 2.4 },
    { d: RIBBON, fill: 'bone', line: 2.8 },
  ],
}

export const EIGHT: Flash = {
  shape: circle(0, 0, 40),
  parts: [
    { d: circle(0, 0, 40), fill: 'black', line: 3 },
    { d: circle(-3, -6, 19), fill: 'bone' },
    { d: `${circle(-3, -12, 5)}${circle(-3, 0.5, 6.5)}`, line: 4 },
    { d: 'M16,28C25,22 30,13 31,4C35,16 28,27 16,28Z', fill: 'green' },
  ],
}

type Point = [number, number]
/** Telaraña para spray de línea, en una caja de -1 a 1. */
export const WEB: Point[][] = (() => {
  const spokes = 8
  const at = (i: number, r: number): Point => [Math.cos((i / spokes) * Math.PI * 2 + 0.2) * r, Math.sin((i / spokes) * Math.PI * 2 + 0.2) * r]
  const lines: Point[][] = Array.from({ length: spokes / 2 }, (_, i) => [at(i, 1), at(i + spokes / 2, 1)])
  for (const r of [0.34, 0.62, 0.9]) {
    const ring: Point[] = []
    for (let i = 0; i < spokes; i++) ring.push(at(i, r), at(i + 0.5, r * 0.76))
    lines.push([...ring, at(0, r)])
  }
  return lines
})()

/** Carita derretida: la usa la bodega. */
const MELT =
  'M0,-44C27,-44 43,-25 43,-2C43,8 42,14 39,20C39,31 37,41 32,41C27,41 28,31 24,33C20,36 21,56 15,56C9,56 11,41 5,42C-1,43 0,49 -6,49C-12,49 -10,39 -16,38C-22,37 -21,48 -27,47C-33,46 -31,31 -36,22C-41,14 -43,6 -43,-2C-43,-25 -27,-44 0,-44Z'
export const SMILEY: Flash = {
  shape: MELT,
  parts: [
    { d: MELT, fill: 'green', line: 3 },
    { d: 'M29,-31C40,-20 43,-4 40,12C39,21 38,33 32,38C30,28 25,28 21,33C33,14 37,-10 29,-31Z', fill: 'black' },
    { d: 'M-15,-25C-9,-26 -7,-18 -8,-10C-9,-3 -18,-2 -20,-9C-21,-16 -20,-24 -15,-25Z', fill: 'black' },
    { d: 'M9,-23L22,-7M22,-23L9,-7', line: 5 },
    { d: 'M-29,5C-20,31 16,32 27,5C16,16 -17,17 -29,5Z', fill: 'black' },
    { d: 'M-33,8C-31,4 -28,2 -25,2M31,8C29,4 26,2 23,2', line: 3 },
    { d: 'M-8,21C-3,23 3,23 8,20C8,27 -7,29 -8,21Z', fill: 'pink' },
  ],
}
