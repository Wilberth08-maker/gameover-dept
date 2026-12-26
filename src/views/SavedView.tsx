import { useEffect } from 'react'
import { Check, MessageCircle, X } from 'lucide-react'
import { Bottle } from '../components/barber/Products'
import { Sample } from '../components/barber/Sample'
import { money, stockLabel } from '../components/drops/catalog'
import { Hook } from '../components/drops/Garment'
import { Rail } from '../components/drops/Rail'
import { Tattoo, Warehouse } from '../components/drops/Warehouse'
import { SMILEY } from '../components/three/flash'
import { PRODUCTS } from '../data/business'
import { DROPS } from '../data/drops'
import { orderTotal, type Order } from '../lib/whatsapp'

/** Casilla de cada renglón: con 44 px se toca sin atinarle. */
function Pick({ name, on, onToggle }: { name: string; on: boolean; onToggle: () => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} aria-label={`Pedir ${name}`} onClick={onToggle} className="-ml-2.5 grid size-11 shrink-0 place-items-center">
      <span className={`grid size-6 place-items-center rounded-[5px] ${on ? 'bg-neon text-obsidian' : 'border-2 border-white/50'}`} aria-hidden>
        {on && <Check size={18} strokeWidth={3.5} />}
      </span>
    </button>
  )
}

interface SavedViewProps {
  saved: string[]
  /** Guardadas que ya salieron del catálogo. */
  gone: number
  /** Guardadas que no entran al pedido. */
  skipped: string[]
  onSkip: (codes: string[]) => void
  sound: boolean
  away: string | null
  onOpen: (code: string) => void
  onRemove: (code: string) => void
  /** Abre el ticket con estas piezas. */
  onAsk: (order: Order) => void
  onDrops: () => void
  onOrder: (codes: string[]) => void
}

