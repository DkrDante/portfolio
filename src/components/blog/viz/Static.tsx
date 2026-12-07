import s from "./viz.module.scss";

/** Aside box. kind="warn" for the orange variant. */
export function Callout({
  title = "Note",
  kind = "note",
  children,
}: {
  title?: string;
  kind?: "note" | "warn";
  children: React.ReactNode;
}) {
  return (
    <aside className={`${s.callout} ${kind === "warn" ? s.calloutWarn : ""}`}>
      <span className={s.calloutHead}>
        {kind === "warn" ? "▲" : "▚"} {title}
      </span>
      {children}
    </aside>
  );
}

/** Row of big numbers with a one-line label each. */
export function StatRow({ items }: { items: { v: string; l: string }[] }) {
  return (
    <div className={s.statRow}>
      {items.map((it) => (
        <div key={it.l} className={s.statCell}>
          <b>{it.v}</b>
          <span>{it.l}</span>
        </div>
      ))}
    </div>
  );
}

/** Numbered vertical timeline. */
export function Steps({ items }: { items: { t: string; d: string }[] }) {
  return (
    <ol className={s.steps}>
      {items.map((it) => (
        <li key={it.t}>
          <b>{it.t}</b>
          {it.d}
        </li>
      ))}
    </ol>
  );
}

/** A formula on its own line, with an optional note under it. */
export function Formula({ children, note }: { children: React.ReactNode; note?: string }) {
  return (
    <div className={s.formula}>
      <code>{children}</code>
      {note && <span>{note}</span>}
    </div>
  );
}

/** Side-by-side columns of bullet points. */
export function Compare({ cols }: { cols: { h: string; items: string[] }[] }) {
  return (
    <div className={s.compare}>
      {cols.map((c) => (
        <div key={c.h} className={s.compareCol}>
          <h5>{c.h}</h5>
          <ul>
            {c.items.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
