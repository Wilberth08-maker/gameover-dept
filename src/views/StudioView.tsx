import { MapPin } from 'lucide-react'
import { GoLogo } from '../components/brand/GoLogo'
import { ADDRESS, MAPS_URL } from '../data/business'

/** Portada estática. En la Fase 3 el espejo 3D ocupa el lugar del logo y esto queda como respaldo sin WebGL. */
export function StudioView() {
  return (
    <section className="flex flex-1 flex-col justify-between gap-4 px-5 pt-4">
      <div className="grid flex-1 place-items-center">
        <GoLogo variant="chrome" title="Logo GO" className="max-h-[38dvh] w-full max-w-sm" />
      </div>
      <div>
        <h1 className="font-display text-[clamp(4.5rem,25vw,8.5rem)] leading-[0.92] uppercase">
          Game{' '}
          <br />
          Over
        </h1>
        <p className="mt-4 text-sm text-bone">NO RESPAWN. NO RESTOCK.</p>
        <a
          href={MAPS_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-2 flex min-h-11 items-center gap-2 text-xs text-ash underline decoration-line underline-offset-4"
        >
          <MapPin size={16} className="shrink-0" />
          <span>
            {ADDRESS.street}
            <br />
            {ADDRESS.city}
          </span>
        </a>
      </div>
    </section>
  )
}
