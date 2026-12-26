import { Fragment, startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Ruler } from 'lucide-react'
import { fits, NO_SIZE, railOf, RAILS, TOP_SIZES, WAIST_SIZES, type MySize, type RailId } from '../components/drops/catalog'
import { Rail } from '../components/drops/Rail'
import { RailArt, Shelf, Warehouse } from '../components/drops/Warehouse'
import { DROP_CODE } from '../data/business'
import { DROPS, LIVES } from '../data/drops'
import { RETIRED } from '../hooks/useView'
import { playTick } from '../lib/rackSound'
import { readStore, writeStore } from '../lib/storage'

/** Primero lo que todavía se puede llevar; dentro de cada grupo, el orden del catálogo. */
const ORDER = { disponible: 0, apartado: 1, vendido: 2 }

const CHIP = 'h-11 shrink-0 rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors duration-150'
const chip = (active: boolean) => `${CHIP} ${active ? 'border-bone bg-bone text-obsidian' : 'border-white/20 bg-obsidian/70 text-bone'}`

function SizeRow({ label, sizes, value, onPick }: { label: string; sizes: string[]; value: string | null; onPick: (size: string | null) => void }) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1.5">
      <span className="w-14 shrink-0 text-[11px] text-ash">{label}</span>
      {sizes.map((size) => (
        <button
          key={size}
          type="button"
          aria-pressed={value === size}
          onClick={() => onPick(value === size ? null : size)}
          className={`h-11 min-w-0 flex-1 rounded-lg border text-xs font-semibold ${value === size ? 'border-neon text-neon' : 'border-line text-bone'}`}
        >
          {size}
        </button>
      ))}
    </div>
  )
}

interface DropsViewProps {
  sound: boolean
  away: string | null
  onOpen: (code: string) => void
  /** Avisa el orden en que están colgadas, con los filtros aplicados. */
  onOrder: (codes: string[]) => void
}

