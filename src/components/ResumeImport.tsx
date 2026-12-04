"use client";
// "Preencher com meu currículo": a pessoa envia o PDF ou uma foto, o servidor lê por regras
// (sem IA) e devolve só o que falta no perfil. Nada é salvo até ela revisar, marcar e confirmar.
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { meChanged } from "@/lib/me";
import { Msg } from "./forms";

type Exp = { company: string; role: string; description: string | null; startDate: string; endDate: string | null };
type Edu = { institution: string; course: string; startYear: number; endYear: number | null };
type Draft = {
  headline: string | null; about: string | null; objective: string | null; location: string | null; linkedinUrl: string | null;
  yearsExperience: number | null; skills: string[]; experiences: Exp[]; educations: Edu[];
};
type Read = { found: number; missing: number; draft: Draft };

const FIELDS: { key: "headline" | "location" | "objective" | "about" | "linkedinUrl"; label: string; long?: boolean }[] = [
  { key: "headline", label: "Título profissional" },
  { key: "location", label: "Cidade" },
  { key: "objective", label: "Objetivo", long: true },
  { key: "about", label: "Sobre você", long: true },
  { key: "linkedinUrl", label: "LinkedIn" },
];

/** Foto grande do celular: reduz no navegador antes de enviar (mais rápido e cabe no limite). */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 2200 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.86));
    return blob ? new File([blob], "curriculo.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file; // formato que o navegador não abre: o servidor responde com a mensagem certa
  }
}

const month = (iso: string | null) => (iso ? iso.slice(0, 7) : "");

