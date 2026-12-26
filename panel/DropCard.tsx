import { useRef, useState } from 'react'
import { Eye, EyeOff, ImagePlus, LoaderCircle, Minus, RefreshCw, Spline } from 'lucide-react'
import type { DropChanges, DropImage, DropStatus, MergedDrop } from '../src/lib/mergeDrops'
import { METHODS, type Side } from './api'

const NECKED = ['camisas', 'deportivo', 'hoodies']

const STATUS: { value: DropStatus; label: string; on: string }[] = [
  { value: 'disponible', label: 'Disponible', on: 'bg-bone text-obsidian' },
  { value: 'apartado', label: 'Apartado', on: 'bg-hold text-obsidian' },
  { value: 'vendido', label: 'Vendido', on: 'bg-stamp text-obsidian' },
]

export const BACKDROPS = { oscuro: 'bg-obsidian', claro: 'bg-zinc-300', verde: 'bg-green-700' }
export type Backdrop = keyof typeof BACKDROPS

interface PhotoSlotProps {
  code: string
  side: Side
  image: DropImage | null
  backdrop: Backdrop
  compare: boolean
  onUpload: (file: File) => Promise<void>
  onRecut: (method: string) => Promise<void>
  /** Solo en prendas con cuello. */
  onNeck?: () => void
}

function PhotoSlot({ code, side, image, backdrop, compare, onUpload, onRecut, onNeck }: PhotoSlotProps) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const attempt = useRef(0)
  const [over, setOver] = useState(false)

  const upload = async (file?: File) => {
    if (!file || busy) return
    setBusy(true)
    await onUpload(file)
    attempt.current = 0
    setBusy(false)
  }

  const recut = async () => {
    setBusy(true)
    attempt.current = (attempt.current + 1) % METHODS.length
    await onRecut(METHODS[attempt.current])
    setBusy(false)
  }
  const original = image?.src.replace('/drops/', '/scripts/.cache/originales/').replace('.webp', '.jpg')

  return (
    <div className="min-w-0 flex-1">
      <button
        type="button"
        aria-label={`${image ? 'Cambiar' : 'Agregar'} foto de ${side} de ${code}`}
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          void upload(e.dataTransfer.files[0])
        }}
        className={`group relative grid h-52 w-full place-items-center overflow-hidden ${BACKDROPS[backdrop]} ${
          over ? 'outline-2 -outline-offset-2 outline-neon' : ''
        }`}
      >
        {image ? (
          <img src={image.src} alt="" loading="lazy" className="h-52 w-full object-contain p-2" />
        ) : (
          <span className="grid justify-items-center gap-2 text-xs text-ash">
            <ImagePlus size={22} strokeWidth={1.5} />
            Agregar {side}
          </span>
        )}
        {image && !busy && (
          <span className="absolute inset-x-0 bottom-0 bg-obsidian/85 py-1.5 text-xs text-bone opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
            Cambiar {side}
          </span>
        )}
        {busy && (
          <span className="absolute inset-0 grid place-content-center justify-items-center gap-2 bg-obsidian/85 text-xs text-bone">
            <LoaderCircle className="animate-spin" size={22} />
            Recortando…
          </span>
        )}
      </button>
      {image && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void recut()}
          aria-label={`Probar otro recorte de ${side} de ${code}`}
          className="flex h-9 w-full items-center justify-center gap-1.5 text-xs text-ash hover:text-bone disabled:opacity-40"
        >
          <RefreshCw size={13} /> Otro recorte
        </button>
      )}
      {image && onNeck && (
        <button
          type="button"
          disabled={busy}
          onClick={onNeck}
          aria-label={`Marcar el cuello de ${side} de ${code}`}
          className="flex h-9 w-full items-center justify-center gap-1.5 text-xs text-ash hover:text-bone disabled:opacity-40"
        >
          <Spline size={13} /> Marcar cuello
        </button>
      )}
      {compare && image && <img src={original} alt={`Foto original de ${side}`} loading="lazy" className="h-52 w-full object-contain p-2" />}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => {
          void upload(e.target.files?.[0])
          e.target.value = ''
        }}
      />
    </div>
  )
}

interface FieldProps {
  label: string
  value: string | number
  min?: number
  onCommit: (value: string | number) => void
}