/** DROP // ARCHIVE: la bodega, con un tubo por categoría. */
export function DropsView({ sound, away, onOpen, onOrder }: DropsViewProps) {
  const [only, setOnly] = useState<RailId | null>(null)
  const [hideSold, setHideSold] = useState(() => readStore('hide-sold', false))
  const [mine, setMine] = useState<MySize>(() => ({ ...NO_SIZE, ...readStore<Partial<MySize>>('my-size', NO_SIZE) }))
  const [panel, setPanel] = useState(false)
  const start = useRef<HTMLDivElement>(null)
  // Entra con los tubos que se ven; los demás se cuelgan cuando termina el movimiento, para que no se trabe
  const [hung, setHung] = useState(() => (window.innerWidth >= 1024 ? 2 : 1))
  useEffect(() => {
    const timer = setTimeout(() => startTransition(() => setHung(RAILS.length)), 360)
    return () => clearTimeout(timer)
  }, [])

  const rails = useMemo(() => {
    const pieces = DROPS.filter((drop) => (!hideSold || drop.status !== 'vendido') && fits(drop, mine)).sort((a, b) => ORDER[a.status] - ORDER[b.status])
    return RAILS.filter((rail) => !only || rail.id === only)
      .map((rail) => ({ ...rail, drops: pieces.filter((drop) => railOf(drop) === rail.id) }))
      .filter((rail) => rail.drops.length > 0)
  }, [only, hideSold, mine])

  const order = useMemo(() => rails.flatMap((rail) => rail.drops.map((drop) => drop.code)), [rails])
  useEffect(() => onOrder(order), [order, onOrder])

  // Easter egg: tres toques seguidos a un neón y se va la luz
  const [dark, setDark] = useState(false)
  const taps = useRef<number[]>([])
  const onNeon = () => {
    const now = performance.now()
    taps.current = [...taps.current.filter((time) => now - time < 1600), now]
    if (sound) playTick(1500)
    if (taps.current.length < 3) return
    taps.current = []
    setDark(true)
  }
  const lightsOn = useCallback(() => setDark(false), [])

  const openRandom = () => {
    const alive = DROPS.filter((drop) => drop.status === 'disponible' && order.includes(drop.code))
    const pool = alive.length ? alive : DROPS.filter((drop) => drop.status === 'disponible')
    if (pool.length) onOpen(pool[Math.floor(Math.random() * pool.length)].code)
  }

  const pickSize = (next: MySize) => {
    setMine(next)
    writeStore('my-size', next)
  }
  const toggleSold = () => {
    setHideSold(!hideSold)
    writeStore('hide-sold', !hideSold)
  }
  const pickRail = (id: RailId | null) => {
    setOnly(id)
    setPanel(false)
    // Desde abajo, el tubo elegido debe quedar a la vista
    const top = start.current!.getBoundingClientRect().top + window.scrollY
    if (window.scrollY > top) window.scrollTo({ top, behavior: 'instant' })
  }

  // El panel flota sobre el rack: se quita al seguir bajando
  useEffect(() => {
    if (!panel) return
    const from = window.scrollY
    const onScroll = () => {
      if (Math.abs(window.scrollY - from) > 80) setPanel(false)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [panel])

  const mySize = [mine.top, mine.waist].filter(Boolean).join(' · ')

  return (
    <Warehouse dark={dark} onLight={lightsOn} onRandom={openRandom}>
      <header>
        <div className="mx-auto flex max-w-5xl items-end justify-between gap-4 px-5 pt-3">
        <div className="min-w-0">
          <h1 data-text="Drop // Archive" className="paint font-display text-[clamp(2.1rem,11vw,3.6rem)] leading-none whitespace-nowrap uppercase">
            <span>Drop // Archive</span>
          </h1>
          <p className="mt-2 text-[11px] leading-4 text-ash">
            <span className="font-semibold text-bone">NO RESPAWN. NO RESTOCK.</span>
            <br />
            {DROP_CODE}
          </p>
        </div>
        <p className="shrink-0 text-center">
          <span className="block text-[11px] leading-4 text-ash">LIVES</span>
          <span className="block font-display text-4xl leading-none">{LIVES}</span>
          <span className="sr-only"> piezas disponibles</span>
        </p>
        </div>
        {RETIRED && (
          <p role="status" className="mx-auto mt-4 max-w-5xl px-5 text-xs leading-5">
            <span className="block font-display text-2xl leading-7 uppercase">{RETIRED} // No restock</span>
            Esta prenda ya no está. Mira las que siguen disponibles.
          </p>
        )}
      </header>
      <div ref={start} />

      <div className="smoked sticky top-0 z-[15] pt-[env(safe-area-inset-top)]">
        <div className="relative mx-auto max-w-5xl py-2">
          <div className="flex gap-1.5 pl-5">
            <button
              type="button"
              aria-expanded={panel}
              onClick={() => setPanel(!panel)}
              className={`${CHIP} flex items-center gap-2 bg-obsidian/70 ${mySize || hideSold ? 'border-neon text-neon' : 'border-white/20 text-bone'}`}
            >
              <Ruler size={15} aria-hidden /> {mySize || 'MI TALLA'}
            </button>
            <div role="group" aria-label="Categoría" className="no-scrollbar flex min-w-0 flex-1 gap-1.5 overflow-x-auto border-l border-white/20 pr-5 pl-1.5">
              <button type="button" aria-pressed={!only} onClick={() => pickRail(null)} className={chip(!only)}>
                TODOS
              </button>
              {RAILS.map((rail) => (
                <button key={rail.id} type="button" aria-pressed={only === rail.id} onClick={() => pickRail(rail.id)} className={`${chip(only === rail.id)} uppercase`}>
                  {rail.label}
                </button>
              ))}
            </div>
          </div>
          {panel && (
            <div className="absolute inset-x-0 top-full grid max-w-md gap-1.5 rounded-b-2xl border-b border-line bg-obsidian/95 px-5 pt-1 pb-2 sm:mx-5 sm:border-x sm:pt-3">
              <SizeRow label="Arriba" sizes={TOP_SIZES} value={mine.top} onPick={(top) => pickSize({ ...mine, top })} />
              <SizeRow label="Cintura" sizes={WAIST_SIZES} value={mine.waist} onPick={(waist) => pickSize({ ...mine, waist })} />
              <button type="button" role="switch" aria-checked={hideSold} onClick={toggleSold} className="flex h-11 items-center justify-between text-xs font-semibold">
                OCULTAR VENDIDOS
                <span className={`flex h-6 w-11 items-center rounded-full border px-0.5 transition-colors ${hideSold ? 'justify-end border-neon' : 'justify-start border-ash'}`} aria-hidden>
                  <span className={`size-4 rounded-full ${hideSold ? 'bg-neon' : 'bg-ash'}`} />
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {rails.slice(0, hung).map((rail) => (
        <Fragment key={`${rail.id}-${only}-${hideSold}-${mySize}`}>
          <Rail
            label={rail.label}
            level={RAILS.findIndex(({ id }) => id === rail.id)}
            drops={rail.drops}
            large={Boolean(only)}
            sound={sound}
            away={away}
            onOpen={onOpen}
            onNeon={onNeon}
          >
            <RailArt id={rail.id} />
          </Rail>
          {rail.id === 'hoodies' && !only && <Shelf />}
        </Fragment>
      ))}
      {rails.length === 0 && (
        <div className="mx-auto max-w-5xl px-6 pt-10">
          <p className="font-display text-3xl leading-tight uppercase">Nada en tu talla por aquí</p>
          <button type="button" onClick={() => pickSize(NO_SIZE)} className="mt-4 h-12 rounded-xl bg-bone px-5 text-sm font-bold text-obsidian">
            VER TODAS LAS TALLAS
          </button>
        </div>
      )}
    </Warehouse>
  )
}
