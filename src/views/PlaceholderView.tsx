/** Vista temporal: se elimina cuando las Fases 4 y 5 construyan cada sección. */
export function PlaceholderView({ title, text }: { title: string; text: string }) {
  return (
    <section className="flex flex-1 flex-col justify-end px-5 pt-6">
      <h1 className="font-display text-[clamp(4rem,21vw,7.5rem)] leading-[0.92] uppercase">{title}</h1>
      <p className="mt-4 max-w-[34ch] text-sm leading-relaxed text-ash">{text}</p>
    </section>
  )
}
