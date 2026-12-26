import type { Offer } from '../../data/business'
import { money } from '../drops/catalog'
import { Sample } from './Sample'
import { SaveButton } from './SaveButton'

/** Envases dibujados, de muestra: se cambian por fotos cuando exista la lista real. */
type Shape = 'square' | 'low' | 'tall' | 'tin' | 'shaker' | 'dropper'
const LOOK: Record<string, { shape: Shape; tone: string; label?: string }> = {
  obsidian: { shape: 'square', tone: '#101013' },
  afterhours: { shape: 'low', tone: '#33200f' },
  chrome: { shape: 'tall', tone: '#77777f' },
  cera: { shape: 'tin', tone: '#1b1b1e' },
  polvo: { shape: 'shaker', tone: '#17171a', label: 'POLVO' },
  aceite: { shape: 'dropper', tone: '#3a2210', label: 'ACEITE' },
}
/** Cuerpo y tapa en una caja de 100 x 130 apoyada en y = 130. */
const BODY: Record<Shape, { body: [number, number, number, number, number]; cap: [number, number, number, number, number]; label: [number, number] }> = {
  square: { body: [10, 38, 80, 92, 5], cap: [34, 8, 32, 28, 3], label: [68, 26] },
  low: { body: [8, 58, 84, 72, 9], cap: [32, 34, 36, 22, 4], label: [82, 24] },
  tall: { body: [18, 30, 64, 100, 4], cap: [35, 0, 30, 28, 3], label: [64, 26] },
  tin: { body: [6, 88, 88, 42, 5], cap: [4, 76, 92, 17, 4], label: [99, 22] },
  shaker: { body: [24, 48, 52, 82, 5], cap: [22, 26, 56, 24, 5], label: [76, 24] },
  dropper: { body: [24, 52, 52, 78, 8], cap: [39, 6, 22, 44, 7], label: [78, 24] },
}

export function Bottle({ offer }: { offer: Offer }) {
  const { shape, tone, label: short }: (typeof LOOK)[string] = LOOK[offer.id] ?? { shape: 'square', tone: '#101013' }
  const { body, cap, label } = BODY[shape]
  const [x, y, w, h, r] = body
  const [cx, cy, cw, ch, cr] = cap
  const text = short ?? offer.name.toUpperCase()
  const id = `envase-${offer.id}`
  return (
    <svg viewBox="0 0 100 130" className="block h-auto w-full max-w-32 drop-shadow-[0_5px_5px_rgba(0,0,0,.7)]" aria-hidden>
      <defs>
        <linearGradient id={id}>
          <stop stopColor="#040405" />
          <stop offset=".16" stopColor={tone} />
          <stop offset=".2" stopColor="#a5a5ad" stopOpacity=".75" />
          <stop offset=".27" stopColor={tone} />
          <stop offset=".72" stopColor={tone} />
          <stop offset="1" stopColor="#040405" />
        </linearGradient>
        <linearGradient id={`${id}-tapa`}>
          <stop stopColor="#1a1a1c" />
          <stop offset=".3" stopColor="#d6d6dc" />
          <stop offset=".5" stopColor="#77777d" />
          <stop offset="1" stopColor="#0d0d0f" />
        </linearGradient>
      </defs>
      <rect x={cx} y={cy} width={cw} height={ch} rx={cr} fill={`url(#${id}-tapa)`} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${id})`} stroke="#3d3d42" strokeWidth=".8" />
      <rect x={x + 5} y={label[0]} width={w - 10} height={label[1]} fill="#cfcbc0" />
      <text x="50" y={label[0] + label[1] / 2} dominantBaseline="central" textAnchor="middle" fontSize={Math.min(14, ((w - 14) * 2.1) / text.length)} fill="#0a0a0b" className="font-display">
        {text}
      </text>
    </svg>
  )
}

interface ProductShelfProps {
  title: string
  offers: Offer[]
  saved: string[]
  onToggleSaved: (id: string) => void
  onOrder: (offer: Offer) => void
  children?: React.ReactNode
}

/** Repisa metálica con tres envases. No se desliza: el gesto de lado es para cambiar de sección. */
export function ProductShelf({ title, offers, saved, onToggleSaved, onOrder, children }: ProductShelfProps) {
  return (
    <section className="relative isolate">
      {children}
      <h2 data-text={title} className="paint font-display text-[clamp(1.9rem,10vw,2.9rem)] leading-none uppercase">
        <span>{title}</span>
      </h2>
      <div className="mt-6 grid grid-cols-3">
        {offers.map((offer) => (
          <div key={offer.id} className="row-span-2 grid grid-rows-subgrid text-center">
            <span className="flex items-end justify-center px-2.5">
              <Bottle offer={offer} />
            </span>
            <span className="relative flex flex-col items-center gap-1.5 px-1 pt-6">
              <span className="pipe absolute inset-x-0 top-0 h-2.5" aria-hidden />
              <span className="text-xs leading-4 font-semibold">{offer.name}</span>
              <span className="flex-1 text-[11px] leading-4 text-bone/75">{offer.detail}</span>
              <span className="font-display text-xl leading-6">{money(offer.price)}</span>
              {offer.demo && <Sample />}
              <span className="flex w-full gap-1 px-0.5 max-[359px]:flex-col">
                <SaveButton name={offer.name} saved={saved.includes(offer.id)} onToggle={() => onToggleSaved(offer.id)} />
                <button
                  type="button"
                  onClick={() => onOrder(offer)}
                  aria-label={`Pedir ${offer.name}, ${money(offer.price)}`}
                  className="h-11 min-w-0 flex-1 rounded-lg border border-white/30 bg-obsidian/70 max-[359px]:flex-none text-xs font-bold active:scale-95"
                >
                  PEDIR
                </button>
              </span>
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
