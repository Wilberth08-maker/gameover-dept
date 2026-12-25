import { useEffect, useState } from 'react'
import type { Drop } from '../../lib/mergeDrops'
import { Viewer } from './Viewer'

interface PieceLayerProps {
  /** Pieza que marca la dirección (`#drops/CAM-017`), o null. */
  piece: Drop | null
  saved: string[]
  onToggleSaved: (code: string) => void
  onClose: () => void
  /** Avisa qué pieza está fuera del tubo. */
  onAway: (code: string | null) => void
}

/** Mantiene el visor en pantalla mientras la prenda regresa a su gancho. */
export function PieceLayer({ piece, saved, onToggleSaved, onClose, onAway }: PieceLayerProps) {
  const [open, setOpen] = useState(piece)
  if (piece && piece !== open) setOpen(piece)

  const code = open?.code ?? null
  useEffect(() => onAway(code), [code, onAway])

  if (!open) return null
  return (
    <Viewer
      key={open.code}
      drop={open}
      closing={!piece}
      saved={saved.includes(open.code)}
      onToggleSaved={() => onToggleSaved(open.code)}
      onClose={onClose}
      onClosed={() => setOpen(null)}
    />
  )
}
