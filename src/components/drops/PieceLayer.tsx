import { useEffect, useState } from 'react'
import { DROPS } from '../../data/drops'
import type { Drop } from '../../lib/mergeDrops'
import { Viewer } from './Viewer'

interface PieceLayerProps {
  /** Pieza que marca la dirección (`#drops/CAM-017`), o null. */
  piece: Drop | null
  /** Códigos en el orden del rack, con los filtros aplicados. */
  order: string[]
  onSwap: (code: string) => void
  saved: string[]
  onToggleSaved: (code: string) => void
  onAsk: (drop: Drop) => void
  onClose: () => void
  /** Avisa qué pieza está fuera del tubo. */
  onAway: (code: string | null) => void
}

/** Mantiene el visor en pantalla mientras la prenda regresa a su gancho. */
export function PieceLayer({ piece, order, onSwap, saved, onToggleSaved, onAsk, onClose, onAway }: PieceLayerProps) {
  const [open, setOpen] = useState(piece)
  if (piece && piece !== open) setOpen(piece)

  const code = open?.code ?? null
  useEffect(() => onAway(code), [code, onAway])

  if (!open) return null
  const at = order.indexOf(open.code)
  const find = (i: number) => (at < 0 ? null : (DROPS.find((drop) => drop.code === order[i]) ?? null))
  return (
    <Viewer
      drop={open}
      closing={!piece}
      previous={find(at - 1)}
      next={find(at + 1)}
      place={at < 0 ? '' : `${at + 1} / ${order.length}`}
      onSwap={onSwap}
      saved={saved.includes(open.code)}
      onToggleSaved={() => onToggleSaved(open.code)}
      onAsk={() => onAsk(open)}
      onClose={onClose}
      onClosed={() => setOpen(null)}
    />
  )
}
