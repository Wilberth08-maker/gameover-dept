import { MapPin, Volume2, VolumeX } from 'lucide-react'
import { ADDRESS, INSTAGRAM_URL, MAPS_URL } from '../../data/business'
import { GoLogo } from '../brand/GoLogo'

interface TopBarProps {
  sound: boolean
  onToggleSound: () => void
  /** En computadora, alineada con el ancho del rack. */
  wide: boolean
}

export function TopBar({ sound, onToggleSound, wide }: TopBarProps) {
  const Icon = sound ? Volume2 : VolumeX
  return (
    <header className={`relative z-10 flex items-center justify-between px-5 pt-[calc(0.75rem+env(safe-area-inset-top))] ${wide ? 'left-1/2 w-[min(100vw,64rem)] -translate-x-1/2' : ''}`}>
      <span className="flex items-center gap-3">
        <GoLogo className="w-11 text-bone" />
        {/* En pantallas de 320 px no cabe junto a los tres accesos: queda el logo */}
        <span className="text-xs font-medium max-[359px]:hidden">GAME OVER DEPT.</span>
      </span>
      <span className="flex items-center">
        {/* Siempre a la vista: al final de la página nadie lo encontraba */}
        <a
          href={MAPS_URL}
          target="_blank"
          rel="noreferrer"
          aria-label={`Mapa: cómo llegar a ${ADDRESS.street}, ${ADDRESS.area} ${ADDRESS.city}`}
          className="flex h-11 items-center gap-1.5 px-2 text-xs font-semibold text-bone"
        >
          <MapPin size={16} strokeWidth={1.75} aria-hidden /> MAPA
        </a>
        <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" aria-label="Instagram de GAME OVER DEPT." className="grid size-11 place-items-center text-bone">
          {/* lucide ya no trae íconos de marcas */}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
            <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
            <circle cx="12" cy="12" r="4.5" />
            <circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none" />
          </svg>
        </a>
      <button
        type="button"
        onClick={onToggleSound}
        aria-pressed={sound}
        aria-label="Sonido"
        className={`-mr-3 grid size-11 place-items-center ${sound ? 'text-neon' : 'text-ash'}`}
      >
        <Icon size={18} strokeWidth={1.75} />
      </button>
      </span>
    </header>
  )
}
