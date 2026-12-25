/** Rótulo de los datos inventados (`demo: true`). Debe quedar a la vista hasta tener los reales. */
export function Sample({ dark = false }: { dark?: boolean }) {
  return <span className={`shrink-0 border px-1 font-mono py-0.5 text-[10px] leading-3 font-semibold ${dark ? 'border-obsidian/50 text-obsidian/80' : 'border-ash/60 text-ash'}`}>MUESTRA</span>
}
