import type { Drop } from '../lib/mergeDrops'

const PRICE = new Intl.NumberFormat('es-MX')

/** Ficha temporal de la pieza tocada en el espejo: el visor de la Fase 4 la sustituye. */
export function PiecePreview({ drop }: { drop: Drop }) {
  const image = drop.frontImage!
  return (
    <section className="flex flex-1 flex-col px-5 pt-4">
      <div className="grid flex-1 place-items-center rounded-2xl border border-line bg-carbon p-4">
        <img src={image.src} width={image.width} height={image.height} alt={drop.name} className="max-h-[clamp(9rem,calc(100dvh-24rem),30rem)] w-auto object-contain" />
      </div>
      <p className="mt-4 text-xs text-ash">{drop.code}</p>
      <h1 className="mt-1 font-display text-3xl leading-none uppercase">{drop.name}</h1>
      <p className="mt-3 flex items-center gap-3 text-sm font-semibold">
        <span className="text-neon">{drop.size}</span>
        <span>${PRICE.format(drop.price)} MXN</span>
        {drop.status !== 'disponible' && <span className="text-ash uppercase">{drop.status}</span>}
      </p>
    </section>
  )
}