/** Lo guardado en este teléfono: su propio tubo y la lista. */
export function SavedView({ saved, gone, skipped, onSkip, sound, away, onOpen, onRemove, onAsk, onDrops, onOrder }: SavedViewProps) {
  const drops = saved.flatMap((code) => DROPS.find((drop) => drop.code === code) ?? [])
  const offers = saved.flatMap((id) => PRODUCTS.find((offer) => offer.id === id) ?? [])
  const codes = drops.map((drop) => drop.code).join()
  useEffect(() => onOrder(codes ? codes.split(',') : []), [codes, onOrder])

  const retired = gone > 0 && (gone === 1 ? 'Una pieza que guardaste ya no está disponible.' : `${gone} piezas que guardaste ya no están disponibles.`)

  if (drops.length + offers.length === 0) {
    return (
      <section className="concrete relative ml-[calc(50%-50vw)] flex w-screen flex-1 flex-col items-center">
        <div className="absolute inset-0 bg-[radial-gradient(70%_50%_at_50%_24%,rgba(57,255,20,.12),transparent_70%),linear-gradient(to_bottom,#09090b,rgba(9,9,11,.6)_22%,#09090b_85%)]" aria-hidden />
        {/* Mismo gancho partido del rack, al doble */}
        <Hook part="back" className="absolute top-[3.45rem] h-[100px]" />
        <span className="pipe absolute inset-x-0 top-16 h-4" aria-hidden />
        <Hook part="front" className="relative mt-[3.45rem] h-[100px]" />
        <h1 className="relative mt-8 px-5 text-center font-display text-4xl leading-tight uppercase">Tu gancho está vacío</h1>
        <p className="relative mt-3 max-w-[30ch] px-5 text-center text-sm leading-relaxed text-ash">Guarda ropa, perfumes o productos y pídelos juntos. Se quedan en este teléfono.</p>
        {retired && <p className="relative mt-3 px-5 text-center text-xs text-bone">{retired}</p>}
        <button type="button" onClick={onDrops} className="relative mt-6 h-13 rounded-xl bg-neon px-6 text-sm font-bold text-obsidian">
          VER EL DROP
        </button>
      </section>
    )
  }

  const alive = drops.filter((drop) => drop.status === 'disponible')
  const available = [...alive.map((drop) => drop.code), ...offers.map((offer) => offer.id)]
  const goes = (id: string) => !skipped.includes(id)
  const order: Order = { drops: alive.filter((drop) => goes(drop.code)), offers: offers.filter((offer) => goes(offer.id)) }
  const total = available.length
  const count = order.drops.length + order.offers.length
  const pick = (id: string) => onSkip(goes(id) ? [...skipped, id] : skipped.filter((other) => other !== id))
  return (
    <Warehouse>
      {drops.length > 0 ? (
        <>
      <h1 className="sr-only">Guardado</h1>
      <div className="pt-3">
        <Rail key={codes} label="Guardado" level={0} drops={drops} large={drops.length < 4} sound={sound} away={away} onOpen={onOpen}>
          <Tattoo art={SMILEY} className="-top-4 right-2 w-36 rotate-12 lg:top-24 lg:right-auto lg:left-[9%] lg:w-60" />
        </Rail>
      </div>
        </>
      ) : (
        <div className="relative isolate mx-auto max-w-xl px-5 pt-8 pb-10">
          <Tattoo art={SMILEY} className="-top-2 right-2 w-32 rotate-12" />
          <h1 data-text="Guardado" className="paint font-display text-5xl leading-none uppercase">
            <span>Guardado</span>
          </h1>
        </div>
      )}
      <div className="mx-3 mt-2 mb-32 max-w-xl rounded-2xl bg-obsidian/70 px-4 pb-4 sm:mx-auto">
      {retired && <p className="border-b border-white/15 py-3 text-xs">{retired}</p>}
      {total > 1 && (
        <div className="flex min-h-12 items-center justify-between border-b border-white/15 text-xs font-semibold">
          <span>¿Qué vas a pedir?</span>
          <button type="button" onClick={() => onSkip(count === total ? available : [])} className="-mr-2 h-11 px-2 text-ash underline decoration-white/30 underline-offset-4">
            {count === total ? 'Quitar selección' : 'Seleccionar todo'}
          </button>
        </div>
      )}
      <ul>
        {drops.map((drop) => (
          <li key={drop.code} className="flex items-center gap-1.5 border-b border-white/15">
            {drop.status === 'disponible' ? <Pick name={drop.name} on={goes(drop.code)} onToggle={() => pick(drop.code)} /> : <span className="-ml-2.5 w-11 shrink-0" aria-hidden />}
            <button type="button" onClick={() => onOpen(drop.code)} className={`${goes(drop.code) && drop.status === 'disponible' ? '' : 'opacity-60'} flex min-w-0 flex-1 items-center gap-3 py-2 text-left`}>
              <img src={drop.frontImage!.src} width={drop.frontImage!.width} height={drop.frontImage!.height} alt="" loading="lazy" className="h-16 w-12 shrink-0 object-contain" />
              <span className="min-w-0">
                <span className="line-clamp-2 text-sm leading-5 font-semibold">{drop.name}</span>
                <span className="block text-xs leading-5 text-ash">
                  <span className="text-neon">{drop.size}</span> · {money(drop.price)} · {stockLabel(drop)}
                </span>
              </span>
            </button>
            <button type="button" onClick={() => onRemove(drop.code)} aria-label={`Quitar ${drop.name}`} className="-mr-3 -ml-2 grid size-11 shrink-0 place-items-center text-ash">
              <X size={18} aria-hidden />
            </button>
          </li>
        ))}
        {offers.map((offer) => (
          <li key={offer.id} className="flex items-center gap-1.5 border-b border-white/15 py-2">
            <Pick name={offer.name} on={goes(offer.id)} onToggle={() => pick(offer.id)} />
            <span className={`mr-1.5 w-12 shrink-0 ${goes(offer.id) ? '' : 'opacity-60'}`}>
              <Bottle offer={offer} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-sm leading-5 font-semibold">{offer.name}</span>
              <span className="flex items-center gap-2 text-xs leading-5 text-ash">
                {money(offer.price)} {offer.demo && <Sample />}
              </span>
            </span>
            <button type="button" onClick={() => onRemove(offer.id)} aria-label={`Quitar ${offer.name}`} className="-mr-3 -ml-2 grid size-11 shrink-0 place-items-center text-ash">
              <X size={18} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="flex justify-between pt-4 text-sm font-semibold">
        <span>{count < total ? `${count} de ${total} para pedir` : `${count} ${count === 1 ? 'pieza' : 'piezas'} para pedir`}</span>
        <span>{money(orderTotal(order))} MXN</span>
      </p>
      {total > 0 && (
        <button
          type="button"
          disabled={count === 0}
          onClick={() => onAsk(order)}
          className="mt-4 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-neon text-sm font-bold text-obsidian active:scale-[0.98] disabled:border disabled:border-white/25 disabled:bg-transparent disabled:text-ash"
        >
          <MessageCircle size={18} aria-hidden /> {count === 0 ? 'ELIGE QUÉ PEDIR' : count < total ? `PEDIR ${count} DE ${total}` : count === 1 ? 'PEDIR POR WHATSAPP' : `PEDIR TODO JUNTO (${count})`}
        </button>
      )}
      {alive.length < drops.length && <p className="mt-3 text-[11px] leading-4 text-ash">Las vendidas y apartadas no entran en el pedido.</p>}
      </div>
    </Warehouse>
  )
}
