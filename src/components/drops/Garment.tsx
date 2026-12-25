import type { Drop, DropImage } from '../../lib/mergeDrops'

/** Foto recortada. `clipped`: cuelga de pinzas (pantalones y shorts). Si la cámara cortó la prenda por abajo, el borde se pierde en la sombra. */
export function Garment({ image, alt, clipped = false, className = '' }: { image: DropImage; alt: string; clipped?: boolean; className?: string }) {
  return (
    <img
      src={image.src}
      width={image.width}
      height={image.height}
      alt={alt}
      draggable={false}
      decoding="async"
      className={`${image.cropped ? 'fade-cut' : ''} ${clipped ? 'fade-top' : ''} ${className}`}
    />
  )
}

const HOOK_FRONT = 'M14 3C22 3 24.5 9 23.5 15C22.5 24 14 25 14 34V50'
const HOOK_BACK = 'M14 3C5.5 3 4 10 4 16V23.5C4 27.5 6.5 29 9 27.5'

/**
 * Gancho de 28 x 50. `part` lo separa para abrazar el tubo: `front` sube por enfrente y pasa por encima;
 * `back` baja por detrás y asoma la punta. Sin `part` se dibuja completo.
 */
export function Hook({ part, className = '' }: { part?: 'front' | 'back'; className?: string }) {
  return (
    <svg viewBox="0 0 28 50" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {part !== 'front' && (
        <>
          <path d={HOOK_BACK} stroke="#1c1c1f" strokeWidth="4" />
          <path d={HOOK_BACK} stroke={part ? '#8b8b93' : '#d9d9de'} strokeWidth="1.8" />
        </>
      )}
      {part !== 'back' && (
        <>
          <path d={HOOK_FRONT} stroke="#2b2b2f" strokeWidth="4" />
          <path d={HOOK_FRONT} stroke="#dedee3" strokeWidth="1.9" />
        </>
      )}
    </svg>
  )
}

/** Sello diagonal. Solo existe si el catálogo lo dice. */
export function Stamp({ status, className = '' }: { status: Drop['status']; className?: string }) {
  if (status === 'disponible') return null
  return (
    <span className={`stamp ${status === 'vendido' ? 'text-stamp' : 'text-hold'} ${className}`} aria-hidden>
      {status}
    </span>
  )
}
