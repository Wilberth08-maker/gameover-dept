/**
 * Servidor del panel. Solo existe con `npm run dev`: no forma parte de la web publicada.
 * Escribe en src/data y public/drops, por eso solo acepta peticiones de esta misma computadora.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import { createInterface } from 'node:readline'
import type { Plugin } from 'vite'
import { CATEGORIES, EDITABLE, findErrors } from '../scripts/drop_rules.mjs'
import type { Drop, DropChanges, DropImage, Overrides } from '../src/lib/mergeDrops'
import { isNeck, smoothNeck, type Point } from './neck'

const ROOT = path.resolve(import.meta.dirname, '..')
const DATA = path.join(ROOT, 'src', 'data')
const UPLOADS = path.join(ROOT, 'fotos-originales')
const ORIGINALS = path.join(ROOT, 'scripts', '.cache', 'originales')
const PANEL_FIXES = path.join(ROOT, 'scripts', 'panel_fixes.json')
const PYTHON = path.join(ROOT, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')
const MAX_UPLOAD = 25 * 1024 * 1024
/** Sin fotos nuevas en este tiempo, se cierra Python para devolver la memoria. */
const WORKER_IDLE_MS = 3 * 60_000

class PanelError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message)
  }
}

const readData = async <T>(file: string): Promise<T> => JSON.parse(await readFile(path.join(DATA, file), 'utf8'))

/** Escribe aparte y renombra: un corte de luz no deja el JSON a medias. */
const writeData = (file: string, value: unknown) => writeJson(path.join(DATA, file), value)
async function writeJson(target: string, value: unknown) {
  await writeFile(`${target}.tmp`, `${JSON.stringify(value, null, 2)}\n`)
  await rename(`${target}.tmp`, target)
}

const loadAll = async () => ({
  base: await readData<Drop[]>('drops.json'),
  extra: await readData<Drop[]>('drops.extra.json'),
  overrides: await readData<Overrides>('drops.overrides.json'),
})

/* ---------- Proceso de Python ---------- */

type Reply = { id: number; image?: DropImage; error?: string }
let worker: ChildProcess | null = null
let idle: NodeJS.Timeout | undefined
let nextJob = 1
const jobs = new Map<number, (reply: Reply) => void>()

function stopWorker() {
  clearTimeout(idle)
  worker?.kill()
  worker = null
}

function startWorker(): ChildProcess {
  if (!existsSync(PYTHON)) throw new PanelError('Falta el entorno de Python (.venv). Revisa CLAUDE.md, sección Fase 2.', 500)
  const child = spawn(PYTHON, [path.join(ROOT, 'scripts', 'cut_worker.py')], { cwd: ROOT, windowsHide: true })
  createInterface({ input: child.stdout! }).on('line', (line) => {
    const reply = JSON.parse(line) as Reply
    jobs.get(reply.id)?.(reply)
    jobs.delete(reply.id)
  })
  child.stderr!.on('data', (chunk) => process.stderr.write(`[recorte] ${chunk}`))
  const onEnd = () => {
    if (worker === child) worker = null
    for (const [id, resolve] of jobs) resolve({ id, error: 'El recorte se detuvo. Intenta de nuevo.' })
    jobs.clear()
  }
  child.on('exit', onEnd)
  child.on('error', onEnd)
  return child
}

async function cut(file: string, name: string, fix: Fix = {}, layer = false): Promise<DropImage> {
  clearTimeout(idle)
  worker ??= startWorker()
  const id = nextJob++
  const reply = await new Promise<Reply>((resolve) => {
    jobs.set(id, resolve)
    worker!.stdin!.write(`${JSON.stringify({ id, path: file, name, layer, fix: { ...fix, ...(fix.neck ? { neck: smoothNeck(fix.neck) } : {}) } })}\n`)
  })
  if (jobs.size === 0) idle = setTimeout(stopWorker, WORKER_IDLE_MS)
  if (!reply.image) throw new PanelError(reply.error ?? 'No se pudo recortar la foto.', 422)
  return reply.image
}

/* ---------- Ayudas de cada recorte ---------- */

interface Fix {
  method?: string
  outline?: Point[]
  neck?: Point[]
  clips?: unknown
}
/** Lo que se le hizo en el panel a una foto: `image` es el recorte al que pertenece y `source`, su original. */
type PanelFix = { image: string; source: string; fix: Fix }
type PanelFixes = Record<string, PanelFix>

const readJson = async <T>(file: string): Promise<T> => JSON.parse(await readFile(file, 'utf8'))
const readFixes = () => readJson<PanelFixes>(PANEL_FIXES)
const writeFixes = (fixes: PanelFixes) => writeJson(PANEL_FIXES, Object.fromEntries(Object.entries(fixes).sort(([a], [b]) => a.localeCompare(b))))

