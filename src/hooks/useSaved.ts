import { useCallback, useState } from 'react'
import { PRODUCTS } from '../data/business'
import { DROPS } from '../data/drops'
import { readStore, writeStore } from '../lib/storage'

const exists = new Set([...DROPS.map((drop) => drop.code), ...PRODUCTS.map((offer) => offer.id)])

/** Códigos de prendas e identificadores de productos guardados en este teléfono, la más reciente primero. Ignora las que ya no están en el catálogo. */
export function useSaved() {
  const [saved, setSaved] = useState<string[]>(() => {
    const stored = readStore<unknown>('saved', [])
    return Array.isArray(stored) ? stored.filter((code): code is string => exists.has(code as string)) : []
  })

  const toggle = useCallback((code: string) => {
    setSaved((current) => {
      const next = current.includes(code) ? current.filter((c) => c !== code) : [code, ...current]
      writeStore('saved', next)
      return next
    })
  }, [])

  return { saved, toggle }
}
