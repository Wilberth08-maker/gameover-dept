import { buildChair } from './model.js'

const base64 = (bytes) => {
  let text = ''
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return btoa(text)
}

/** Guarda diferencias y separa bytes altos y bajos: así comprime mucho mejor. Lo deshace unpack() en chairLive.ts. */
function pack(values, stride) {
  const n = values.length
  const out = new Uint8Array(n * 2)
  for (let i = 0; i < n; i++) {
    const delta = (values[i] - (i >= stride ? values[i - stride] : 0)) & 0xffff
    out[i] = delta & 255
    out[n + i] = delta >> 8
  }
  return out
}

/** Junta la forma en un solo archivo: encabezado y, por pieza, posiciones, normales, textura e índices. */
window.exportShape = async () => {
  const parts = buildChair()
  const listing = []
  const chunks = []
  for (const [part, group] of Object.entries(parts)) {
    for (const { geometry, material } of group.children.filter((child) => child.isMesh)) {
      const { position, normal, uv } = geometry.attributes
      const known = new Map()
      const P = [], N = [], U = [], I = []
      for (const i of geometry.index.array) {
        const p = [position.getX(i), position.getY(i), position.getZ(i)].map((v) => Math.round(v * 32767))
        const n = [normal.getX(i), normal.getY(i), normal.getZ(i)].map((v) => Math.round(v * 127))
        // Solo la piel usa textura. Entre 8 para que quepa en el rango; el material lo compensa
        const u = material.name === 'leather' ? [uv.getX(i), uv.getY(i)].map((v) => Math.round((v / 8) * 32767)) : [0, 0]
        if ([...p, ...u].some((v) => Math.abs(v) > 32767)) throw new Error(`Fuera de rango: ${part}/${material.name}`)
        const key = [...p, ...n, ...u].join()
        let at = known.get(key)
        if (at === undefined) {
          known.set(key, (at = known.size))
          P.push(...p)
          N.push(...n)
          U.push(...u)
        }
        I.push(at)
      }
      listing.push({ part, material: material.name, vertices: known.size, indices: I.length })
      if (known.size > 65535) throw new Error(`Demasiados vértices: ${part}/${material.name}`)
      chunks.push(pack(P, 3), pack(N, 3), pack(U, 2), pack(I, 1))
    }
  }
  let head = JSON.stringify(listing)
  while (head.length % 4) head += ' '
  const blob = new Blob([new Uint32Array([head.length]), head, ...chunks])
  return { data: base64(new Uint8Array(await blob.arrayBuffer())), vertices: listing.reduce((sum, item) => sum + item.vertices, 0) }
}

/** Imagen de respaldo de una postura, con el mismo código que la silla en vivo. */
let live
window.still = async (lean, front) => {
  live ??= await (await import('../../src/components/barber/chairLive.ts')).createChair()
  live.resize(720 / devicePixelRatio, 618 / devicePixelRatio)
  live.go(lean, front, true)
  return live.canvas.toDataURL('image/png').split(',')[1]
}
window.ready = true
