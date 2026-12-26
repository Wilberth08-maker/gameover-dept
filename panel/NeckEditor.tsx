import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { LoaderCircle, Trash2, Undo2 } from 'lucide-react'
import { api, type NeckJob, type Side } from './api'
import { BACKDROPS, type Backdrop } from './DropCard'
import { MAX_POINTS, MIN_POINTS, smoothNeck, type Point } from './neck'

interface Props {
  code: string
  side: Side
  backdrop: Backdrop
  onClose: () => void
  /** Devuelve true si se guardó. `null` quita la marca. */
  onSave: (points: Point[] | null) => Promise<boolean>
}

const GAP = 0.004
const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)
const BUTTON = 'flex h-11 items-center gap-1.5 rounded-lg border border-line px-3 text-xs hover:border-ash disabled:opacity-40'

/** Marca el borde del cuello: lo de arriba (maniquí y gancho) se borra. */
export function NeckEditor({ code, side, backdrop, onClose, onSave }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const preview = useRef<HTMLCanvasElement>(null)
  const drag = useRef(-1)
  const [job, setJob] = useState<NeckJob | null>(null)
  const [layer, setLayer] = useState<HTMLImageElement | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [zoom, setZoom] = useState(2)
  const [points, setPoints] = useState<Point[]>([])
  const [history, setHistory] = useState<Point[][]>([])

  useEffect(() => {
    dialog.current?.showModal()
    let alive = true
    const load = async () => {
      try {
        const next = await api.neckStart(code, side)
        const image = new Image()
        image.src = next.layer
        await image.decode()
        if (!alive) return
        setJob(next)
        setLayer(image)
        setPoints(next.points ?? [])
      } catch (cause) {
        if (alive) setError((cause as Error).message)
      }
    }
    void load()
    return () => {
      alive = false
    }
  }, [code, side])

  // Al abrir o acercar, el cuello queda a la vista
  useEffect(() => {
    const box = scroller.current
    if (!box || !job) return
    box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2
    box.scrollTop = 0
  }, [job, zoom])

  const ready = points.length >= MIN_POINTS
  const curve = smoothNeck(points)

  useEffect(() => {
    const canvas = preview.current
    if (!canvas || !layer) return
    const [w, h] = [layer.naturalWidth, layer.naturalHeight]
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    if (ready) {
      const line = smoothNeck(points)
      ctx.beginPath()
      ctx.moveTo(0, line[0][1] * h)
      for (const [x, y] of line) ctx.lineTo(x * w, y * h)
      ctx.lineTo(w, line[line.length - 1][1] * h)
      ctx.lineTo(w, h)
      ctx.lineTo(0, h)
      ctx.clip()
    }
    ctx.drawImage(layer, 0, 0)
  }, [layer, points, ready])

  const remember = () => setHistory((past) => [...past.slice(-49), points])
  const spot = (event: PointerEvent<SVGSVGElement>): Point => {
    const box = event.currentTarget.getBoundingClientRect()
    return [clamp((event.clientX - box.left) / box.width, 0, 1), clamp((event.clientY - box.top) / box.height, 0, 1)]
  }
  /** Un punto nunca rebasa a sus vecinos: la línea siempre va de izquierda a derecha. */
  const move = (index: number, [x, y]: Point) =>
    setPoints((now) =>
      now.map((p, i) => (i === index ? [clamp(x, i ? now[i - 1][0] + GAP : 0, i < now.length - 1 ? now[i + 1][0] - GAP : 1), clamp(y, 0, 1)] : p)),
    )

  const down = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0 || saving) return
    const box = event.currentTarget.getBoundingClientRect()
    const [x, y] = spot(event)
    const near = points.findIndex(([px, py]) => Math.hypot((px - x) * box.width, (py - y) * box.height) < 14)
    if (near < 0 && (points.length >= MAX_POINTS || points.some(([px]) => Math.abs(px - x) < GAP * 2))) return
    event.currentTarget.setPointerCapture(event.pointerId)
    remember()
    if (near >= 0) {
      drag.current = near
      return
    }
    const next = [...points, [x, y] as Point].sort((a, b) => a[0] - b[0])
    drag.current = next.findIndex((p) => p[0] === x)
    setPoints(next)
  }

  const remove = (index: number) => {
    remember()
    setPoints(points.filter((_, i) => i !== index))
  }

  const onKey = (event: KeyboardEvent, index: number) => {
    const step = event.shiftKey ? 0.01 : 0.002
    const by: Record<string, Point> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    if (event.key === 'Delete' || event.key === 'Backspace') remove(index)
    else if (by[event.key]) {
      remember()
      move(index, [points[index][0] + by[event.key][0], points[index][1] + by[event.key][1]])
    } else return
    event.preventDefault()
  }

  const save = async (value: Point[] | null) => {
    setSaving(true)
    const done = await onSave(value)
    setSaving(false)
    if (done) onClose()
  }

  const [w, h] = job ? [job.width, job.height] : [1, 1]
  const path = curve.map(([x, y]) => `${x * w},${y * h}`).join(' ')
  const dot = w / 90 / zoom

  return (
    <dialog
      ref={dialog}
      aria-label={`Marcar el cuello de ${code}, ${side}`}
      onClose={onClose}
      onCancel={(e) => saving && e.preventDefault()}
      className="m-auto max-h-[96dvh] [color-scheme:dark] w-full max-w-6xl overflow-y-auto rounded-2xl border border-line bg-carbon p-5 text-bone backdrop:bg-obsidian/80"
    >
      <h2 className="font-display text-4xl uppercase">Marcar cuello · {code} {side}</h2>
      <p className="mt-2 max-w-3xl text-xs leading-relaxed text-ash">
        Toca el borde del cuello de izquierda a derecha, con 5 a 9 puntos. Empieza y termina en lo más alto de la tela: todo lo que
        quede arriba de la línea se borra. Arrastra un punto para corregirlo; doble clic o Supr lo quita.
      </p>

      {error && <p role="alert" className="mt-6 text-sm text-hold">{error}</p>}
      {!job && !error && (
        <p role="status" className="mt-10 mb-10 flex items-center justify-center gap-3 text-sm text-ash">
          <LoaderCircle className="animate-spin" size={20} /> Preparando la foto. La primera del día puede tardar hasta un minuto…
        </p>
      )}

      {job && (
        <div className="mt-4 grid gap-4 md:grid-cols-[3fr_2fr]">
          <div ref={scroller} className="h-[58dvh] overflow-auto [color-scheme:dark] rounded-lg border border-line bg-obsidian">
            <div className="relative" style={{ width: `${zoom * 100}%`, aspectRatio: `${w} / ${h}` }}>
              <img src={job.photo} alt="" draggable={false} className="absolute inset-0 size-full select-none" />
              <svg
                viewBox={`0 0 ${w} ${h}`}
                className="absolute inset-0 size-full cursor-crosshair touch-none"
                onPointerDown={down}
                onPointerMove={(e) => drag.current >= 0 && move(drag.current, spot(e))}
                onPointerUp={() => (drag.current = -1)}
                onPointerCancel={() => (drag.current = -1)}
              >
                {ready && (
                  <>
                    <polygon points={`0,0 0,${curve[0][1] * h} ${path} ${w},${curve[curve.length - 1][1] * h} ${w},0`} className="fill-stamp/35" />
                    <polyline points={`0,${curve[0][1] * h} ${path} ${w},${curve[curve.length - 1][1] * h}`} fill="none" strokeWidth={dot / 3} className="stroke-neon" />
                  </>
                )}
                {points.map(([x, y], i) => (
                  <circle
                    key={i}
                    cx={x * w}
                    cy={y * h}
                    r={dot}
                    tabIndex={0}
                    role="button"
                    aria-label={`Punto ${i + 1}. Flechas para moverlo, Supr para quitarlo`}
                    strokeWidth={dot / 3}
                    className="cursor-grab fill-neon stroke-obsidian outline-none focus-visible:fill-bone"
                    onKeyDown={(e) => onKey(e, i)}
                    onDoubleClick={() => remove(i)}
                  />
                ))}
              </svg>
            </div>
          </div>
          <figure className="min-w-0">
            <canvas ref={preview} role="img" aria-label="Vista previa del recorte" className={`h-[54dvh] w-full rounded-lg object-contain p-2 ${BACKDROPS[backdrop]}`} />
            <figcaption className="mt-1 text-center text-xs text-ash">Así va a quedar</figcaption>
          </figure>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {job && (
          <>
            <label className="flex items-center gap-2 text-xs text-ash">
              Acercar
              <input type="range" min={1} max={4} step={0.5} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="accent-neon" />
            </label>
            <button
              type="button"
              className={BUTTON}
              disabled={!history.length || saving}
              onClick={() => {
                setPoints(history[history.length - 1])
                setHistory(history.slice(0, -1))
              }}
            >
              <Undo2 size={14} /> Deshacer
            </button>
            <button type="button" className={BUTTON} disabled={!points.length || saving} onClick={() => (remember(), setPoints([]))}>
              <Trash2 size={14} /> Empezar de nuevo
            </button>
            {job.points && (
              <button type="button" className={BUTTON} disabled={saving} onClick={() => void save(null)}>
                Guardar sin marca
              </button>
            )}
          </>
        )}
        <span className="flex-1" />
        <button type="button" onClick={onClose} disabled={saving} className="h-11 px-4 text-sm text-ash">Cancelar</button>
        {job && (
          <button type="button" disabled={!ready || saving} onClick={() => void save(points)} className="h-11 rounded-lg bg-neon px-5 text-sm font-bold text-obsidian disabled:opacity-60">
            {saving ? 'Guardando…' : ready ? 'Guardar cuello' : `Faltan ${MIN_POINTS - points.length} puntos`}
          </button>
        )}
      </div>
    </dialog>
  )
}
