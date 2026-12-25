import { Volume2, VolumeX } from 'lucide-react'
import { GoLogo } from '../brand/GoLogo'

interface TopBarProps {
  sound: boolean
  onToggleSound: () => void
}

export function TopBar({ sound, onToggleSound }: TopBarProps) {
  const Icon = sound ? Volume2 : VolumeX
  return (
    <header className="relative z-10 flex items-center justify-between px-5 pt-[calc(0.75rem+env(safe-area-inset-top))]">
      <span className="flex items-center gap-3">
        <GoLogo className="w-11 text-bone" />
        <span className="text-xs font-medium">GAME OVER DEPT.</span>
      </span>
      <button
        type="button"
        onClick={onToggleSound}
        aria-pressed={sound}
        aria-label="Sonido de obturador"
        className={`-mr-3 grid size-11 place-items-center ${sound ? 'text-neon' : 'text-ash'}`}
      >
        <Icon size={18} strokeWidth={1.75} />
      </button>
    </header>
  )
}
