import { Bookmark, BookmarkCheck } from 'lucide-react'

export function SaveButton({ name, saved, onToggle }: { name: string; saved: boolean; onToggle: () => void }) {
  const Icon = saved ? BookmarkCheck : Bookmark
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Guardar ${name}`}
      onClick={onToggle}
      className={`grid size-11 shrink-0 place-items-center rounded-lg border active:scale-95 max-[359px]:w-full ${saved ? 'border-neon bg-carbon text-neon' : 'border-white/30 bg-obsidian/70 text-bone'}`}
    >
      <Icon size={18} aria-hidden />
    </button>
  )
}
