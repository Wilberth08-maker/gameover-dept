// Silla de barbero, medidas en metros. Frente = +z. Las posturas mueven respaldo y descansapiés.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Aquí solo importa el nombre: los materiales de verdad están en src/components/barber/chairLive.ts
const named = (name) => Object.assign(new T.MeshBasicMaterial(), { name })
const [leather, piping, shell, facet, rubber, chrome, satin, seam, dome] = ['leather', 'piping', 'shell', 'facet', 'rubber', 'chrome', 'satin', 'seam', 'dome'].map(named)

const mesh = (g, m, p = [0, 0, 0], r = [0, 0, 0]) => { const o = new T.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; return o }
const box = (w, h, d, r, m, p, rot) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m, p, rot)
const v = (a) => a.map((p) => new T.Vector3(...p))
const tube = (pts, r, m, closed = false, n = 48) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(v(pts), closed, 'centripetal'), n, r, 8, closed), m)
const cyl = (a, b, h, m, p, rot, n = 56) => mesh(new T.CylinderGeometry(a, b, h, n), m, p, rot)

/** Contorno suave cerrado por puntos. */
const outline = (pts) => { const c = new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(x, y, 0)), true, 'centripetal'); const p = c.getSpacedPoints(144).slice(0, -1).map((q) => new T.Vector2(q.x, q.y)); return T.ShapeUtils.area(p) < 0 ? p.reverse() : p }

/**
 * Cojín: anillos del contorno que se encogen hacia el centro, con perfil inflado.
 * `front(x, y)` da el abultado extra de la cara.
 */
function cushion(points, depth, round, face = () => 0) {
  const n = points.length, cx = points.reduce((s, p) => s + p.x, 0) / n, cy = points.reduce((s, p) => s + p.y, 0) / n
  const nor = points.map((p, i) => { const a = points[(i + n - 1) % n], b = points[(i + 1) % n]; return new T.Vector2(b.y - a.y, a.x - b.x).normalize() })
  const rings = []
  const put = (inset, z, k = 1) => rings.push(points.map((p, i) => { const x = cx + (p.x - nor[i].x * inset - cx) * k, y = cy + (p.y - nor[i].y * inset - cy) * k; return [x, y, z] }))
  const S = 7, C = 9
  for (let i = 0; i <= C; i++) { const k = i / C; put(round, -depth / 2, Math.max(k, .001)) }
  for (let i = 1; i <= S; i++) { const a = (i / S) * Math.PI / 2; put(round * (1 - Math.sin(a)), -depth / 2 + round * (1 - Math.cos(a))) }
  for (let i = 0; i <= S; i++) { const a = (i / S) * Math.PI / 2; put(round * (1 - Math.cos(a)), depth / 2 - round * (1 - Math.sin(a))) }
  for (let i = C - 1; i >= 0; i--) { const k = Math.max(i / C, .001); put(round, depth / 2, k) }
  const pos = [], idx = [], uv = []
  rings.forEach((ring, j) => ring.forEach(([x, y, z]) => { const e = j > C + 2 * S ? 1 - ((rings.length - 1 - j) / C) ** 6 : 0; pos.push(x, y, z + (j >= C + 2 * S ? e * face(x, y) : 0)); uv.push(x * 2.4, y * 2.4) }))
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
  // El centro de cada cara es un solo punto: una sola normal, o se ve un piquito
  const q = g.attributes.normal
  for (const ring of [0, rings.length - 1]) { const m = new T.Vector3(); for (let i = 0; i < n; i++) m.add(new T.Vector3().fromBufferAttribute(q, ring * n + i)); m.normalize(); for (let i = 0; i < n; i++) q.setXYZ(ring * n + i, m.x, m.y, m.z) }
  return g
}
const loop = (points, z, r, m, inset = 0) => { const c = new T.CatmullRomCurve3(points.filter((_, i) => i % 3 === 0).map((p) => new T.Vector3(p.x * (1 - inset), p.y * (1 - inset), z)), true); return mesh(new T.TubeGeometry(c, 160, r, 6, true), m) }
/** Placa extruida de lado: dibujo en (z, y), grosor en x. */
function plate(pts, thick, bevel, m, smooth = true) {
  const s = smooth ? new T.Shape(outline(pts)) : new T.Shape(pts.map(([a, b]) => new T.Vector2(a, b)))
  const g = toCreasedNormals(new T.ExtrudeGeometry(s, { depth: thick - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 20 }), .6)
  g.translate(0, 0, -thick / 2 + bevel); g.rotateY(-Math.PI / 2); return mesh(g, m)
}

