import { MapPin, Volume2, VolumeX } from 'lucide-react'
import { ADDRESS, MAPS_URL } from '../../data/business'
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
        <span className="text-xs font-medium">GAME OVER DEPT.</span>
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