export function ResumeImport() {
  const router = useRouter();
  const pdf = useRef<HTMLInputElement>(null);
  const photo = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"read" | "save" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [read, setRead] = useState<Read | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pick, setPick] = useState<Set<string>>(new Set());

  async function send(file: File | undefined) {
    if (!file) return;
    setError(null); setOk(null); setRead(null); setBusy("read");
    try {
      const body = new FormData();
      body.append("file", await shrink(file));
      const res = await fetch("/api/profile/resume/read", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? "Não foi possível ler o currículo."); return; }
      const r = data as Read;
      setRead(r); setDraft(r.draft);
      // tudo marcado de início; a pessoa desmarca o que não quiser
      const all = new Set<string>();
      for (const f of FIELDS) if (r.draft[f.key]) all.add(f.key);
      if (r.draft.yearsExperience) all.add("years");
      r.draft.skills.forEach((s) => all.add(`skill:${s}`));
      r.draft.experiences.forEach((_, i) => all.add(`exp:${i}`));
      r.draft.educations.forEach((_, i) => all.add(`edu:${i}`));
      setPick(all);
    } catch {
      setError("Sem conexão. Verifique sua internet e tente de novo.");
    } finally {
      setBusy(null);
      for (const i of [pdf, photo, camera]) if (i.current) i.current.value = "";
    }
  }

  const toggle = (k: string) => setPick((p) => { const n = new Set(p); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const setField = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));
  const setExp = (i: number, patch: Partial<Exp>) => setDraft((d) => d && { ...d, experiences: d.experiences.map((e, j) => (j === i ? { ...e, ...patch } : e)) });
  const setEdu = (i: number, patch: Partial<Edu>) => setDraft((d) => d && { ...d, educations: d.educations.map((e, j) => (j === i ? { ...e, ...patch } : e)) });

  async function save() {
    if (!draft) return;
    setBusy("save"); setError(null);
    const body: Record<string, unknown> = {
      skills: draft.skills.filter((s) => pick.has(`skill:${s}`)),
      experiences: draft.experiences.filter((_, i) => pick.has(`exp:${i}`)).map((e) => ({ ...e, description: e.description || undefined, endDate: e.endDate || undefined })),
      educations: draft.educations.filter((_, i) => pick.has(`edu:${i}`)).map((e) => ({ ...e, endYear: e.endYear ?? undefined })),
    };
    for (const f of FIELDS) if (pick.has(f.key) && draft[f.key]?.trim()) body[f.key] = draft[f.key]!.trim();
    if (pick.has("years") && draft.yearsExperience) body.yearsExperience = draft.yearsExperience;
    const r = await api<{ saved: number; error?: string; fields?: Record<string, string[]> }>("POST", "/api/profile/resume/apply", body);
    setBusy(null);
    if (!r.ok) {
      const first = r.data.fields ? Object.values(r.data.fields)[0]?.[0] : null;
      setError(first ? `Confira os itens marcados: ${first}` : r.data.error ?? "Não foi possível salvar.");
      return;
    }
    setRead(null); setDraft(null);
    setOk(r.data.saved === 1 ? "1 item salvo no seu perfil." : `${r.data.saved} itens salvos no seu perfil.`);
    meChanged(); router.refresh();
  }

  const chosen = pick.size;

  return (
    <section className="card mb-8" aria-labelledby="resume-import-title">
      <h2 id="resume-import-title" className="text-lg font-bold">Preencher com o seu currículo</h2>
      <p className="mt-1 max-w-[70ch] text-sm text-abyss/75">
        Envie o currículo em PDF ou uma foto dele. Mostramos só o que ainda falta no seu perfil, e você escolhe o que entra.
        O arquivo é lido e descartado na hora, e nada é salvo sem você confirmar.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn-ghost" disabled={!!busy} onClick={() => pdf.current?.click()}>Enviar PDF</button>
        <button type="button" className="btn-ghost" disabled={!!busy} onClick={() => photo.current?.click()}>Enviar foto</button>
        <button type="button" className="btn-ghost sm:hidden" disabled={!!busy} onClick={() => camera.current?.click()}>Tirar foto</button>
        <input ref={pdf} type="file" accept="application/pdf" aria-label="Currículo em PDF" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => send(e.target.files?.[0])} />
        <input ref={photo} type="file" accept="image/*" aria-label="Foto do currículo" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => send(e.target.files?.[0])} />
        <input ref={camera} type="file" accept="image/*" capture="environment" aria-label="Foto do currículo pela câmera" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => send(e.target.files?.[0])} />
      </div>
      {busy === "read" && <p className="mt-3 text-sm text-abyss/75" role="status">Lendo o currículo. Foto pode levar alguns segundos...</p>}
      <div className="mt-3"><Msg error={error ?? undefined} ok={ok ?? undefined} /></div>

      {read && draft && (
        read.missing === 0 ? (
          <p className="mt-3 text-sm text-abyss/80" role="status">
            {read.found === 0 ? "Não encontramos informações reconhecíveis nesse arquivo. Confira se o texto está nítido e com títulos como Experiência, Formação e Habilidades."
              : "Seu perfil já tem tudo o que encontramos nesse currículo."}
          </p>
        ) : (
          <div className="mt-4 space-y-5 border-t border-mist pt-4">
            <p className="text-sm text-abyss/80" role="status">Encontramos {read.missing} {read.missing === 1 ? "item que falta" : "itens que faltam"} no seu perfil. Confira, corrija se precisar e desmarque o que não quiser.</p>

            {(FIELDS.some((f) => draft[f.key] !== null) || draft.yearsExperience) && (
              <fieldset className="space-y-3">
                <legend className="mb-1 text-sm font-semibold">Perfil</legend>
                {FIELDS.filter((f) => read.draft[f.key] !== null).map((f) => (
                  <div key={f.key} className="flex items-start gap-3">
                    <input type="checkbox" className="mt-9 h-4 w-4 accent-tide" checked={pick.has(f.key)} onChange={() => toggle(f.key)} aria-label={`Salvar ${f.label}`} />
                    <div className="min-w-0 flex-1">
                      <label className="label" htmlFor={`ri-${f.key}`}>{f.label}</label>
                      {f.long
                        ? <textarea id={`ri-${f.key}`} rows={3} className="input" value={draft[f.key] ?? ""} onChange={(e) => setField(f.key, e.target.value)} />
                        : <input id={`ri-${f.key}`} className="input" value={draft[f.key] ?? ""} onChange={(e) => setField(f.key, e.target.value)} />}
                    </div>
                  </div>
                ))}
                {read.draft.yearsExperience !== null && (
                  <div className="flex items-start gap-3">
                    <input type="checkbox" className="mt-9 h-4 w-4 accent-tide" checked={pick.has("years")} onChange={() => toggle("years")} aria-label="Salvar anos de experiência" />
                    <div className="w-40">
                      <label className="label" htmlFor="ri-years">Anos de experiência</label>
                      <input id="ri-years" type="number" min={1} max={60} className="input" value={draft.yearsExperience ?? ""} onChange={(e) => setField("yearsExperience", Number(e.target.value) || null)} />
                    </div>
                  </div>
                )}
              </fieldset>
            )}

            {draft.skills.length > 0 && (
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Habilidades</legend>
                <ul className="flex flex-wrap gap-2">
                  {draft.skills.map((s) => {
                    const on = pick.has(`skill:${s}`);
                    return (
                      <li key={s}>
                        <button type="button" aria-pressed={on} onClick={() => toggle(`skill:${s}`)}
                          className={`chip py-1 text-sm ${on ? "border-tide/60 bg-foam font-semibold" : "text-abyss/55 line-through"}`}>{s}</button>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            )}

            {draft.experiences.length > 0 && (
              <fieldset className="space-y-3">
                <legend className="mb-1 text-sm font-semibold">Experiência profissional</legend>
                {draft.experiences.map((e, i) => (
                  <div key={i} className="flex items-start gap-3 rounded-lg border border-mist bg-foam/40 p-3">
                    <input type="checkbox" className="mt-9 h-4 w-4 accent-tide" checked={pick.has(`exp:${i}`)} onChange={() => toggle(`exp:${i}`)} aria-label={`Salvar experiência ${e.role}`} />
                    <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2">
                      <div><label className="label" htmlFor={`ri-exp-${i}-role`}>Cargo</label><input id={`ri-exp-${i}-role`} className="input" value={e.role} onChange={(ev) => setExp(i, { role: ev.target.value })} /></div>
                      <div><label className="label" htmlFor={`ri-exp-${i}-co`}>Empresa</label><input id={`ri-exp-${i}-co`} className="input" value={e.company} onChange={(ev) => setExp(i, { company: ev.target.value })} /></div>
                      <div><label className="label" htmlFor={`ri-exp-${i}-s`}>Início</label><input id={`ri-exp-${i}-s`} type="month" className="input" value={month(e.startDate)} onChange={(ev) => setExp(i, { startDate: ev.target.value ? `${ev.target.value}-01` : e.startDate })} /></div>
                      <div><label className="label" htmlFor={`ri-exp-${i}-e`}>Fim (vazio se é o emprego atual)</label><input id={`ri-exp-${i}-e`} type="month" className="input" value={month(e.endDate)} onChange={(ev) => setExp(i, { endDate: ev.target.value ? `${ev.target.value}-01` : null })} /></div>
                      {e.description !== null && (
                        <div className="sm:col-span-2"><label className="label" htmlFor={`ri-exp-${i}-d`}>Descrição</label><textarea id={`ri-exp-${i}-d`} rows={2} className="input" value={e.description} onChange={(ev) => setExp(i, { description: ev.target.value })} /></div>
                      )}
                    </div>
                  </div>
                ))}
              </fieldset>
            )}

            {draft.educations.length > 0 && (
              <fieldset className="space-y-3">
                <legend className="mb-1 text-sm font-semibold">Formação e cursos</legend>
                {draft.educations.map((e, i) => (
                  <div key={i} className="flex items-start gap-3 rounded-lg border border-mist bg-foam/40 p-3">
                    <input type="checkbox" className="mt-9 h-4 w-4 accent-tide" checked={pick.has(`edu:${i}`)} onChange={() => toggle(`edu:${i}`)} aria-label={`Salvar formação ${e.course}`} />
                    <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2">
                      <div><label className="label" htmlFor={`ri-edu-${i}-c`}>Curso</label><input id={`ri-edu-${i}-c`} className="input" value={e.course} onChange={(ev) => setEdu(i, { course: ev.target.value })} /></div>
                      <div><label className="label" htmlFor={`ri-edu-${i}-in`}>Instituição</label><input id={`ri-edu-${i}-in`} className="input" value={e.institution} onChange={(ev) => setEdu(i, { institution: ev.target.value })} /></div>
                      <div><label className="label" htmlFor={`ri-edu-${i}-s`}>Ano de início</label><input id={`ri-edu-${i}-s`} type="number" className="input" value={e.startYear} onChange={(ev) => setEdu(i, { startYear: Number(ev.target.value) || e.startYear })} /></div>
                      <div><label className="label" htmlFor={`ri-edu-${i}-e`}>Ano de conclusão (vazio se em andamento)</label><input id={`ri-edu-${i}-e`} type="number" className="input" value={e.endYear ?? ""} onChange={(ev) => setEdu(i, { endYear: ev.target.value ? Number(ev.target.value) : null })} /></div>
                    </div>
                  </div>
                ))}
              </fieldset>
            )}

            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-primary" disabled={busy === "save" || chosen === 0} onClick={save}>
                {busy === "save" ? "Salvando..." : chosen === 1 ? "Salvar 1 item marcado" : `Salvar ${chosen} itens marcados`}
              </button>
              <button type="button" className="btn-ghost" onClick={() => { setRead(null); setDraft(null); }}>Descartar leitura</button>
            </div>
          </div>
        )
      )}
    </section>
  );
}
