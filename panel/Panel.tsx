import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Search, X } from 'lucide-react'
import { GoLogo } from '../src/components/brand/GoLogo'
import { mergeDrops, type MergedDrop } from '../src/lib/mergeDrops'
import { api, type NewDrop, type PanelState, type Side } from './api'
import { BACKDROPS, DropCard, type Backdrop } from './DropCard'
import { NeckEditor } from './NeckEditor'
import { CATEGORY_LABELS, NewDropDialog } from './NewDropDialog'
import { matches } from './search'

const FILTERS: Record<string, (d: MergedDrop) => boolean> = {
  Todas: () => true,
  Disponibles: (d) => d.status === 'disponible',
  Apartadas: (d) => d.status === 'apartado',
  Vendidas: (d) => d.status === 'vendido',
  'Sin espalda': (d) => !d.backImage,
  Ocultas: (d) => d.hidden,
}

const SELECT = 'h-10 rounded-lg border border-line bg-carbon px-3 text-xs text-bone'

export function Panel() {
  const [state, setState] = useState<PanelState | null>(null)
  const [notice, setNotice] = useState<{ text: string; bad: boolean } | null>(null)
  const [filter, setFilter] = useState('Todas')
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')
  const [backdrop, setBackdrop] = useState<Backdrop>('oscuro')
  const [compare, setCompare] = useState(false)
  const [creating, setCreating] = useState(false)
  const [neck, setNeck] = useState<{ code: string; side: Side } | null>(null)
  const search = useRef<HTMLInputElement>(null)

  /** Ejecuta una acción, recarga los datos y avisa el resultado. */
  const run = useCallback(async (action: () => Promise<unknown>, done?: string) => {
    try {
      await action()
      setState(await api.state())
      if (done) setNotice({ text: done, bad: false })
      return true
    } catch (error) {
      setNotice({ text: (error as Error).message, bad: true })
      return false
    }
  }, [])

  useEffect(() => {
    void run(async () => undefined)
  }, [run])

  // "/" lleva al buscador desde cualquier parte
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || document.querySelector('dialog[open]') || document.activeElement?.matches('input, select')) return
      event.preventDefault()
      search.current?.select()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!notice || notice.bad) return
    const timer = setTimeout(() => setNotice(null), 3000)
    return () => clearTimeout(timer)
  }, [notice])

  const drops = useMemo(() => (state ? mergeDrops(state.base, state.extra, state.overrides) : []), [state])
  const shown = drops.filter(
    (d) => FILTERS[filter](d) && (!category || d.category === category) && matches(d, query),
  )
  const live = drops.filter((d) => d.status === 'disponible' && !d.hidden)
  const totals = [
    ['Disponibles', live.length],
    ['Apartadas', drops.filter((d) => d.status === 'apartado').length],
    ['Vendidas', drops.filter((d) => d.status === 'vendido').length],
    ['Valor disponible', `$${live.reduce((sum, d) => sum + d.price * d.stock, 0).toLocaleString('es-MX')}`],
  ]

  const create = async (drop: NewDrop, photos: Partial<Record<Side, File>>) => {
    let code = ''
    if (!(await run(async () => void ({ code } = await api.create(drop))))) return false
    // La prenda ya existe: si una foto falla, se puede volver a subir desde su tarjeta
    let ok = true
    for (const side of ['frente', 'espalda'] as const) {
      const file = photos[side]
      if (file) ok = (await run(() => api.photo(code, side, file))) && ok
    }
    if (ok) setNotice({ text: `${code} agregada`, bad: false })
    setFilter('Todas')
    setCategory('')
    setQuery(code)
    return true
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pt-6 pb-24">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <GoLogo variant="chrome" className="w-20" />
          <h1 className="mt-2 font-display text-5xl uppercase">Panel del catálogo</h1>
        </div>
        <button type="button" onClick={() => setCreating(true)} className="flex h-12 items-center gap-2 rounded-lg bg-neon px-5 text-sm font-bold text-obsidian">
          <Plus size={18} /> Nueva prenda
        </button>
      </header>

      <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-3 border-y border-line py-4">
        {totals.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-xs text-ash">{label}</dt>
            <dd className="text-2xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="sticky top-0 z-10 -mx-5 flex flex-wrap items-center gap-3 bg-obsidian px-5 py-4">
        <label className="flex h-10 min-w-56 flex-1 items-center gap-2 rounded-lg border border-line bg-carbon px-3 text-ash">
          <Search size={16} />
          <span className="sr-only">Buscar</span>
          <input ref={search} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setQuery('')} placeholder="Código, nombre, talla o precio" className="w-full bg-transparent text-sm text-bone outline-none placeholder:text-ash" />
          {query ? (
            <button type="button" aria-label="Borrar búsqueda" onClick={() => (setQuery(''), search.current?.focus())} className="grid size-8 shrink-0 place-items-center hover:text-bone">
              <X size={16} />
            </button>
          ) : (
            <kbd className="rounded border border-line px-1.5 text-[11px]">/</kbd>
          )}
        </label>
        <select aria-label="Estado" value={filter} onChange={(e) => setFilter(e.target.value)} className={SELECT}>
          {Object.keys(FILTERS).map((name) => <option key={name}>{name}</option>)}
        </select>
        <select aria-label="Categoría" value={category} onChange={(e) => setCategory(e.target.value)} className={SELECT}>
          <option value="">Todas las categorías</option>
          {Object.entries(CATEGORY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select aria-label="Color de fondo de las fotos" value={backdrop} onChange={(e) => setBackdrop(e.target.value as Backdrop)} className={SELECT}>
          {Object.keys(BACKDROPS).map((name) => <option key={name} value={name}>Fondo {name}</option>)}
        </select>
        <label className="flex h-10 items-center gap-2 text-xs">
          <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} className="size-4 accent-neon" />
          Comparar con original
        </label>
      </div>

      {state && <p className="mb-4 text-xs text-ash">{shown.length} de {drops.length} piezas. Los cambios se guardan solos.</p>}
      {state && !shown.length && (
        <div className="grid justify-items-center gap-4 py-20 text-sm text-ash">
          Ninguna prenda coincide.
          <button type="button" onClick={() => (setQuery(''), setFilter('Todas'), setCategory(''))} className="h-11 rounded-lg border border-line px-5 text-bone hover:border-ash">
            Ver todas
          </button>
        </div>
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(290px,1fr))] gap-4">
        {shown.map((drop) => (
          <DropCard
            key={drop.code}
            {...{ drop, backdrop, compare }}
            onSave={(changes) => void run(() => api.save(drop.code, changes), `${drop.code} guardada`)}
            onRecut={async (side, method) => void (await run(() => api.recut(drop.code, side, method), `${drop.code}: nuevo recorte (${method})`))}
            onNeck={(side) => setNeck({ code: drop.code, side })}
            onUpload={async (side, file) => void (await run(() => api.photo(drop.code, side, file), `${drop.code}: foto de ${side} lista`))}
          />
        ))}
      </div>

      <NewDropDialog open={creating} onClose={() => setCreating(false)} onCreate={create} />
      {neck && (
        <NeckEditor
          key={`${neck.code}-${neck.side}`}
          {...neck}
          backdrop={backdrop}
          onClose={() => setNeck(null)}
          onSave={(points) => run(() => api.neck(neck.code, neck.side, points), `${neck.code}: cuello ${points ? 'guardado' : 'sin marca'}`)}
        />
      )}
      {notice && (
        <button
          type="button"
          role="status"
          popover="manual"
          ref={(node) => node?.showPopover()}
          key={notice.text}
          onClick={() => setNotice(null)}
          className={`fixed inset-x-0 top-auto bottom-6 mx-auto w-fit max-w-[90vw] rounded-lg px-5 py-3 text-sm font-medium ${
            notice.bad ? 'bg-stamp text-obsidian' : 'bg-bone text-obsidian'
          }`}
        >
          {notice.text}
        </button>
      )}
    </div>
  )
}
