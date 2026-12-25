export function PageTitle({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="page-title">{title}</h1><p className="mt-2 text-muted">{description}</p></div>
      {action}
    </div>
  );
}

export function Stats({ items }: { items: [string, string][] }) {
  return (
    <div className="mb-4 flex snap-x gap-2.5 overflow-x-auto sm:grid sm:grid-cols-3 sm:gap-3">
      {items.map(([label, value]) => (
        <div key={label} className="card shrink-0 snap-start max-sm:w-[70%] max-sm:rounded-2xl max-sm:p-4"><p className="label">{label}</p><p className="mt-2 text-[26px] md:text-[32px] tracking-[-0.03em] tabular-nums">{value}</p></div>
      ))}
    </div>
  );
}
