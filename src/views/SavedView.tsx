import { X } from 'lucide-react'
import { money, stockLabel } from '../components/drops/catalog'
import { Hook } from '../components/drops/Garment'
import { Rail } from '../components/drops/Rail'
import { DROPS } from '../data/drops'

interface SavedViewProps {
  saved: string[]
  sound: boolean
  away: string | null
  onOpen: (code: string) => void
  onRemove: (code: string) => void
  onDrops: () => void
}

/** Lo guardado en este teléfono: su propio tubo y la lista. */
export function SavedView({ saved, sound, away, onOpen, onRemove, onDrops }: SavedViewProps) {
  const drops = saved.flatMap((code) => DROPS.find((drop) => drop.code === code) ?? [])
  if (drops.length === 0) {
    return (
      <section className="concrete relative ml-[calc(50%-50vw)] flex w-screen flex-1 flex-col items-center">
        <div className="absolute inset-0 bg-[radial-gradient(70%_50%_at_50%_24%,rgba(57,255,20,.12),transparent_70%),linear-gradient(to_bottom,#09090b,rgba(9,9,11,.6)_22%,#09090b_85%)]" aria-hidden />
        <span className="pipe absolute inset-x-0 top-16 h-2.5" aria-hidden />
        <Hook className="relative mt-[3.6rem] h-24" />
        <h1 className="relative mt-8 px-5 text-center font-display text-4xl leading-tight uppercase">Tu gancho está vacío</h1>
        <p className="relative mt-3 max-w-[30ch] px-5 text-center text-sm leading-relaxed text-ash">Abre una prenda y toca GUARDAR. Se queda en este teléfono.</p>
        <button type="button" onClick={onDrops} className="relative mt-6 h-13 rounded-xl bg-neon px-6 text-sm font-bold text-obsidian">
          VER EL DROP
        </button>
      </section>
    )
  }

  const alive = drops.filter((drop) => drop.status === 'disponible')
  return (
    <>
      <h1 className="sr-only">Piezas guardadas</h1>
      <div className="pt-3">
        <Rail key={saved.join()} label="Guardado" tag="mío" drops={drops} large={drops.length < 4} sound={sound} away={away} onOpen={onOpen} />
      </div>
      <ul className="px-5">
        {drops.map((drop) => (
          <li key={drop.code} className="flex items-center gap-3 border-b border-line">
            <button type="button" onClick={() => onOpen(drop.code)} className="flex min-w-0 flex-1 items-center gap-3 py-2 text-left">
              <img src={drop.frontImage!.src} width={drop.frontImage!.width} height={drop.frontImage!.height} alt="" loading="lazy" className="h-16 w-12 shrink-0 object-contain" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{drop.name}</span>
                <span className="block text-xs leading-5 text-ash">
                  <span className="text-neon">{drop.size}</span> · {money(drop.price)} · {stockLabel(drop)}
                </span>
              </span>
            </button>
            <button type="button" onClick={() => onRemove(drop.code)} aria-label={`Quitar ${drop.name}`} className="-mr-3 grid size-11 shrink-0 place-items-center text-ash">
              <X size={18} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <p className="flex justify-between px-5 pt-4 text-sm font-semibold">
        <span>
          {alive.length} {alive.length === 1 ? 'disponible' : 'disponibles'}
        </span>
        <span>{money(alive.reduce((sum, drop) => sum + drop.price, 0))} MXN</span>
      </p>
    </>
  )
}
