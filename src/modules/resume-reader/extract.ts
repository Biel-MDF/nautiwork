// Tira o texto do arquivo enviado: PDF com texto (unpdf) ou foto (OCR com tesseract.js,
// modelo de português do próprio node_modules). Tudo em memória: o arquivo não é gravado
// em lugar nenhum e é descartado ao fim da requisição.
import path from "node:path";
import { HttpError } from "@/lib/errors";

export const RESUME_MAX_BYTES = 4 * 1024 * 1024;
export const RESUME_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"] as const;

async function pdfText(bytes: Uint8Array) {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(bytes);
  if (pdf.numPages > 6) throw new HttpError(422, "O PDF tem mais de 6 páginas. Envie só o currículo.");
  const { text } = await extractText(pdf, { mergePages: true });
  return text;
}

async function imageText(bytes: Uint8Array) {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("por", 1, {
    langPath: path.join(process.cwd(), "node_modules/@tesseract.js-data/por/4.0.0_best_int"),
    cachePath: "/tmp/nautiwork-ocr",
    gzip: true,
  });
  try {
    const { data } = await worker.recognize(Buffer.from(bytes));
    return data.text;
  } finally {
    await worker.terminate();
  }
}

export async function extractResumeText(file: File) {
  if (!RESUME_TYPES.includes(file.type as (typeof RESUME_TYPES)[number]))
    throw new HttpError(415, "Envie o currículo em PDF ou uma foto (JPG, PNG ou WebP).");
  if (file.size > RESUME_MAX_BYTES) throw new HttpError(413, "Arquivo maior que 4 MB. Diminua a foto ou exporte o PDF de novo.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const text = file.type === "application/pdf" ? await pdfText(bytes) : await imageText(bytes);
  if (text.replace(/\s/g, "").length < 40) {
    throw new HttpError(422, file.type === "application/pdf"
      ? "Esse PDF parece ser uma imagem escaneada. Tire uma foto da página e envie a foto."
      : "Não deu para ler o texto da foto. Fotografe a folha inteira, reta, com boa luz e sem sombra.");
  }
  return text;
}
