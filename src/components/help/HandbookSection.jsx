const List = ({ items }) => (
  <ul className="list-disc space-y-1 pl-5 text-[13px] text-foreground">
    {items.map((b) => <li key={b}>{b}</li>)}
  </ul>
);

const Sub = ({ children }) => (
  <h3 className="mt-4 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">{children}</h3>
);

export default function HandbookSection({ s }) {
  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <h2 className="text-[16px] font-semibold">{s.title}</h2>
      {s.intro && <p className="mt-2 text-[13px] text-muted-foreground">{s.intro}</p>}
      {s.subtitle && <Sub>{s.subtitle}</Sub>}
      {s.bullets && <div className="mt-2"><List items={s.bullets} /></div>}
      {s.subtitle2 && <Sub>{s.subtitle2}</Sub>}
      {s.bullets2 && <div className="mt-2"><List items={s.bullets2} /></div>}
      {s.rows && (
        <dl className="mt-3 divide-y divide-border text-[13px]">
          {s.rows.map(([k, v]) => (
            <div key={k} className="grid gap-1 py-2 sm:grid-cols-[180px_1fr]">
              <dt className="font-medium">{k}</dt>
              <dd className="text-muted-foreground">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}