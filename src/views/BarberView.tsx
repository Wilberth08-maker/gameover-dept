import { useEffect, useState } from 'react'
import { MapPin } from 'lucide-react'
import { Poster } from '../components/barber/Poster'
import { ProductShelf } from '../components/barber/Products'
import { Sample } from '../components/barber/Sample'
import { money } from '../components/drops/catalog'
import { Tattoo } from '../components/drops/Warehouse'
import { BookButton } from '../components/hero/BookButton'
import { DAGGER, RAZOR, ROSE, SWALLOW } from '../components/three/flash'
import { ADDRESS, BARBERS, FRAGRANCES, HAIR_PRODUCTS, MAPS_URL, SERVICES, type Offer, type Service } from '../data/business'
import { readStore, writeStore } from '../lib/storage'
import { askUrl, type Day } from '../lib/whatsapp'

const DAYS: [Day, string][] = [
  ['hoy', 'HOY'],
  ['mañana', 'MAÑANA'],
  ['cualquiera', 'CUANDO HAYA'],
]

/** Cada cartel vive del lado de su botón (Manuel izquierda, Wil derecha); lo que se turna en cada visita es quién va grande y encima. */
const SIDE = {
  manuel: { big: 'z-10 left-[-3%] top-0 h-full w-[59%] -rotate-[2.2deg]', small: 'left-[-2%] top-[7%] h-[84%] w-[52%] -rotate-[3.2deg]' },
  wil: {
    big: 'z-10 right-[-3%] top-0 h-full w-[59%] rotate-[2.2deg]',
    // Rótulo a la derecha: a la izquierda lo tapa el cartel de Manuel
    small: 'text-right right-[-2%] top-[7%] h-[84%] w-[52%] rotate-[3.2deg]',
  },
}

function AskButtons({ service, day }: { service: Service; day: Day }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {BARBERS.map((barber) => (
        <BookButton key={barber.id} barber={barber} href={askUrl(barber, service, day)} action={`preguntar por ${service.ask}`} />
      ))}
    </div>
  )
}

