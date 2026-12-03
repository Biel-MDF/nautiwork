// Leitura de currículo por regras, sem IA: recebe o texto já extraído (do PDF ou da foto)
// e procura seções conhecidas ("Experiência", "Formação", "Habilidades"...), datas e padrões
// de cidade/UF e LinkedIn. Função pura: não acessa banco nem rede. O resultado é só uma
// sugestão; a pessoa revisa e escolhe o que salvar.
import { normText } from "../market/areas";

export type DraftExperience = { company: string; role: string; description: string | null; startDate: string; endDate: string | null };
export type DraftEducation = { institution: string; course: string; startYear: number; endYear: number | null };

export type ResumeDraft = {
  headline: string | null;
  about: string | null;
  objective: string | null;
  location: string | null;
  linkedinUrl: string | null;
  yearsExperience: number | null;
  skills: string[];
  experiences: DraftExperience[];
  educations: DraftEducation[];
};

type Section = "header" | "objective" | "about" | "experience" | "education" | "skills" | "courses" | "languages" | "other";

// títulos de seção mais comuns em currículos brasileiros (sem acento, minúsculas)
const HEADINGS: [Section, RegExp][] = [
  ["objective", /^(objetivos?( profissional| de carreira)?)$/],
  ["about", /^(resumo( profissional)?|sobre( mim)?|perfil( profissional| pessoal)?|apresentacao|sintese( profissional)?|qualificacoes)$/],
  ["experience", /^(experiencias?( profissional| profissionais| de trabalho)?|historico profissional|carreira|atuacao profissional|experiencia e estagios?)$/],
  ["education", /^(formacao( academica| escolar| educacional)?|escolaridade|educacao|formacao e cursos)$/],
  ["skills", /^(habilidades( tecnicas| e competencias)?|competencias( tecnicas)?|conhecimentos( tecnicos| em informatica)?|skills|tecnologias|ferramentas|hard skills|soft skills)$/],
  ["courses", /^(cursos( complementares| livres| extracurriculares)?|certificacoes|certificados|cursos e certificacoes|qualificacoes complementares)$/],
  ["languages", /^(idiomas|linguas)$/],
  ["other", /^(projetos|atividades( complementares| extracurriculares)?|voluntariado|informacoes (adicionais|complementares)|referencias|premios|dados pessoais|contato)$/],
];

const UF = "AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO";
const MONTHS: Record<string, number> = {
  jan: 1, janeiro: 1, fev: 2, fevereiro: 2, mar: 3, marco: 3, abr: 4, abril: 4, mai: 5, maio: 5, jun: 6, junho: 6,
  jul: 7, julho: 7, ago: 8, agosto: 8, set: 9, setembro: 9, out: 10, outubro: 10, nov: 11, novembro: 11, dez: 12, dezembro: 12,
};
const NOW_WORDS = /^(atual(mente)?|presente|hoje|o momento|ate o momento|em andamento|cursando|atualmente)$/;

// uma data: "03/2023", "mar 2023", "março de 2023", "2023"
const DATE = String.raw`(?:\d{1,2}\s*/\s*\d{4}|[a-zç]{3,9}\.?\s*(?:de\s*)?(?:/\s*)?\d{4}|\d{4})`;
const END = String.raw`(?:${DATE}|atual(?:mente)?|presente|hoje|o momento|até o momento|ate o momento|em andamento|cursando)`;
const RANGE = new RegExp(String.raw`(${DATE})\s*(?:-|–|—|a|até|ate|à)\s*(${END})`, "i");
const SINGLE_YEAR = /\b(19[5-9]\d|20\d{2})\b/;

