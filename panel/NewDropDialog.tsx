import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { DropCategory } from '../src/lib/mergeDrops'
import type { NewDrop, Side } from './api'

export const CATEGORY_LABELS: Record<DropCategory, string> = {
  camisas: 'Camisas',
  deportivo: 'Deportivo',
  hoodies: 'Hoodies',
  pantalones: 'Pantalones',
  shorts: 'Shorts',
  'pans-shorts': 'Pans & Shorts',
}

const INPUT = 'h-11 w-full rounded-md border border-line bg-obsidian px-3 text-sm text-bone'
const FILE = 'w-full text-xs text-ash file:mr-3 file:h-10 file:rounded-md file:border-0 file:bg-line file:px-3 file:text-bone'

interface Props {
  open: boolean
  onClose: () => void
  /** Devuelve true si la prenda quedó creada. */
  onCreate: (drop: NewDrop, photos: Partial<Record<Side, File>>) => Promise<boolean>
}

export function NewDropDialog({ open, onClose, onCreate }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) dialog.current?.showModal()
    else dialog.current?.close()
  }, [open])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const file = (key: Side) => {
      const value = data.get(key)
      return value instanceof File && value.size > 0 ? value : undefined
    }
    setBusy(true)
    const created = await onCreate(
      {
        category: data.get('category') as DropCategory,
        name: String(data.get('name')),
        size: String(data.get('size')),
        price: Number(data.get('price')),
        stock: Number(data.get('stock')),
      },
      { frente: file('frente'), espalda: file('espalda') },
    )
    setBusy(false)
    if (!created) return
    form.reset()
    onClose()
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onCancel={(e) => busy && e.preventDefault()}
      className="m-auto w-full max-w-md rounded-2xl border border-line bg-carbon p-5 text-bone backdrop:bg-obsidian/80"
    >
      <form onSubmit={submit} className="grid gap-4">
        <h2 className="font-display text-4xl uppercase">Nueva prenda</h2>
        <label className="grid gap-1 text-xs text-ash">
          Categoría
          <select name="category" className={INPUT}>
            {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs text-ash">
          Nombre
          <input name="name" required maxLength={60} pattern=".*\S.*" className={INPUT} />
        </label>
        <div className="grid grid-cols-3 gap-3">
          <label className="grid gap-1 text-xs text-ash">
            Precio MXN
            <input name="price" type="number" min={1} step={1} required className={INPUT} />
          </label>
          <label className="grid gap-1 text-xs text-ash">
            Talla
            <input name="size" required maxLength={20} pattern=".*\S.*" className={INPUT} />
          </label>
          <label className="grid gap-1 text-xs text-ash">
            Piezas
            <input name="stock" type="number" min={1} step={1} defaultValue={1} required className={INPUT} />
          </label>
        </div>
        <label className="grid gap-1 text-xs text-ash">
          Foto de frente
          <input name="frente" type="file" accept="image/jpeg,image/png,image/webp" required className={FILE} />
        </label>
        <label className="grid gap-1 text-xs text-ash">
          Foto de espalda (opcional)
          <input name="espalda" type="file" accept="image/jpeg,image/png,image/webp" className={FILE} />
        </label>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} disabled={busy} className="h-11 px-4 text-sm text-ash">Cancelar</button>
          <button type="submit" disabled={busy} className="h-11 rounded-lg bg-neon px-5 text-sm font-bold text-obsidian disabled:opacity-60">
            {busy ? 'Recortando…' : 'Agregar prenda'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