/** Foto publicada, su original y las ayudas con que se recortó, vengan del panel o del PDF. */
async function currentPhoto(code: string, side: string) {
  if (side !== 'frente' && side !== 'espalda') throw new PanelError('Lado inválido')
  const { base, extra, overrides } = await loadAll()
  const drop = [...base, ...extra].find((d) => d.code === code)
  const key: 'frontImage' | 'backImage' = side === 'frente' ? 'frontImage' : 'backImage'
  const previous = drop && { ...drop, ...overrides[code] }[key]
  if (!previous) throw new PanelError('Esta prenda no tiene esa foto', 404)
  const image = path.basename(previous.src, '.webp')
  const own = (await readFixes())[`${code}-${side}`]
  const known = own?.image === image ? own : { image, source: image, fix: (await readJson<Record<string, Fix>>(path.join(ROOT, 'scripts', 'cutout_fixes.json')))[image] ?? {} }
  // Siempre desde el mismo original: recortar una copia de la copia le quitaría nitidez
  const source = path.join(ORIGINALS, `${known.source}.jpg`)
  if (!existsSync(source)) throw new PanelError('No encuentro la foto original. Vuelve a subirla.', 404)
  return { key, previous, source, known }
}

async function republish(code: string, side: string, change: (fix: Fix) => Fix) {
  const { key, previous, source, known } = await currentPhoto(code, side)
  const fix = change(known.fix)
  const hash = createHash('sha1').update(await readFile(source)).update(JSON.stringify(fix)).digest('hex').slice(0, 8)
  const name = `${code}-${side}-${hash}`
  const image = await cut(source, name, fix)
  await writeFixes({ ...(await readFixes()), [`${code}-${side}`]: { image: name, source: known.source, fix } })
  await replaceImage(code, key, previous, image)
}

/* ---------- Operaciones ---------- */

async function applyChanges(code: string, changes: DropChanges) {
  const { base, extra, overrides } = await loadAll()
  const own = extra.find((d) => d.code === code)
  const fromPdf = base.find((d) => d.code === code)
  if (!own && !fromPdf) throw new PanelError(`${code} no existe`, 404)

  const { hidden, ...fields } = changes
  if (own) {
    Object.assign(own, fields)
    await writeData('drops.extra.json', extra)
  }
  const next: Record<string, unknown> = { ...overrides[code], ...(own ? {} : fields), ...(hidden === undefined ? {} : { hidden }) }
  // Lo que vuelve a ser igual al PDF deja de ser una corrección
  for (const [key, value] of Object.entries(next)) {
    const original = key === 'hidden' ? false : fromPdf?.[key as keyof Drop]
    if (JSON.stringify(value) === JSON.stringify(original)) delete next[key]
  }
  if (Object.keys(next).length) overrides[code] = next as DropChanges
  else delete overrides[code]
  await writeData('drops.overrides.json', Object.fromEntries(Object.entries(overrides).sort(([a], [b]) => a.localeCompare(b))))
}

async function save(body: { code: string; changes: DropChanges }) {
  const errors = findErrors(body.changes ?? {}, EDITABLE)
  if (errors.length) throw new PanelError(errors.join(' · '))
  await applyChanges(String(body.code), body.changes)
}

async function create(body: { category: Drop['category']; name: string; size: string; price: number; stock: number }) {
  const { category, name, size, price, stock } = body
  const prefix = Object.hasOwn(CATEGORIES, category) && CATEGORIES[category]
  if (!prefix) throw new PanelError('Elige una categoría')
  const errors = findErrors({ name, size, price, stock }, EDITABLE)
  if (stock < 1) errors.push('debe haber al menos 1 pieza')
  if (errors.length) throw new PanelError(errors.join(' · '))

  const { base, extra } = await loadAll()
  const last = Math.max(0, ...[...base, ...extra].filter((d) => d.code.startsWith(prefix)).map((d) => Number(d.code.slice(4))))
  const code = `${prefix}-${String(last + 1).padStart(3, '0')}`
  extra.push({
    id: code.toLowerCase(), code, category, name: name.trim().toUpperCase(), size: size.trim().toUpperCase(),
    price, stock, status: 'disponible', frontImage: null, backImage: null,
  })
  await writeData('drops.extra.json', extra)
  return { code }
}

async function uploadPhoto(code: string, side: string, data: Buffer) {
  if (side !== 'frente' && side !== 'espalda') throw new PanelError('Lado inválido')
  const { base, extra, overrides } = await loadAll()
  const drop = [...base, ...extra].find((d) => d.code === code)
  if (!drop) throw new PanelError(`${code} no existe`, 404)
  if (!data.length) throw new PanelError('La foto llegó vacía')

  const key = side === 'frente' ? 'frontImage' : 'backImage'
  // El nombre cambia con la foto: el celular del cliente nunca muestra la versión vieja guardada
  const name = `${code}-${side}-${createHash('sha1').update(data).digest('hex').slice(0, 8)}`
  await mkdir(UPLOADS, { recursive: true })
  const original = path.join(UPLOADS, `${name}.jpg`)
  await writeFile(original, data)
  let image: DropImage
  try {
    image = await cut(original, name)
  } catch (error) {
    await rm(original, { force: true })
    throw error
  }
  await replaceImage(code, key, { ...drop, ...overrides[code] }[key], image)
  return { image }
}