const ROLE_WORDS = /\b(estagi[aá]ri[oa]|est[aá]gio|jovem aprendiz|aprendiz|assistente|auxiliar|analista|desenvolvedor(a)?|programador(a)?|t[eé]cnic[oa]|gerente|coordenador(a)?|supervisor(a)?|vendedor(a)?|atendente|recepcionista|professor(a)?|engenheir[oa]|designer|consultor(a)?|operador(a)?|enfermeir[oa]|m[eé]dic[oa]|advogad[oa]|contador(a)?|estoquista|caixa|motorista|diretor(a)?|l[ií]der|especialista|monitor(a)?|volunt[aá]ri[oa]|freelancer?|aut[oô]nom[oa]|s[oó]ci[oa]|cientista|arquitet[oa]|psic[oó]log[oa])\b/i;
const COMPANY_WORDS = /\b(ltda|s\.?\/?a\.?|eireli|me|mei|epp|com[eé]rcio|ind[uú]stria|servi[cç]os|grupo|holding|cia|companhia|banco|hospital|cl[ií]nica|loja|supermercado|escrit[oó]rio|prefeitura|associa[cç][aã]o|instituto|funda[cç][aã]o|ong)\b/i;
const SCHOOL_WORDS = /\b(universidade|faculdade|centro universit[aá]rio|escola|col[eé]gio|instituto federal|etec|fatec|senai|senac|sesi|sebrae|if[a-z]{2,4}|unip|usp|unicamp|unesp|puc|mackenzie|anhanguera|est[aá]cio|uninove|cruzeiro do sul|alura|udemy|coursera|fiap|cefet)\b/i;
const COURSE_WORDS = /\b(t[eé]cnico em|tecn[oó]logo|bacharelado|licenciatura|gradua[cç][aã]o|p[oó]s-gradua[cç][aã]o|mba|mestrado|doutorado|ensino m[eé]dio|ensino fundamental|curso|an[aá]lise e desenvolvimento|engenharia|administra[cç][aã]o|direito|ci[eê]ncia)/i;

const cap = (s: string) => (s ? s[0].toLocaleUpperCase("pt-BR") + s.slice(1) : s);
const clean = (s: string) => s.replace(/\(\s*\)/g, "").replace(/\s+/g, " ").replace(/^[\s•·\-–—*>|:]+|[\s•·\-–—*|:;,]+$/g, "").trim();

function headingOf(line: string): Section | null {
  const n = normText(line).replace(/[:.\s]+$/g, "").replace(/\s+/g, " ");
  if (n.length > 45) return null;
  for (const [section, re] of HEADINGS) if (re.test(n)) return section;
  return null;
}

/** "03/2023" → 2023-03; "mar 2023" → 2023-03; "2023" → 2023-01 (mês desconhecido). */
function parseDate(raw: string, isEnd = false): { y: number; m: number } | "now" | null {
  const s = normText(raw).replace(/\./g, "").trim();
  if (NOW_WORDS.test(s)) return "now";
  let m = s.match(/^(\d{1,2})\s*\/\s*(\d{4})$/);
  if (m) { const mm = +m[1]; return mm >= 1 && mm <= 12 ? { y: +m[2], m: mm } : null; }
  m = s.match(/^([a-z]{3,9})\s*(?:de\s*)?(?:\/\s*)?(\d{4})$/);
  // palavra que não é mês ("Ltda 2020"): vale só o ano
  if (m) { const mm = MONTHS[m[1]] ?? MONTHS[m[1].slice(0, 3)]; return { y: +m[2], m: mm ?? (isEnd ? 12 : 1) }; }
  m = s.match(/^(\d{4})$/);
  if (m) return { y: +m[1], m: isEnd ? 12 : 1 };
  return null;
}

const iso = (d: { y: number; m: number }) => `${d.y}-${String(d.m).padStart(2, "0")}-01`;

/** Divide "Cargo - Empresa" / "Empresa | Cargo" e decide qual lado é qual. */
function splitPair(line: string, aWords: RegExp, bWords: RegExp, byPreposition = true): [string, string] | null {
  // "Analista na Empresa X" separa pela preposição; "Técnico em Desenvolvimento" (curso) não
  const sep = byPreposition ? /\s+[-–—|]\s+|\s*\|\s*|,\s+|\s+(?:em|na|no)\s+(?=[A-ZÀ-Ú])/ : /\s+[-–—|]\s+|\s*\|\s*|,\s+/;
  const parts = line.split(sep).map(clean).filter(Boolean);
  if (parts.length < 2) return null;
  const [x, y] = [parts[0], parts.slice(1).join(" - ")];
  // o lado com palavra típica de cargo/curso é o primeiro elemento do par
  if (bWords.test(x) && !bWords.test(y)) return [y, x];
  if (aWords.test(y) && !aWords.test(x)) return [y, x];
  return [x, y];
}

