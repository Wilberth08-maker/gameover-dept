import { useCallback, useEffect, useState } from 'react'
import { PRODUCTS } from '../data/business'
import { DROPS } from '../data/drops'
import { readStore, writeStore } from '../lib/storage'

const exists = new Set([...DROPS.map((drop) => drop.code), ...PRODUCTS.map((offer) => offer.id)])

/** Códigos de prendas e identificadores de productos guardados en este teléfono, la más reciente primero. Ignora las que ya no están en el catálogo. */
export function useSaved() {
  const [stored] = useState(() => {
    const value = readStore<unknown>('saved', [])
    return Array.isArray(value) ? value.filter((code): code is string => typeof code === 'string') : []
  })
  const [saved, setSaved] = useState(() => stored.filter((code) => exists.has(code)))
  /** Cuántas guardadas salieron del catálogo desde la última visita: se avisa una sola vez. */
  const gone = stored.length - stored.filter((code) => exists.has(code)).length
  useEffect(() => {
    if (gone) writeStore('saved', stored.filter((code) => exists.has(code)))
  }, [gone, stored])

  /** Guardadas que se dejaron fuera del pedido. Se anotan las que no van: lo recién guardado entra seleccionado. */
  const [skipped, setSkipped] = useState<string[]>(() => {
    const stored = readStore<unknown>('skipped', [])
    return Array.isArray(stored) ? stored.filter((code): code is string => saved.includes(code as string)) : []
  })
  const skip = useCallback((codes: string[]) => {
    setSkipped(codes)
    writeStore('skipped', codes)
  }, [])

  const toggle = useCallback((code: string) => {
    setSaved((current) => {
      const next = current.includes(code) ? current.filter((c) => c !== code) : [code, ...current]
      writeStore('saved', next)
      return next
    })
    // Al quitarla y volverla a guardar empieza de nuevo seleccionada
    setSkipped((current) => {
      const next = current.filter((c) => c !== code)
      writeStore('skipped', next)
      return next
    })
  }, [])

  return { saved, gone, toggle, skipped, skip }
}