async function replaceImage(code: string, key: 'frontImage' | 'backImage', previous: DropImage | null, image: DropImage) {
  await applyChanges(code, { [key]: image })
  // Solo se borran versiones hechas desde el panel; las del PDF se conservan
  if (previous && previous.src !== image.src && /-[0-9a-f]{8}\.webp$/.test(previous.src))
    await rm(path.join(ROOT, 'public', previous.src), { force: true })
}

const METHODS = ['normal', 'margen', 'luz', 'oscuro']

/** Vuelve a recortar la misma foto ayudando al modelo de otra forma. */
async function recut({ code, side, method }: { code: string; side: string; method: string }) {
  if (!METHODS.includes(method)) throw new PanelError('Recorte inválido')
  // El contorno manual taparía el nuevo intento; el cuello y las pinzas se conservan
  await republish(code, side, ({ neck, clips }) => ({ method, ...(neck && { neck }), ...(clips ? { clips } : {}) }))
}

/** Foto original y recorte sin limpiar: la vista previa la calcula el navegador mientras se mueven los puntos. */
async function neckStart({ code, side }: { code: string; side: string }) {
  const { source, known } = await currentPhoto(code, side)
  const { method, outline, neck } = known.fix
  const layer = await cut(source, known.image, { ...(method && { method }), ...(outline && { outline }) }, true)
  return { photo: `/scripts/.cache/originales/${known.source}.jpg`, layer: layer.src, width: layer.width, height: layer.height, points: neck ?? null }
}

async function saveNeck({ code, side, points }: { code: string; side: string; points: unknown }) {
  if (points !== null && !isNeck(points)) throw new PanelError('La marca del cuello no es válida')
  await republish(code, side, ({ neck: _, ...rest }) => (points ? { ...rest, neck: points } : rest))
}

/* ---------- HTTP ---------- */

function assertLocal(req: IncomingMessage) {
  const address = req.socket.remoteAddress ?? ''
  const host = (req.headers.host ?? '').replace(/:\d+$/, '')
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(address) && ['localhost', '127.0.0.1', '[::1]'].includes(host)
  // Una página ajena no puede enviar este encabezado sin permiso del navegador
  if (!local || req.headers['x-go-panel'] !== '1') throw new PanelError('El panel solo funciona desde esta computadora.', 403)
}

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_UPLOAD) throw new PanelError('La foto pesa más de 25 MB', 413)
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

async function handle(req: IncomingMessage): Promise<unknown> {
  assertLocal(req)
  const url = new URL(req.url ?? '/', 'http://localhost')
  const route = `${req.method} ${url.pathname}`
  if (route === 'GET /state') return loadAll()
  const body = await readBody(req)
  // En fila: dos guardados al mismo tiempo no se pisan
  const run = async () => {
    if (route === 'POST /save') return save(JSON.parse(body.toString()))
    if (route === 'POST /create') return create(JSON.parse(body.toString()))
    if (route === 'POST /recut') return recut(JSON.parse(body.toString()))
    if (route === 'POST /neck-start') return neckStart(JSON.parse(body.toString()))
    if (route === 'POST /neck') return saveNeck(JSON.parse(body.toString()))
    if (route === 'POST /photo') return uploadPhoto(url.searchParams.get('code') ?? '', url.searchParams.get('side') ?? '', body)
    throw new PanelError('Ruta desconocida', 404)
  }
  const result = queue.then(run)
  queue = result.catch(() => undefined)
  return result
}
let queue: Promise<unknown> = Promise.resolve()

function send(res: ServerResponse, status: number, value: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(value ?? { ok: true }))
}

export function panelServer(): Plugin {
  return {
    name: 'go-panel',
    apply: 'serve',
    enforce: 'pre',
    // Guardar en el panel no debe recargar las páginas abiertas; la web muestra el cambio al refrescarla
    hotUpdate({ file }) {
      if (/\/src\/data\/drops[.\w]*\.json$/.test(file)) return []
    },
    configureServer(server) {
      server.middlewares.use('/api/panel', (req, res) => {
        handle(req).then(
          (value) => send(res, 200, value),
          (error: unknown) => {
            if (!(error instanceof PanelError)) console.error('[panel]', error)
            send(res, error instanceof PanelError ? error.status : 500, {
              error: error instanceof PanelError ? error.message : 'Error inesperado. Revisa la terminal.',
            })
          },
        )
      })
      server.httpServer?.on('close', stopWorker)
    },
  }
}