/** Carteles de Manuel y Wil, servicios pintados en el muro y repisas. */
export function BarberView({ saved, onToggleSaved, onOrder }: { saved: string[]; onToggleSaved: (id: string) => void; onOrder: (offer: Offer) => void }) {
  const [service, setService] = useState(SERVICES[0])
  const [day, setDay] = useState<Day>('cualquiera')
  const [front] = useState(() => (readStore<unknown>('poster', 'wil') === 'manuel' ? 'manuel' : 'wil'))
  useEffect(() => writeStore('poster', front === 'wil' ? 'manuel' : 'wil'), [front])

  const dayPicker = (
    <div role="group" aria-label="¿Qué día?" className="grid grid-cols-3 gap-1.5">
      {DAYS.map(([id, label]) => (
        <button
          key={id}
          type="button"
          aria-pressed={day === id}
          onClick={() => setDay(id)}
          className={`h-11 rounded-xl border text-[11px] font-semibold whitespace-nowrap ${day === id ? 'border-bone bg-bone text-obsidian' : 'border-white/25 bg-obsidian/70 text-bone'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )

  return (
    <div className="warehouse concrete relative isolate ml-[calc(50%-50vw)] w-screen flex-1">
      <div className="barber-light absolute inset-0 -z-30" aria-hidden />
      <div className="mx-auto max-w-5xl px-5 pb-40">
        <section className="relative isolate pt-2 min-[580px]:grid min-[580px]:grid-cols-[1.15fr_1fr] min-[580px]:items-center min-[580px]:gap-x-7 lg:gap-x-14 lg:pt-6">
          <Tattoo art={DAGGER} className="-top-3 -right-9 w-36 rotate-[28deg] lg:top-0 lg:right-2 lg:w-52" />
          <h1 data-text="Barber" className="paint font-display text-[clamp(2.6rem,15vw,3.8rem)] leading-none uppercase min-[580px]:col-start-2 min-[580px]:self-end lg:text-8xl">
            <span>Barber</span>
          </h1>
          <div className="posters relative mx-auto mt-3 w-full min-[580px]:col-start-1 min-[580px]:row-span-2 min-[580px]:row-start-1 min-[580px]:mt-0">
            {BARBERS.map((barber) => (
              <Poster key={barber.id} barber={barber} href={askUrl(barber, service, day)} className={SIDE[barber.id][barber.id === front ? 'big' : 'small']} />
            ))}
          </div>
          <div className="relative z-20 mt-4 min-[580px]:col-start-2 min-[580px]:self-start">
            <p className="mb-2 text-xs font-semibold">
              {service.name}. ¿Qué día te queda?
            </p>
            {dayPicker}
            <div className="mt-2">
              <AskButtons service={service} day={day} />
            </div>
            <p className="mt-2 text-[11px] leading-4 text-ash">Le preguntas si tiene espacio. La cita queda cuando te confirme.</p>
          </div>
        </section>

        <div className="mt-14 lg:mt-24 lg:grid lg:grid-cols-[1fr_1.15fr] lg:gap-x-14">
          <section className="relative isolate">
            <Tattoo art={RAZOR} className="-top-12 -right-7 w-28 rotate-[24deg] lg:-top-24 lg:right-0 lg:w-40" />
            <h2 data-text="¿Qué te hacemos?" className="paint font-display text-[clamp(1.9rem,10vw,2.9rem)] leading-none whitespace-nowrap uppercase">
              <span>¿Qué te hacemos?</span>
            </h2>
            <div role="group" aria-label="Servicio" className="mt-4">
              {SERVICES.map((item) => {
                const on = item.id === service.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setService(item)}
                    className={`flex min-h-14 w-full items-center gap-3 border-b border-white/20 text-left font-display text-[1.35rem] leading-6 ${on ? 'text-neon' : 'text-[#dedbd1]'}`}
                  >
                    <span className={`size-2.5 shrink-0 rounded-full ${on ? 'bg-neon' : 'border border-white/40'}`} aria-hidden />
                    <span className="min-w-0 flex-1">{item.name}</span>
                    {item.demo && <Sample />}
                    <span>{money(item.price)}</span>
                  </button>
                )
              })}
            </div>
            <p className="mt-5 mb-2 text-xs font-semibold">Pregúntale a quien te corta:</p>
            <AskButtons service={service} day={day} />
          </section>

          <div className="mt-16 grid gap-16 lg:mt-0">
            <ProductShelf title="Perfumes" offers={FRAGRANCES} saved={saved} onToggleSaved={onToggleSaved} onOrder={onOrder}>
              <Tattoo art={ROSE} className="-top-16 -right-10 w-40 rotate-12 lg:-top-20 lg:w-52" />
            </ProductShelf>
            <ProductShelf title="Para tu pelo" offers={HAIR_PRODUCTS} saved={saved} onToggleSaved={onToggleSaved} onOrder={onOrder}>
              <Tattoo art={SWALLOW} className="-top-9 -right-4 w-24 -rotate-12 lg:w-32" />
            </ProductShelf>
          </div>
        </div>

        <a href={MAPS_URL} target="_blank" rel="noreferrer" className="relative mt-16 flex min-h-16 max-w-xl -rotate-[0.6deg] items-center gap-4 px-6 py-3 active:scale-[0.99]">
          <span className="tape absolute inset-0" aria-hidden />
          <MapPin size={22} className="relative shrink-0" aria-hidden />
          <span className="relative">
            <span className="block font-display text-lg leading-6 tracking-wide">CÓMO LLEGAR</span>
            <span className="block text-[11px] leading-4 text-ash">
              {ADDRESS.street}, {ADDRESS.area} {ADDRESS.city}
            </span>
          </span>
        </a>
      </div>
    </div>
  )
}