/** Guarda al salir del campo o con Enter; con un valor inválido, regresa al anterior. */
function Field({ label, value, min, onCommit }: FieldProps) {
  const numeric = min !== undefined
  return (
    <label className="grid min-w-0 gap-1 text-[11px] text-ash">
      {label}
      <input
        key={String(value)}
        defaultValue={value}
        type={numeric ? 'number' : 'text'}
        min={min}
        step={numeric ? 1 : undefined}
        maxLength={60}
        required
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        onBlur={(e) => {
          const node = e.currentTarget
          const next = numeric ? Number(node.value) : node.value.trim()
          if (!node.checkValidity() || next === '') node.value = String(value)
          else if (next !== value) onCommit(next)
        }}
        className="h-9 w-full rounded-md border border-line bg-obsidian px-2 text-sm text-bone"
      />
    </label>
  )
}

interface DropCardProps {
  drop: MergedDrop
  backdrop: Backdrop
  compare: boolean
  onSave: (changes: DropChanges) => void
  onUpload: (side: Side, file: File) => Promise<void>
  onRecut: (side: Side, method: string) => Promise<void>
  onNeck: (side: Side) => void
}

export function DropCard({ drop, backdrop, compare, onSave, onUpload, onRecut, onNeck }: DropCardProps) {
  const neck = (side: Side) => (NECKED.includes(drop.category) ? () => onNeck(side) : undefined)
  const sellOne = () => onSave(drop.stock > 1 ? { stock: drop.stock - 1 } : { status: 'vendido' })

  return (
    <article className={`overflow-hidden rounded-xl border border-line bg-carbon ${drop.hidden ? 'opacity-50' : ''}`}>
      <div className="flex gap-px">
        <PhotoSlot code={drop.code} side="frente" image={drop.frontImage} {...{ backdrop, compare }} onUpload={(f) => onUpload('frente', f)} onRecut={(m) => onRecut('frente', m)} onNeck={neck('frente')} />
        <PhotoSlot code={drop.code} side="espalda" image={drop.backImage} {...{ backdrop, compare }} onUpload={(f) => onUpload('espalda', f)} onRecut={(m) => onRecut('espalda', m)} onNeck={neck('espalda')} />
      </div>
      <div className="grid gap-3 p-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">{drop.code}</h2>
          <button
            type="button"
            onClick={() => onSave({ hidden: !drop.hidden })}
            className="flex min-h-8 items-center gap-1.5 text-xs text-ash hover:text-bone"
          >
            {drop.hidden ? <EyeOff size={14} /> : <Eye size={14} />}
            {drop.hidden ? 'Oculta en la web' : 'Visible en la web'}
          </button>
        </div>
        {!drop.frontImage && <p className="text-xs text-hold">Aparecerá en la web cuando tenga foto de frente.</p>}
        <Field label="Nombre" value={drop.name} onCommit={(name) => onSave({ name: String(name) })} />
        <div className="grid grid-cols-3 gap-2">
          <Field label="Precio MXN" value={drop.price} min={1} onCommit={(v) => onSave({ price: Number(v) })} />
          <Field label="Talla" value={drop.size} onCommit={(v) => onSave({ size: String(v) })} />
          <Field label="Piezas" value={drop.stock} min={drop.status === 'vendido' ? 0 : 1} onCommit={(v) => onSave({ stock: Number(v) })} />
        </div>
        <div role="group" aria-label={`Estado de ${drop.code}`} className="grid grid-cols-3 rounded-lg border border-line p-0.5">
          {STATUS.map((s) => (
            <button
              key={s.value}
              type="button"
              aria-pressed={drop.status === s.value}
              onClick={() => drop.status !== s.value && onSave({ status: s.value })}
              className={`h-9 rounded-md text-xs ${drop.status === s.value ? `font-bold ${s.on}` : 'text-ash hover:text-bone'}`}
            >
              {s.label}
            </button>
          ))}
        </div>
        {drop.status !== 'vendido' && drop.stock > 1 && (
          <button type="button" onClick={sellOne} className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line text-xs hover:border-ash">
            <Minus size={14} /> Vendí una (quedan {drop.stock})
          </button>
        )}
      </div>
    </article>
  )
}
