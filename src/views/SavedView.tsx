import { useEffect } from 'react'
import { MessageCircle, X } from 'lucide-react'
import { money, stockLabel } from '../components/drops/catalog'
import { Hook } from '../components/drops/Garment'
import { Rail } from '../components/drops/Rail'
import { Tattoo, Warehouse } from '../components/drops/Warehouse'
import { SMILEY } from '../components/three/flash'
import { DROPS } from '../data/drops'
import type { Drop } from '../lib/mergeDrops'

interface SavedViewProps {
  saved: string[]
  sound: boolean
  away: string | null
  onOpen: (code: string) => void
  onRemove: (code: string) => void
  /** Abre el ticket con estas piezas. */
  onAsk: (drops: Drop[]) => void
  onDrops: () => void
  onOrder: (codes: string[]) => void
}

/** Lo guardado en este teléfono: su propio tubo y la lista. */
export function SavedView({ saved, sound, away, onOpen, onRemove, onAsk, onDrops, onOrder }: SavedViewProps) {
  const drops = saved.flatMap((code) => DROPS.find((drop) => drop.code === code) ?? [])
  const codes = drops.map((drop) => drop.code).join()
  useEffect(() => onOrder(codes ? codes.split(',') : []), [codes, onOrder])

  if (drops.length === 0) {
    return (
      <section className="concrete relative ml-[calc(50%-50vw)] flex w-screen flex-1 flex-col items-center">
        <div className="absolute inset-0 bg-[radial-gradient(70%_50%_at_50%_24%,rgba(57,255,20,.12),transparent_70%),linear-gradient(to_bottom,#09090b,rgba(9,9,11,.6)_22%,#09090b_85%)]" aria-hidden />
        {/* Mismo gancho partido del rack, al doble */}
        <Hook part="back" className="absolute top-[3.45rem] h-[100px]" />
        <span className="pipe absolute inset-x-0 top-16 h-4" aria-hidden />
        <Hook part="front" className="relative mt-[3.45rem] h-[100px]" />
        <h1 className="relative mt-8 px-5 text-center font-display text-4xl leading-tight uppercase">Tu gancho está vacío</h1>
        <p className="relative mt-3 max-w-[30ch] px-5 text-center text-sm leading-relaxed text-ash">Abre una prenda y toca GUARDAR. Se queda en este teléfono.</p>
        <button type="button" onClick={onDrops} className="relative mt-6 h-13 rounded-xl bg-neon px-6 text-sm font-bold text-obsidian">
          VER EL DROP
        </button>
      </section>
    )
  }

  const alive = drops.filter((drop) => drop.status === 'disponible')
  return (
    <Warehouse>
      <h1 className="sr-only">Piezas guardadas</h1>
      <div className="pt-3">
        <Rail key={saved.join()} label="Guardado" level={0} drops={drops} large={drops.length < 4} sound={sound} away={away} onOpen={onOpen}>
          <Tattoo art={SMILEY} className="-top-4 right-2 w-36 rotate-12 lg:top-24 lg:right-auto lg:left-[9%] lg:w-60" />
        </Rail>
      </div>
      <div className="mx-3 mt-2 mb-32 max-w-xl rounded-2xl bg-obsidian/70 px-4 pb-4 sm:mx-auto">
      <ul>
        {drops.map((drop) => (
          <li key={drop.code} className="flex items-center gap-3 border-b border-white/15">
            <button type="button" onClick={() => onOpen(drop.code)} className="flex min-w-0 flex-1 items-center gap-3 py-2 text-left">
              <img src={drop.frontImage!.src} width={drop.frontImage!.width} height={drop.frontImage!.height} alt="" loading="lazy" className="h-16 w-12 shrink-0 object-contain" />
              <span className="min-w-0">
                <span className="line-clamp-2 text-sm leading-5 font-semibold">{drop.name}</span>
                <span className="block text-xs leading-5 text-ash">
                  <span className="text-neon">{drop.size}</span> · {money(drop.price)} · {stockLabel(drop)}
                </span>
              </span>
            </button>
            {drop.status === 'disponible' && (
              <button type="button" onClick={() => onAsk([drop])} aria-label={`Pedir ${drop.name}`} className="h-11 shrink-0 rounded-lg border border-white/30 px-2.5 text-xs font-bold">
                PEDIR
              </button>
            )}
            <button type="button" onClick={() => onRemove(drop.code)} aria-label={`Quitar ${drop.name}`} className="-mr-3 -ml-2 grid size-11 shrink-0 place-items-center text-ash">
              <X size={18} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <p className="flex justify-between pt-4 text-sm font-semibold">
        <span>
          {alive.length} {alive.length === 1 ? 'disponible' : 'disponibles'}
        </span>
        <span>{money(alive.reduce((sum, drop) => sum + drop.price, 0))} MXN</span>
      </p>
      {alive.length > 0 && (
        <button type="button" onClick={() => onAsk(alive)} className="mt-4 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-neon text-sm font-bold text-obsidian active:scale-[0.98]">
          <MessageCircle size={18} aria-hidden /> {alive.length === 1 ? 'PEDIR POR WHATSAPP' : `PEDIR LAS ${alive.length} JUNTAS`}
        </button>
      )}
      {alive.length < drops.length && <p className="mt-3 text-[11px] leading-4 text-ash">Las vendidas y apartadas no entran en el pedido.</p>}
      </div>
    </Warehouse>
  )
}
