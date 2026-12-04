// Corpo do Manual Nautiwork, a partir de src/content/manual.ts. Usado na página /manual (tema do site)
// e em /manual/completo (versão para o PDF, com cores fixas de impressão via a prop `print`).
import type { ManualBlock, ManualSection } from "@/content/manual";

function Block({ b, print }: { b: ManualBlock; print?: boolean }) {
  const text = print ? "mp-text" : "leading-relaxed text-abyss/85";
  if ("p" in b) return <p className={`max-w-[72ch] ${text}`}>{b.p}</p>;
  if ("note" in b) return <p className={print ? "mp-note" : "max-w-[72ch] rounded-control border-l-4 border-tide bg-foam/60 px-4 py-3 text-sm leading-relaxed"}>{b.note}</p>;
  if ("list" in b) return <ul className={print ? "mp-list" : "max-w-[72ch] list-disc space-y-1.5 pl-5 leading-relaxed text-abyss/85 marker:text-tide"}>{b.list.map((i) => <li key={i}>{i}</li>)}</ul>;
  if ("steps" in b) return <ol className={print ? "mp-steps" : "max-w-[72ch] list-decimal space-y-1.5 pl-5 leading-relaxed text-abyss/85 marker:font-semibold marker:text-tide"}>{b.steps.map((i) => <li key={i}>{i}</li>)}</ol>;
  return (
    <div className={print ? "" : "max-w-full overflow-x-auto"}>
      <table className={print ? "mp-table" : "w-full min-w-[420px] border-collapse text-left text-sm"}>
        <thead><tr>{b.table.head.map((h) => <th key={h} scope="col" className={print ? "" : "border-b border-mist px-3 py-2 font-semibold"}>{h}</th>)}</tr></thead>
        <tbody>{b.table.rows.map((r) => <tr key={r.join("|")}>{r.map((c, i) => <td key={i} className={print ? "" : "border-b border-mist/60 px-3 py-2 align-top text-abyss/85"}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function ManualSections({ sections, print, start = 1 }: { sections: ManualSection[]; print?: boolean; start?: number }) {
  return (
    <>
      {sections.map((s, i) => (
        <section key={s.id} id={s.id} aria-labelledby={`${s.id}-t`} className={print ? "mp-section" : "scroll-mt-24 space-y-4 border-t border-mist/60 pt-8 first:border-t-0 first:pt-0"}>
          <h2 id={`${s.id}-t`} className={print ? "" : "font-display text-2xl font-semibold"}>
            <span className={print ? "mp-num" : "mr-2 text-tide"}>{start + i}.</span>{s.title}
          </h2>
          {s.blocks.map((b, j) => <Block key={j} b={b} print={print} />)}
        </section>
      ))}
    </>
  );
}
