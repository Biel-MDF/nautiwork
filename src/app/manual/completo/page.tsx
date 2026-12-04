import type { Metadata } from "next";
import { ManualSections } from "@/components/ManualBody";
import { MANUAL_EDITION, MANUAL_TITLE, technicalSections, usageSections } from "@/content/manual";
import { SLOGAN } from "@/lib/brand";

// Versão completa do manual, feita para virar PDF (scripts/build-manual-pdf.mjs). Cores fixas de
// impressão, sem o menu do site. Fora do Google: quem procura o manual chega em /manual.
export const metadata: Metadata = { title: `${MANUAL_TITLE}: especificação completa`, robots: { index: false, follow: false } };

const CSS = `
@page { size: A4; margin: 18mm 17mm 20mm; }
html, body { background: #fff !important; color-scheme: light !important; }
body::before, body::after { display: none !important; }
@media print { body > *:not(.mp) { display: none !important; } body { padding: 0 !important; } }
.mp { background: #fff; color: #0b1a33; font-family: var(--font-body), system-ui, sans-serif; font-size: 11pt; line-height: 1.55; max-width: 176mm; margin: 0 auto; padding: 12mm 0; }
.mp h1, .mp h2, .mp h3 { font-family: var(--font-display), system-ui, sans-serif; color: #071631; }
.mp-cover { min-height: 245mm; display: flex; flex-direction: column; justify-content: space-between; break-after: page; }
.mp-cover h1 { font-size: 34pt; line-height: 1.1; margin: 0; letter-spacing: -0.01em; }
.mp-cover .mp-sub { font-size: 14pt; color: #3a4d6b; margin-top: 4mm; max-width: 130mm; }
.mp-rule { height: 3px; width: 28mm; background: #0A5CBD; margin: 10mm 0 8mm; }
.mp-meta { font-size: 10.5pt; color: #3a4d6b; line-height: 1.7; }
.mp-meta b { color: #0b1a33; font-weight: 600; }
.mp-qr { display: flex; align-items: center; gap: 6mm; font-size: 10pt; color: #3a4d6b; }
.mp-qr img { width: 30mm; height: 30mm; }
.mp-toc { break-after: page; }
.mp-toc h2, .mp-part h2.mp-parttitle { font-size: 20pt; margin: 0 0 6mm; }
.mp-toc ol { list-style: none; padding: 0; margin: 0 0 6mm; }
.mp-toc li { display: flex; gap: 3mm; padding: 1.6mm 0; border-bottom: 1px solid #dfe6f2; }
.mp-toc .mp-tocpart { font-weight: 600; margin: 6mm 0 2mm; color: #0A5CBD; }
.mp-part { break-before: page; }
.mp-parttitle { border-bottom: 2px solid #0A5CBD; padding-bottom: 3mm; }
.mp-partintro { color: #3a4d6b; margin: 0 0 8mm; }
.mp-section { break-inside: auto; margin: 0 0 9mm; }
.mp-section h2 { font-size: 15pt; margin: 0 0 3mm; break-after: avoid; }
.mp-num { color: #0A5CBD; margin-right: 2.5mm; }
.mp-text { margin: 0 0 3mm; text-align: left; orphans: 3; widows: 3; }
.mp-list, .mp-steps { margin: 0 0 3mm; padding-left: 6mm; }
.mp-list { list-style: disc; } .mp-steps { list-style: decimal; }
.mp-list li, .mp-steps li { margin: 0 0 1.4mm; }
.mp-list li::marker { color: #0A5CBD; }
.mp-steps li::marker { color: #0A5CBD; font-weight: 600; }
.mp-note { background: #eef4fd; border-left: 3px solid #0A5CBD; padding: 3mm 4mm; margin: 0 0 3mm; font-size: 10pt; }
.mp-table { width: 100%; border-collapse: collapse; margin: 1mm 0 4mm; font-size: 9.8pt; }
.mp-table th { text-align: left; background: #071631; color: #fff; font-weight: 600; padding: 2mm 3mm; }
.mp-table td { padding: 1.8mm 3mm; border-bottom: 1px solid #dfe6f2; vertical-align: top; }
.mp-table tr { break-inside: avoid; }
.mp-table tbody tr:nth-child(even) td { background: #f6f9fe; }
`;

export default function ManualCompleto() {
  const uso = usageSections();
  const tec = technicalSections();
  return (
    <div className="mp">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <section className="mp-cover">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" width={56} height={56} style={{ width: "16mm", height: "16mm" }} />
          <div className="mp-rule" />
          <h1>{MANUAL_TITLE}</h1>
          <p className="mp-sub">Manual de uso e especificação da plataforma de empregabilidade Nautiwork.</p>
          <p className="mp-sub"><i>{SLOGAN}</i></p>
        </div>
        <div className="mp-meta">
          <p><b>Projeto:</b> Trabalho de Conclusão de Curso, Técnico em Desenvolvimento de Sistemas</p>
          <p><b>Escola:</b> EE Fernão Dias Paes, São Paulo (SP)</p>
          <p><b>Autor:</b> Gabriel Felipe Mendes de Moraes</p>
          <p><b>Versão:</b> {MANUAL_EDITION}</p>
          <p><b>Site:</b> nautiwork.vercel.app &nbsp; <b>Código:</b> github.com/Biel-MDF/nautiwork</p>
        </div>
        <div className="mp-qr">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/nautiwork-qrcode.svg" alt="QR code que abre nautiwork.vercel.app" />
          <span>Aponte a câmera do celular para abrir o Nautiwork.</span>
        </div>
      </section>

      <section className="mp-toc" aria-label="Sumário">
        <h2>Sumário</h2>
        <p className="mp-tocpart">Parte 1. Uso da plataforma</p>
        <ol>{uso.map((s, i) => <li key={s.id}><span className="mp-num">{i + 1}.</span>{s.title}</li>)}</ol>
        <p className="mp-tocpart">Parte 2. Especificação técnica</p>
        <ol>{tec.map((s, i) => <li key={s.id}><span className="mp-num">{uso.length + i + 1}.</span>{s.title}</li>)}</ol>
      </section>

      <div className="mp-part">
        <h2 className="mp-parttitle">Parte 1. Uso da plataforma</h2>
        <p className="mp-partintro">O que cada perfil pode fazer e como usar, no site e no celular. É o mesmo conteúdo da página Manual Nautiwork do site e do app.</p>
        <ManualSections sections={uso} print />
      </div>
      <div className="mp-part">
        <h2 className="mp-parttitle">Parte 2. Especificação técnica</h2>
        <p className="mp-partintro">Tecnologias, requisitos, regras de negócio, arquitetura, segurança, testes e limitações, para avaliação do projeto.</p>
        <ManualSections sections={tec} print start={uso.length + 1} />
      </div>
    </div>
  );
}
