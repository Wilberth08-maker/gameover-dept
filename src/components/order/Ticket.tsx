import { useLayoutEffect, useRef, useState } from 'react'
import { Check, X } from 'lucide-react'
import { BARBERS, DROP_CODE } from '../../data/business'
import { orderTotal, orderUrl, type Order } from '../../lib/whatsapp'
import { Bottle } from '../barber/Products'
import { Sample } from '../barber/Sample'
import { money } from '../drops/catalog'
import { BookButton } from '../hero/BookButton'

/** Ticket impreso con lo que se va a pedir. Al elegir a quién, abre WhatsApp con todo escrito. */
export function Ticket({ order, onClose }: { order: Order; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [cut, setCut] = useState(false)
  const { drops, offers } = order

  useLayoutEffect(() => {
    const el = dialog.current!
    const before = document.body.style.overflow
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = before
      // Cerrarlo antes de quitarlo devuelve el foco al botón que lo abrió
      el.close()
    }
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby="ticket-title"
      className="ticket-layer"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <div className="mx-auto flex h-full max-w-md flex-col px-5 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:justify-center">
        <div className="flex shrink-0 items-center justify-between gap-3">
          <h1 id="ticket-title" data-text="Tu pedido" className="paint font-display text-[clamp(2.1rem,12vw,3.2rem)] leading-none whitespace-nowrap uppercase">
            <span>Tu pedido</span>
          </h1>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-carbon/90">
            <X size={20} aria-hidden />
          </button>
        </div>

        {/* La ranura de la impresora: el papel sale de aquí */}
        <div className="mt-3 h-2 shrink-0 rounded-full bg-[linear-gradient(#050506,#2c2c30)] shadow-[0_1px_0_rgba(255,255,255,.16)]" aria-hidden />
        <div className="no-scrollbar -mt-1 min-h-0 overflow-x-clip overflow-y-auto overscroll-contain px-2">
          <div className="receipt text-obsidian">
            <p className="border-b-2 border-dashed border-obsidian/40 pb-2.5 text-center text-[11px] leading-4">
              <span className="block font-display text-xl leading-6">GAME OVER DEPT.</span>
              {drops.length ? `${DROP_CODE} // CHETUMAL` : 'CHETUMAL, Q. ROO'}
            </p>
            <ul>
              {drops.map((drop) => (
                <li key={drop.code} className="flex items-center gap-3 border-b border-obsidian/15 py-2">
                  <img src={drop.frontImage!.src} width={drop.frontImage!.width} height={drop.frontImage!.height} alt="" className="h-14 w-11 shrink-0 object-contain" />
                  <span className="min-w-0 flex-1 text-[11px] leading-4">
                    <span className="block text-xs font-bold">{drop.name}</span>
                    {drop.code} · Talla {drop.size}
                  </span>
                  <span className="text-sm font-bold">{money(drop.price)}</span>
                </li>
              ))}
              {offers.map((offer) => (
                <li key={offer.id} className="flex items-center gap-3 border-b border-obsidian/15 py-2">
                  <span className="w-11 shrink-0">
                    <Bottle offer={offer} />
                  </span>
                  <span className="min-w-0 flex-1 text-[11px] leading-4">
                    <span className="block text-xs font-bold">{offer.name}</span>
                    {offer.detail}
                  </span>
                  <span className="flex flex-col items-end gap-1 text-sm font-bold">
                    {money(offer.price)}
                    {offer.demo && <Sample dark />}
                  </span>
                </li>
              ))}
            </ul>
            <p className="flex items-baseline justify-between border-b-2 border-dashed border-obsidian/40 py-2 font-display text-2xl">
              <span>TOTAL</span>
              <span>{money(orderTotal(order))}</span>
            </p>
            <label className="flex min-h-14 cursor-pointer items-center gap-3 pt-2 text-[11px] leading-4">
              <input type="checkbox" checked={cut} onChange={(event) => setCut(event.target.checked)} className="peer sr-only" />
              <span className="grid size-6 shrink-0 place-items-center rounded-[3px] border-2 border-obsidian peer-checked:bg-obsidian peer-checked:text-neon peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-obsidian" aria-hidden>
                {cut && <Check size={18} strokeWidth={3} />}
              </span>
              <span>
                <span className="block text-xs font-bold">Preguntar también por un corte</span>
                Recoges todo el día que vengas.
              </span>
            </label>
          </div>
        </div>

        <div className="shrink-0 pt-3 max-lg:mt-auto">
          <p className="text-xs font-semibold">¿A quién le escribes?</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {BARBERS.map((barber) => (
              <BookButton key={barber.id} barber={barber} href={orderUrl(barber, order, cut)} action="enviar pedido" />
            ))}
          </div>
          <p className="mt-2 text-center text-[11px] leading-4 text-ash">Se abre WhatsApp con todo escrito. Ellos te confirman.</p>
        </div>
      </div>
    </dialog>
  )
}
