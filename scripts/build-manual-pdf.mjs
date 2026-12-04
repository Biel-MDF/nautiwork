// Gera public/manual-nautiwork.pdf a partir de /manual/completo (fonte: src/content/manual.ts).
// Uso: com o site rodando (npm run build && npm start), BASE_URL=http://localhost:3000 node scripts/build-manual-pdf.mjs
// Precisa do Google Chrome e do pacote puppeteer-core (npm i -g puppeteer-core, ou CHROME_PATH para outro Chrome).
import puppeteer from "puppeteer-core";
import { resolve } from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const out = resolve(process.argv[2] ?? "public/manual-nautiwork.pdf");
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.emulateMediaType("print");
await page.goto(`${BASE}/manual/completo`, { waitUntil: "networkidle0" });
await page.evaluate(() => document.fonts.ready);
const footer = `<div style="width:100%;font-size:8pt;color:#6b7c99;padding:0 17mm;display:flex;justify-content:space-between;font-family:sans-serif">
  <span>Manual Nautiwork</span><span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`;
await page.pdf({ path: out, format: "A4", printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true,
  headerTemplate: "<span></span>", footerTemplate: footer, tagged: true, outline: true });
await browser.close();
console.log("PDF gerado em", out);
