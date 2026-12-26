import type { Barber } from '../../data/business'
import manuel from '../../assets/barbers/manuel.webp'
import wil from '../../assets/barbers/wil.webp'

const PHOTO = { manuel: { src: manuel, at: '46% 0', tone: 'contrast-[1.35]' }, wil: { src: wil, at: '42% 0', tone: 'brightness-[1.75] contrast-[1.12]' } }

/** Orilla rota a mano. Con semilla: cada cartel se rompe distinto, pero igual en cada visita. */
function torn(seed: number) {
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const steps = 26
  const edge = (point: (along: number, bite: number) => string) => Array.from({ length: steps }, (_, i) => point((i / steps) * 100, next() * 1.5))
  return `polygon(${[
    ...edge((a, b) => `${a}% ${b}%`),
    ...edge((a, b) => `${100 - b}% ${a}%`),
    ...edge((a, b) => `${100 - a}% ${100 - b}%`),
    ...edge((a, b) => `${b}% ${100 - a}%`),
  ].join()})`
}
const EDGE = { manuel: torn(7), wil: torn(1913) }

/** Cartel pegado al muro con engrudo. Tocarlo es lo mismo que tocar su botón. */
export function Poster({ barber, href, className }: { barber: Barber; href: string; className: string }) {
  const { src, at, tone } = PHOTO[barber.id]
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={`${barber.player}, ${barber.name}: preguntar por WhatsApp`}
      className={`poster absolute transition-transform duration-150 active:scale-[0.98] ${className}`}
    >
      <span className="poster-sheet flex h-full flex-col p-[4%] pb-0" style={{ clipPath: EDGE[barber.id] }}>
        <span className="halftone relative min-h-0 flex-1 overflow-hidden">
          <img src={src} alt="" draggable={false} className={`absolute inset-0 h-full w-full object-cover grayscale ${tone}`} style={{ objectPosition: at }} />
        </span>
        <span className="block px-1 pt-1 pb-2 text-obsidian">
          <span className="block text-[11px] leading-[11px] font-bold">{barber.player}</span>
          <span className="block font-display text-[clamp(1.5rem,7.4vw,2.2rem)] leading-[1.05]">{barber.name}</span>
        </span>
      </span>
    </a>
  )
}
