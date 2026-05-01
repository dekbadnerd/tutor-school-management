export default function PageCard({ title, subtitle, actions, children }) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm md:p-6">
      <header className="mb-4 flex flex-col gap-3 border-b border-stone-100 pb-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-heading text-2xl text-stone-900">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-stone-500">{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </header>
      {children}
    </section>
  )
}