/** Junta las piezas que se mueven juntas y comparten material: de más de cien dibujos por cuadro a menos de veinte. */
function bake(node) {
  node.updateMatrixWorld(true)
  const inverse = node.matrixWorld.clone().invert(), byMaterial = new Map(), moving = []
  const visit = (o) => {
    for (const child of [...o.children]) {
      if (child.userData.moves) { moving.push([child, inverse.clone().multiply(o.matrixWorld)]); continue }
      if (child.isMesh) {
        const g = child.geometry.clone().applyMatrix4(inverse.clone().multiply(child.matrixWorld)), n = g.attributes.position.count
        if (!g.attributes.uv) g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(n * 2), 2))
        if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i))
        byMaterial.set(child.material, [...(byMaterial.get(child.material) ?? []), g])
      }
      visit(child)
    }
  }
  visit(node)
  moving.forEach(([child]) => bake(child))
  node.clear()
  for (const [material, list] of byMaterial) node.add(mesh(mergeGeometries(list), material))
  // Las piezas móviles cuelgan de grupos sin girar: su posición local no cambia
  for (const [child] of moving) node.add(child)
}

export function buildChair() {
  const chair = new T.Group(), base = new T.Group(), top = new T.Group(); chair.add(base, top)
  // Base: goma, disco abombado, campana y pistón
  base.add(cyl(.335, .342, .03, rubber, [0, .015, 0], undefined, 96))
  const bell = [[0, .1], [.09, .1], [.105, .092], [.13, .07], [.2, .052], [.28, .042], [.318, .034], [.322, .028]].map(([x, y]) => new T.Vector2(x, y))
  base.add(mesh(new T.LatheGeometry(new T.SplineCurve(bell).getPoints(60), 96), dome))
  base.add(cyl(.088, .104, .14, chrome, [0, .16, 0]), cyl(.096, .096, .012, satin, [0, .232, 0]), cyl(.062, .062, .22, chrome, [0, .32, 0]))
  // Pedal de la bomba
  top.add(tube([[-.05, .3, .05], [-.13, .27, .1], [-.2, .215, .15], [-.24, .2, .2]], .009, chrome), box(.06, .018, .05, .008, rubber, [-.245, .2, .21], [0, .5, 0]))
  // Bastidor
  top.add(box(.42, .05, .42, .015, shell, [0, .405, 0]))
  // Asiento
  const seatShape = outline([[-.255, -.2], [-.262, .0], [-.27, .19], [-.215, .262], [0, .285], [.215, .262], [.27, .19], [.262, 0], [.255, -.2], [.2, -.245], [0, -.25], [-.2, -.245]])
  const seat = new T.Group(); seat.position.set(0, .535, .02); seat.rotation.x = Math.PI / 2 - .05
  // La extrusión mira a +z; girada, su cara queda arriba (-z local = arriba)
  const sg = cushion(seatShape, .155, .05, (x, y) => .042 * (1 - (x / .27) ** 2) * (1 - (y / .29) ** 2) - .012 * Math.exp(-((x / .12) ** 2 + ((y + .03) / .16) ** 2))); sg.rotateY(Math.PI)
  seat.add(mesh(sg, leather)); seat.add(loop(seatShape.map((p) => new T.Vector2(-p.x, p.y)), -.05, .0055, piping, -.004), loop(seatShape.map((p) => new T.Vector2(-p.x, p.y)), .055, .0055, piping, -.004))
  top.add(seat)
  // Costados facetados, brazos y palanca
  for (const s of [-1, 1]) {
    const side = new T.Group(); side.position.x = s * .325; top.add(side)
    const prof = [[-.3, .585], [.24, .585], [.262, .56], [.262, .36], [.235, .33], [.02, .3], [-.2, .4], [-.315, .5], [-.32, .56]]
    side.add(plate(prof, .07, .014, shell, false))
    // Relieve en punta de diamante de la cara de afuera
    const P = [[-.285, .57], [.235, .57], [.24, .355], [.01, .325], [-.29, .505]], apex = [.02, .455]
    const fp = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; const A = [s * .036, a[1], a[0]], B = [s * .036, b[1], b[0]], C = [s * .058, apex[1], apex[0]]; fp.push(...(s > 0 ? [...A, ...B, ...C] : [...B, ...A, ...C])) })
    const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.computeVertexNormals(); side.add(mesh(fg, facet))
    // Panel acanalado bajo el brazo
    side.add(box(.045, .17, .27, .012, shell, [0, .665, .0]))
    for (let i = 0; i < 7; i++) side.add(box(.054, .009, .215, .004, piping, [0, .61 + i * .0165, .0]))
    // Brazo: cojín con caída al frente y remate de cromo
    const arm = plate([[-.27, .735], [-.255, .775], [-.2, .79], [.0, .787], [.2, .772], [.285, .762], [.3, .745], [.29, .722], [.2, .722], [.0, .73], [-.2, .725], [-.25, .715]], .088, .017, leather)
    side.add(arm, plate([[-.29, .57], [-.29, .74], [-.27, .77], [-.225, .77], [-.225, .57]], .06, .012, shell, false), plate([[.13, .57], [.15, .73], [.21, .73], [.17, .57]], .05, .01, shell, false))
    side.add(box(.096, .05, .1, .012, satin, [0, .748, .27], [.05, 0, 0]))
  }
  const lever = new T.Group(); lever.position.set(-.395, .47, .1); top.add(lever)
  lever.add(cyl(.024, .024, .02, chrome, [0, 0, 0], [0, 0, Math.PI / 2]), cyl(.012, .012, .03, satin, [-.01, 0, 0], [0, 0, Math.PI / 2]), tube([[-.018, 0, 0], [-.022, .012, -.04], [-.024, .08, -.055], [-.026, .2, -.06]], .007, chrome), mesh(new T.CapsuleGeometry(.0115, .06, 8, 20), rubber, [-.026, .215, -.061]))

  // Respaldo: gira en la bisagra, detrás del asiento
  const back = new T.Group(); back.userData.moves = true; back.position.set(0, .575, -.225); top.add(back)
  const bo = outline([[-.2, .0], [-.222, .12], [-.225, .24], [-.258, .34], [-.285, .45], [-.27, .55], [-.2, .605], [-.1, .612], [0, .612], [.1, .612], [.2, .605], [.27, .55], [.285, .45], [.258, .34], [.225, .24], [.222, .12], [.2, 0], [.1, -.02], [-.1, -.02]])
  const bf = (x, y) => { const g = (d, w) => Math.exp(-((d / w) ** 2)); const ax = Math.abs(x); const wing = .02 * T.MathUtils.smoothstep(ax, .13, .22) * T.MathUtils.smoothstep(y, .22, .42); return .012 + .022 * g(y - .13, .11) * g(x, .19) + wing }
  const bg = cushion(bo, .1, .036, bf); back.add(mesh(bg, leather, [0, 0, .05]))
  const shellShape = bo.map((p) => new T.Vector2(p.x * .95, .3 + (p.y - .3) * .95))
  back.add(mesh(cushion(shellShape, .035, .014), shell, [0, 0, -.012]))
  back.add(loop(bo, .083, .0055, piping, -.003), loop(bo, .014, .0055, piping, -.003))
  const faceZ = (x, y) => .1 + bf(x, y) - .0005
  const stitch = (pts) => back.add(tube(pts.map(([x, y]) => [x, y, faceZ(x, y)]), .0026, seam, false, 60))
  stitch([[-.125, .245], [-.06, .243], [0, .242], [.06, .243], [.125, .245]])
  for (const s of [-1, 1]) { stitch([[s * .118, .04], [s * .124, .14], [s * .127, .24], [s * .14, .3], [s * .18, .345], [s * .232, .37]]); stitch([[s * .095, .575], [s * .1, .5], [s * .104, .47]]) }
  // Cabecera: su marco y dos postes
  const head = new T.Group(); head.userData.moves = true; back.add(head)
  back.add(tube([[-.108, .598, .1], [-.11, .54, .117], [-.104, .468, .116], [-.08, .452, .114], [0, .45, .113], [.08, .452, .114], [.104, .468, .116], [.11, .54, .117], [.108, .598, .1]], .005, piping))
  const ho = outline([[-.088, .49], [-.094, .56], [-.092, .625], [-.07, .643], [0, .647], [.07, .643], [.092, .625], [.094, .56], [.088, .49], [.06, .478], [0, .476], [-.06, .478]])
  head.add(mesh(cushion(ho, .085, .028, (x, y) => .008 * (1 - (x / .1) ** 2) * (1 - ((y - .56) / .1) ** 2)), leather, [0, -.02, .078]), loop(ho.map((p) => new T.Vector2(p.x, p.y - .02)), .108, .0045, piping))
  for (const s of [-1, 1]) head.add(box(.018, .16, .006, .002, satin, [s * .035, .5, -.034]))
  head.add(box(.13, .05, .02, .006, shell, [0, .47, -.035]))
  // Atrás: placa de bisagra y soportes
  back.add(box(.3, .1, .022, .008, shell, [0, .07, -.036]))
  for (const s of [-1, 1]) { back.add(box(.03, .17, .014, .005, satin, [s * .1, .06, -.05])); for (const y of [.02, .115]) back.add(cyl(.008, .008, .008, shell, [s * .1, y, -.059], [Math.PI / 2, 0, 0], 6)) }
  back.add(cyl(.016, .016, .46, satin, [0, -.005, -.02], [0, 0, Math.PI / 2]))
  // Costura del forro de atrás
  back.add(loop(shellShape.map((p) => new T.Vector2(p.x * .84, .3 + (p.y - .3) * .88)), -.029, .0022, seam))

  // Descansapiés: gira bajo el frente del asiento
  const leg = new T.Group(); leg.userData.moves = true; leg.position.set(0, .47, .25); top.add(leg)
  const lo = outline([[-.17, -.02], [-.178, -.15], [-.17, -.285], [-.14, -.305], [0, -.31], [.14, -.305], [.17, -.285], [.178, -.15], [.17, -.02], [.14, 0], [0, .004], [-.14, 0]])
  leg.add(mesh(cushion(lo, .06, .024, (x) => .012 * (1 - (x / .18) ** 2)), leather, [0, 0, .02]), loop(lo, .034, .0045, piping, -.002))
  for (const s of [-1, 1]) { leg.add(tube([[s * .1, -.022, .061], [s * .103, -.15, .063], [s * .1, -.285, .061]], .0024, seam)); leg.add(box(.014, .4, .02, .004, chrome, [s * .19, -.18, -.005])); leg.add(cyl(.011, .011, .02, satin, [s * .197, -.02, -.005], [0, 0, Math.PI / 2])) }
  const plateG = new T.Group(); plateG.userData.moves = true; plateG.position.set(0, -.372, -.005); leg.add(plateG)
  plateG.add(box(.41, .022, .235, .01, rubber, [0, 0, .115]))
  for (let i = 0; i < 9; i++) plateG.add(box(.36, .01, .011, .004, piping, [0, .013, .03 + i * .0215]))
  for (const s of [-1, 1]) { plateG.add(cyl(.008, .008, .05, chrome, [s * .13, -.032, .19])); plateG.add(cyl(.017, .019, .014, rubber, [s * .13, -.06, .19])) }

  bake(chair)
  return { root: chair, back, head, leg, plate: plateG }
}
