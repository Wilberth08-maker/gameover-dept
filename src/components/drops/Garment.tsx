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

export function Hook({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 44" className={className} fill="none" strokeLinecap="round" aria-hidden>
      <path d="M4 13a8 8 0 1 1 12.6 6.6C13 22 12 24 12 28v16" stroke="#3a3a3f" strokeWidth="3.6" />
      <path d="M4 13a8 8 0 1 1 12.6 6.6C13 22 12 24 12 28v16" stroke="#d5d5da" strokeWidth="1.5" />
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