function parseExperiences(lines: string[]): DraftExperience[] {
  const out: DraftExperience[] = [];
  const used = new Set<number>();
  const dateIdx = lines.map((l, i) => (RANGE.test(l) ? i : -1)).filter((i) => i >= 0);
  dateIdx.forEach((di, k) => {
    const range = lines[di].match(RANGE)!;
    const rest = clean(lines[di].replace(RANGE, "").replace(/[()]/g, ""));
    // título: na mesma linha da data ou na linha de cima (que pode ter cargo e empresa)
    let title = rest.length >= 4 ? rest : "";
    let titleIdx = di;
    if (!title && di > 0 && !used.has(di - 1)) { title = clean(lines[di - 1]); titleIdx = di - 1; }
    if (!title) return;
    // cargo e empresa em duas linhas: "Desenvolvedor" / "Empresa X" / "2020 - 2022"
    let pair = splitPair(title, ROLE_WORDS, COMPANY_WORDS);
    if (!pair && titleIdx > 0 && !used.has(titleIdx - 1) && !RANGE.test(lines[titleIdx - 1])) {
      const above = clean(lines[titleIdx - 1]);
      if (above.length <= 80) { pair = ROLE_WORDS.test(title) && !ROLE_WORDS.test(above) ? [title, above] : [above, title]; used.add(titleIdx - 1); }
    }
    if (!pair) return;
    const start = parseDate(range[1]);
    const end = parseDate(range[2], true);
    if (!start || start === "now") return;
    // descrição: linhas depois da data até o título da próxima experiência
    const next = dateIdx[k + 1];
    const stop = next === undefined ? lines.length : next - (RANGE.test(lines[next]) && clean(lines[next].replace(RANGE, "")).length >= 4 ? 0 : 1);
    const desc = lines.slice(di + 1, Math.max(di + 1, stop)).map(clean).filter(Boolean).join(" ");
    used.add(titleIdx); used.add(di);
    const [role, company] = pair;
    out.push({ role: cap(role).slice(0, 120), company: cap(company).slice(0, 120), description: desc ? desc.slice(0, 2000) : null,
      startDate: iso(start), endDate: end && end !== "now" ? iso(end) : null });
  });
  return out.slice(0, 10);
}

function parseEducations(lines: string[]): DraftEducation[] {
  const out: DraftEducation[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const range = line.match(RANGE);
    const year = line.match(SINGLE_YEAR);
    if (!range && !year) continue;
    let title = clean(line.replace(RANGE, "").replace(SINGLE_YEAR, "").replace(/\((cursando|conclu[ií]do|em andamento|trancado)\)/i, "").replace(/conclus[aã]o:?|previs[aã]o:?|in[ií]cio:?/gi, ""));
    if (title.length < 4 && i > 0) title = clean(lines[i - 1]);
    const pair = splitPair(title, COURSE_WORDS, SCHOOL_WORDS, false);
    if (!pair) continue;
    let startYear: number, endYear: number | null;
    if (range) {
      const s = parseDate(range[1]), e = parseDate(range[2], true);
      if (!s || s === "now") continue;
      startYear = s.y; endYear = e && e !== "now" ? e.y : null;
    } else {
      // só um ano: costuma ser a conclusão
      endYear = +year![1]; startYear = endYear;
    }
    const [course, institution] = pair;
    if (out.some((e) => normText(e.course) === normText(course))) continue;
    out.push({ course: cap(course).slice(0, 120), institution: cap(institution).slice(0, 120), startYear, endYear });
  }
  return out.slice(0, 10);
}

function parseSkills(lines: string[], text: string, known: string[]): string[] {
  const found = new Map<string, string>();
  const add = (s: string) => {
    const c = clean(s.replace(/\(.*?\)/g, ""));
    const words = c.split(" ").length;
    if (c.length < 1 || c.length > 40 || words > 4 || /\d{4}/.test(c)) return;
    const canon = known.find((k) => normText(k) === normText(c)) ?? cap(c);
    if (!found.has(normText(canon))) found.set(normText(canon), canon);
  };
  for (const l of lines) for (const piece of l.split(/[,;•·|]|\s\/\s|\s-\s/)) add(piece);
  // habilidades conhecidas citadas em qualquer parte do texto (ex.: "React" na experiência)
  const flat = ` ${normText(text).replace(/\.(?=\s|$)/g, " ").replace(/[^a-z0-9#+.]+/g, " ")} `;
  for (const k of known) {
    const n = normText(k).replace(/[^a-z0-9#+.]+/g, " ").trim();
    if (n.length >= 2 && flat.includes(` ${n} `) && !found.has(normText(k))) found.set(normText(k), k);
  }
  return [...found.values()].slice(0, 30);
}

function monthsBetween(a: string, b: string | null, now: Date) {
  const s = new Date(a), e = b ? new Date(b) : now;
  return Math.max(0, (e.getFullYear() - s.getFullYear()) * 12 + e.getMonth() - s.getMonth() + 1);
}

/**
 * Lê o texto de um currículo e devolve o que conseguiu reconhecer.
 * `knownSkills`: nomes de habilidades já usados na plataforma, para padronizar a escrita.
 */
export function parseResumeText(text: string, knownSkills: string[] = [], now = new Date()): ResumeDraft {
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const sections: Record<Section, string[]> = { header: [], objective: [], about: [], experience: [], education: [], skills: [], courses: [], languages: [], other: [] };
  let current: Section = "header";
  for (const line of lines) {
    const h = headingOf(line);
    if (h) { current = h; continue; }
    sections[current].push(line);
  }

  const header = sections.header;
  const linkedin = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([A-Za-z0-9_-]{3,100})/i);
  const loc = header.join(" \n ").match(new RegExp(String.raw`([A-ZÀ-Ú][A-Za-zÀ-ú.' ]{1,40}?)\s*[-/,–]\s*(${UF})\b`));
  // título: a segunda linha do cabeçalho, se não for contato. Só quando o texto tem cara de
  // currículo (alguma seção reconhecida, cidade/UF ou LinkedIn), para não pegar linha qualquer.
  const looksLikeResume = Object.entries(sections).some(([k, v]) => k !== "header" && v.length > 0) || !!loc || !!linkedin;
  const headline = !looksLikeResume ? undefined : header.slice(1, 3).find((l) => l.length >= 4 && l.length <= 100 && !/[@|]|\d{4,}|linkedin|\(\d{2}\)/i.test(l) && !(loc && l.includes(loc[0])));

  const experiences = parseExperiences(sections.experience);
  const educations = parseEducations([...sections.education, ...sections.courses]);
  const skills = parseSkills([...sections.skills, ...sections.languages], text, knownSkills);

  const statedYears = text.match(/(\d{1,2})\s*(?:\+\s*)?anos? de experi[eê]ncia/i);
  let yearsExperience: number | null = statedYears ? Math.min(60, +statedYears[1]) : null;
  if (yearsExperience === null && experiences.length) {
    const months = experiences.reduce((t, e) => t + monthsBetween(e.startDate, e.endDate, now), 0);
    yearsExperience = Math.min(60, Math.floor(months / 12));
  }

  const para = (a: string[]) => (a.length ? a.map(clean).filter(Boolean).join(" ").slice(0, 2000) : null);
  return {
    headline: headline ? clean(headline).slice(0, 120) : null,
    about: para(sections.about),
    objective: sections.objective.length ? para(sections.objective)!.slice(0, 500) : null,
    location: loc ? `${clean(loc[1])} - ${loc[2]}`.slice(0, 100) : null,
    linkedinUrl: linkedin ? `https://www.linkedin.com/in/${linkedin[1]}` : null,
    yearsExperience,
    skills,
    experiences,
    educations,
  };
}
