// Teste de fluxo ponta a ponta contra um servidor rodando (npm run dev ou npm start).
// Uso: BASE_URL=http://localhost:3000 node scripts/smoke-test.mjs
// Requer o seed aplicado (npm run db:seed). Cria contas novas a cada execução.

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
// Senhas das contas do seed. Localmente é a padrão; em produção vêm de SEED_PASSWORD e SEED_ADMIN_PASSWORD.
const DEMO_PASSWORD = process.env.SEED_PASSWORD ?? "Demo@12345";
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? DEMO_PASSWORD;
const createdUsers = []; // contas criadas pelo teste, desativadas no final
const run = Date.now().toString(36);
let passed = 0;
let failed = 0;

function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`PASSOU  ${name}`); }
  else { failed++; console.log(`FALHOU  ${name} ${detail}`); }
}

class Client {
  constructor(ip) { this.cookies = new Map(); this.ip = ip; }
  cookieHeader() { return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "); }
  store(res) {
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const [pair] = c.split(";");
      const i = pair.indexOf("=");
      this.cookies.set(pair.slice(0, i), pair.slice(i + 1));
    }
  }
  async req(method, path, body, extra = {}) {
    const headers = { cookie: this.cookieHeader(), "x-forwarded-for": this.ip, ...extra.headers };
    let payload;
    if (body !== undefined) {
      if (extra.form) { headers["content-type"] = "application/x-www-form-urlencoded"; payload = new URLSearchParams(body).toString(); }
      else { headers["content-type"] = "application/json"; payload = JSON.stringify(body); }
    }
    const res = await fetch(BASE + path, { method, headers, body: payload, redirect: "manual" });
    this.store(res);
    const text = await res.text();
    let json; try { json = JSON.parse(text); } catch { json = undefined; }
    return { status: res.status, json, location: res.headers.get("location"), text, headers: res.headers };
  }
  async login(email, password) {
    const csrf = await this.req("GET", "/api/auth/csrf");
    const r = await this.req("POST", "/api/auth/callback/credentials",
      { csrfToken: csrf.json.csrfToken, email, password, callbackUrl: BASE + "/" }, { form: true });
    const s = await this.req("GET", "/api/auth/session");
    return { redirect: r, session: s.json };
  }
}

const anon = new Client(`10.0.0.${Math.floor(Math.random() * 200)}`);

// 1. Cadastro
const candEmail = `cand-${run}@teste.local`;
const compEmail = `emp-${run}@teste.local`;
let r = await anon.req("POST", "/api/register", { acceptTerms: true, name: "Candidato Teste", email: candEmail, password: "Senha1234", role: "CANDIDATE" });
check("cadastro de candidato retorna 201", r.status === 201, JSON.stringify(r.json));
r = await anon.req("POST", "/api/register", { acceptTerms: true, name: "Empresa Teste", email: compEmail, password: "Senha1234", role: "COMPANY", companyName: `Empresa ${run}` });
check("cadastro de empresa retorna 201", r.status === 201, JSON.stringify(r.json));
r = await anon.req("POST", "/api/register", { acceptTerms: true, name: "Dup", email: candEmail, password: "Senha1234", role: "CANDIDATE" });
check("e-mail duplicado retorna 409", r.status === 409, `status ${r.status}`);
r = await anon.req("POST", "/api/register", { acceptTerms: true, name: "X", email: "invalido", password: "123", role: "CANDIDATE" });
check("cadastro inválido retorna 400 com campos", r.status === 400 && !!r.json?.fields, `status ${r.status}`);
r = await anon.req("POST", "/api/register", { acceptTerms: true, name: "Empresa sem nome", email: `x-${run}@teste.local`, password: "Senha1234", role: "COMPANY" });
check("empresa sem companyName retorna 400", r.status === 400, `status ${r.status}`);

// 2. Login
const cand = new Client("10.1.0.1");
const comp = new Client("10.1.0.2");
const other = new Client("10.1.0.3");
let l = await cand.login(candEmail, "Senha1234");
if (l.session?.user?.id) createdUsers.push(l.session.user.id);
check("login do candidato cria sessão com papel CANDIDATE", l.session?.user?.role === "CANDIDATE", JSON.stringify(l.session));
l = await comp.login(compEmail, "Senha1234");
if (l.session?.user?.id) createdUsers.push(l.session.user.id);
check("login da empresa cria sessão com papel COMPANY", l.session?.user?.role === "COMPANY", JSON.stringify(l.session));
l = await other.login("mares@demo.nautiwork.test", DEMO_PASSWORD);
check("login da empresa demo (seed) funciona", l.session?.user?.role === "COMPANY", JSON.stringify(l.session));
const bad = new Client("10.1.0.4");
l = await bad.login(candEmail, "senhaErrada1");
check("senha errada não cria sessão", !l.session?.user, JSON.stringify(l.session));

// 3. Criar vaga
const jobBody = {
  title: `Desenvolvedor(a) Next.js ${run}`,
  description: "Vaga de teste criada pelo smoke test para validar o fluxo completo da plataforma.",
  area: "Tecnologia", location: "Recife, PE", workMode: "REMOTE", contractType: "CLT",
  seniority: "JUNIOR", salaryMin: 4000, salaryMax: 6000, minYears: 1, skills: ["TypeScript", "React"],
};
r = await anon.req("POST", "/api/jobs", jobBody);
check("criar vaga sem login retorna 401", r.status === 401, `status ${r.status}`);
r = await cand.req("POST", "/api/jobs", jobBody);
check("candidato criando vaga retorna 403", r.status === 403, `status ${r.status}`);
r = await comp.req("POST", "/api/jobs", { ...jobBody, salaryMin: 9000, salaryMax: 1000 });
check("vaga com salário máximo < mínimo retorna 400", r.status === 400, `status ${r.status}`);
r = await comp.req("POST", "/api/jobs", { ...jobBody, salaryMin: undefined, salaryMax: undefined });
check("vaga sem faixa salarial retorna 400", r.status === 400, `status ${r.status}`);
r = await comp.req("POST", "/api/jobs", jobBody);
check("empresa cria vaga (201)", r.status === 201 && r.json?.id, JSON.stringify(r.json));
const jobId = r.json?.id;

// 4. Busca com filtros
r = await anon.req("GET", `/api/jobs?q=${encodeURIComponent(run)}`);
check("busca por texto encontra a vaga nova", r.json?.items?.some((j) => j.id === jobId), `total ${r.json?.total}`);
r = await anon.req("GET", `/api/jobs?q=${run}&workMode=REMOTE&contractType=CLT&location=recife&area=tecno&minSalary=5000&days=1`);
check("busca com todos os filtros compatíveis encontra a vaga", r.json?.items?.some((j) => j.id === jobId), `total ${r.json?.total}`);
r = await anon.req("GET", `/api/jobs?q=${run}&workMode=ONSITE`);
check("filtro de modalidade incompatível exclui a vaga", r.status === 200 && r.json?.total === 0, `total ${r.json?.total}`);
r = await anon.req("GET", `/api/jobs?q=${run}&minSalary=7000`);
check("filtro de salário acima do máximo exclui a vaga", r.json?.total === 0, `total ${r.json?.total}`);
r = await anon.req("GET", "/api/jobs?q=TypeScript");
check("busca por habilidade retorna resultados", r.json?.total > 0, `total ${r.json?.total}`);
r = await anon.req("GET", "/api/jobs?workMode=QUALQUER");
check("filtro inválido retorna 400", r.status === 400, `status ${r.status}`);

// 5. Candidatura
r = await cand.req("POST", "/api/applications", { jobId });
check("candidatura com perfil incompleto retorna 422", r.status === 422, `status ${r.status}`);
r = await cand.req("PUT", "/api/profile", {
  headline: "Dev front-end júnior", location: "Recife, PE", interestArea: "Tecnologia",
  workMode: "REMOTE", yearsExperience: 1, skills: ["TypeScript", "React", "CSS"],
});
check("candidato atualiza perfil", r.status === 200, JSON.stringify(r.json));
r = await cand.req("POST", "/api/applications", { jobId, coverNote: "Tenho interesse." });
check("candidatura criada (201) com compatibilidade calculada", r.status === 201 && typeof r.json?.compatibility === "number", JSON.stringify(r.json));
const appId = r.json?.id;
const candidateProfileId = r.json?.candidateId;
console.log(`        compatibilidade calculada: ${r.json?.compatibility}`);
r = await cand.req("POST", "/api/applications", { jobId });
check("candidatura duplicada retorna 409", r.status === 409, `status ${r.status}`);
r = await comp.req("POST", "/api/applications", { jobId });
check("empresa tentando se candidatar retorna 403", r.status === 403, `status ${r.status}`);

// 6. Status pela empresa
r = await comp.req("PATCH", `/api/applications/${appId}`, { status: "IN_REVIEW" });
check("empresa dona atualiza status para IN_REVIEW", r.status === 200 && r.json?.status === "IN_REVIEW", JSON.stringify(r.json));
r = await comp.req("PATCH", `/api/applications/${appId}`, { status: "INTERVIEW" });
check("empresa dona atualiza status para INTERVIEW", r.status === 200 && r.json?.status === "INTERVIEW", JSON.stringify(r.json));
r = await comp.req("PATCH", `/api/applications/${appId}`, { status: "WITHDRAWN" });
check("status não permitido à empresa retorna 400", r.status === 400, `status ${r.status}`);

// 6b. Validade da vaga e quem viu o currículo
r = await comp.req("POST", `/api/jobs/${jobId}/confirm`, {});
check("empresa confirma que ainda contrata (renova a validade)", r.status === 200 && r.json?.expiredAt === null, `status ${r.status}`);
r = await other.req("POST", `/api/jobs/${jobId}/confirm`, {});
check("outra empresa não renova a vaga (403)", r.status === 403, `status ${r.status}`);
r = await other.req("GET", `/company/candidates/${candidateProfileId}`);
check("outra empresa não abre o currículo de quem não se candidatou a ela", r.status === 404 || (r.text.includes("NEXT_HTTP_ERROR_FALLBACK;404") && !r.text.includes("Candidaturas nas suas vagas")), `status ${r.status}`);
r = await comp.req("GET", `/company/candidates/${candidateProfileId}`);
check("empresa abre o currículo completo do candidato", r.status === 200 && r.text.includes("Candidaturas nas suas vagas"), `status ${r.status}`);
r = await cand.req("GET", "/candidate/views");
check("candidato vê a empresa em Quem viu meu currículo", r.status === 200 && !r.text.includes("Nenhuma empresa abriu"), `status ${r.status}`);

// 7. Isolamento entre empresas
r = await other.req("PATCH", `/api/applications/${appId}`, { status: "REJECTED", reason: "OTHER" });
check("outra empresa mudando status da candidatura retorna 403", r.status === 403, `status ${r.status}`);
r = await other.req("PATCH", `/api/jobs/${jobId}`, { status: "PAUSED" });
check("outra empresa pausando a vaga retorna 403", r.status === 403, `status ${r.status}`);
r = await other.req("PATCH", `/api/jobs/${jobId}`, jobBody);
check("outra empresa editando a vaga retorna 403", r.status === 403, `status ${r.status}`);
r = await comp.req("PATCH", `/api/jobs/naoexiste`, { status: "PAUSED" });
check("vaga inexistente retorna 404", r.status === 404, `status ${r.status}`);

// 7b. Diferenciais: antigolpe, denúncia, recusa com motivo, provas, projetos, cotas, guia
r = await comp.req("POST", "/api/jobs", { ...jobBody, title: `Golpe ${run}`, description: "Pague a taxa de inscrição via Pix para garantir a vaga." });
check("vaga pedindo Pix é recusada (400 com campo)", r.status === 400 && !!r.json?.fields?.description, `status ${r.status}`);
r = await comp.req("POST", "/api/jobs", { ...jobBody, title: `Estágio ${run}`, contractType: "INTERNSHIP", seniority: "INTERN", minYears: 0, requirements: "3 anos de experiência" });
check("estágio pedindo anos de experiência é recusado", r.status === 400 && !!r.json?.fields?.requirements, `status ${r.status}`);
r = await comp.req("POST", `/api/jobs/${jobId}/report`, { reason: "SCAM" });
check("empresa não denuncia a própria vaga", r.status === 400, `status ${r.status}`);
r = await anon.req("POST", `/api/jobs/${jobId}/report`, { reason: "SCAM" });
check("denúncia sem login retorna 401", r.status === 401, `status ${r.status}`);
r = await cand.req("POST", `/api/jobs/${jobId}/report`, { reason: "WRONG_INFO", details: "teste do smoke" });
check("candidato denuncia a vaga", r.status === 201 && r.json?.count === 1, JSON.stringify(r.json));
r = await cand.req("POST", `/api/jobs/${jobId}/report`, { reason: "SCAM" });
check("denúncia repetida retorna 409", r.status === 409, `status ${r.status}`);
r = await comp.req("PATCH", `/api/applications/${appId}`, { status: "REJECTED" });
check("recusa sem motivo retorna 400", r.status === 400 && !!r.json?.fields?.reason, `status ${r.status}`);
r = await cand.req("POST", "/api/skill-checks", { skill: "excel" });
check("candidato começa prova sem receber as respostas", r.status === 201 && r.json?.questions?.length === 5 && !JSON.stringify(r.json).includes("answer"), `status ${r.status}`);
r = await comp.req("POST", "/api/skill-checks", { skill: "excel" });
check("empresa não faz prova (403)", r.status === 403, `status ${r.status}`);
r = await cand.req("POST", "/api/projects", { title: "Projeto do smoke", description: "Projeto criado pelo teste automático do site.", school: "Escola Teste", teacherName: "Professor Teste", teacherEmail: "professor@example.com" });
check("candidato cadastra projeto e recebe link", r.status === 201 && /\/validar-projeto\//.test(r.json?.link ?? ""), `status ${r.status}`);
r = await anon.req("GET", "/validar-projeto/token-que-nao-existe-1234567890");
check("link de projeto inválido mostra aviso", r.status === 200 && r.text.includes("Link sem validade"), `status ${r.status}`);
r = await comp.req("PUT", "/api/company/compliance", { cnpj: "11.222.333/0001-82", companySize: "MEDIUM", employees: 150 });
check("CNPJ com dígito errado retorna 400", r.status === 400 && !!r.json?.fields?.cnpj, `status ${r.status}`);
r = await comp.req("PUT", "/api/company/compliance", { companySize: "MEDIUM", employees: 150, apprentices: 1 });
check("empresa salva dados de cotas", r.status === 200, `status ${r.status}`);
r = await comp.req("GET", "/company/cotas");
check("página de cotas mostra a estimativa", r.status === 200 && r.text.includes("Estimativa das cotas"), `status ${r.status}`);
r = await cand.req("GET", "/candidate/provas");
check("página de provas responde 200", r.status === 200 && r.text.includes("Excel"), `status ${r.status}`);
r = await cand.req("PUT", "/api/profile/contact", { whatsapp: "11912345678", whatsappOptIn: true });
check("candidato salva WhatsApp com autorização", r.status === 200, `status ${r.status}`);
r = await anon.req("GET", "/primeiro-emprego");
check("guia do primeiro emprego responde 200", r.status === 200 && r.text.includes("Como reconhecer golpe"), `status ${r.status}`);
r = await anon.req("GET", "/jobs?aprendiz=1&pcd=1");
check("filtros de Jovem Aprendiz e PcD respondem 200", r.status === 200, `status ${r.status}`);

// 8. Barreiras de rota
r = await cand.req("GET", "/company/dashboard");
check("candidato em /company/dashboard é redirecionado", r.status >= 300 && r.status < 400 && !r.location?.includes("/company"), `status ${r.status} -> ${r.location}`);
r = await cand.req("GET", "/admin/users");
check("candidato em /admin/users é redirecionado", r.status >= 300 && r.status < 400, `status ${r.status} -> ${r.location}`);
r = await anon.req("GET", "/candidate/dashboard");
check("anônimo em /candidate/dashboard vai para /login", r.status >= 300 && r.location?.includes("/login"), `status ${r.status} -> ${r.location}`);
r = await cand.req("GET", "/candidate/dashboard");
check("candidato acessa o próprio painel (200)", r.status === 200, `status ${r.status}`);
r = await comp.req("GET", "/company/dashboard");
check("empresa acessa o próprio painel (200)", r.status === 200, `status ${r.status}`);
r = await cand.req("PATCH", "/api/admin/users/qualquer", { active: false });
check("candidato chamando API de admin retorna 403", r.status === 403, `status ${r.status}`);

// 9. Encerramento e retirada
r = await cand.req("DELETE", `/api/applications/${appId}`);
check("candidato retira a candidatura", r.status === 200 && r.json?.status === "WITHDRAWN", JSON.stringify(r.json));
r = await comp.req("PATCH", `/api/applications/${appId}`, { status: "APPROVED" });
check("empresa não altera candidatura retirada (409)", r.status === 409, `status ${r.status}`);
r = await comp.req("PATCH", `/api/jobs/${jobId}`, { status: "CLOSED" });
check("empresa encerra a vaga", r.status === 200 && r.json?.status === "CLOSED", JSON.stringify(r.json));
r = await anon.req("GET", `/api/jobs?q=${run}`);
check("vaga encerrada some da busca pública", r.json?.total === 0, `total ${r.json?.total}`);

// 10. Páginas públicas
for (const p of ["/", "/jobs", "/companies", "/mercado", "/mercado?area=enfermagem", "/about", "/login", "/register", `/jobs/${jobId}`]) {
  r = await anon.req("GET", p);
  check(`página pública ${p} responde 200`, r.status === 200, `status ${r.status}`);
}

// 10a. QR code do site
r = await anon.req("GET", "/qr");
check("página do QR code responde 200", r.status === 200 && r.text.includes("Baixar SVG"), `status ${r.status}`);
r = await anon.req("GET", "/qr/nautiwork.svg");
check("QR code em SVG", r.status === 200 && r.text.includes("<svg"), `status ${r.status}`);
r = await anon.req("GET", "/qr/nautiwork.png");
check("QR code em PNG", r.status === 200, `status ${r.status}`);

// 10b. Análise de perfil (sem conta) e filtro por área de mercado
r = await anon.req("POST", "/api/match", { skills: [], interestArea: "" });
check("análise sem habilidades nem área retorna 400", r.status === 400, `status ${r.status}`);
r = await anon.req("POST", "/api/match", { skills: ["React", "TypeScript"], interestArea: "", workMode: "REMOTE", location: "", yearsExperience: 1 });
check("análise de perfil responde com áreas e vagas", r.status === 200 && Array.isArray(r.json?.areas) && r.json.areas.length > 0 && Array.isArray(r.json?.jobs), `status ${r.status}`);
check("análise traz a renda média e o salário oficial da área", r.json && "income" in r.json && typeof r.json.areas?.[0]?.salary?.average === "number");
r = await anon.req("GET", "/mercado?area=ti");
check("mercado mostra a renda média de cada área", r.status === 200 && r.text?.includes("Salário médio oficial"));
r = await anon.req("POST", "/api/profile/resume/read", {});
check("leitura de currículo exige login", r.status === 401 || r.status === 403, `status ${r.status}`);
r = await anon.req("POST", "/api/profile/resume/apply", { skills: ["X"] });
check("gravar a leitura do currículo exige login", r.status === 401 || r.status === 403, `status ${r.status}`);
r = await cand.req("POST", "/api/profile/resume/apply", { linkedinUrl: "https://evil.example/x" });
check("leitura do currículo recusa LinkedIn inválido", r.status === 400, `status ${r.status}`);
r = await anon.req("GET", `/app-login/google?redirect=${encodeURIComponent("https://golpe.example")}&ch=${"a".repeat(43)}`);
check("login do Google no app recusa voltar para site estranho", r.status === 400, `status ${r.status}`);
r = await anon.req("POST", "/api/mobile/session/google", { code: "x".repeat(30), verifier: "b".repeat(43) });
check("código falso do Google no app não vira token", r.status === 401, `status ${r.status}`);
r = await anon.req("GET", "/");
check("slogan na página inicial", r.status === 200 && r.text?.includes("Sua carreira em um oceano de ") && r.text?.includes("possibilidades."));
check("arte da marca no topo do início", r.text?.includes("/brand/nautiwork-banner-1440.webp") && r.text?.includes('alt="Nautiwork. Sua carreira em um oceano de possibilidades."'));
r = await fetch(`${BASE}/brand/nautiwork-banner-720.webp`);
check("arte da marca servida em WebP", r.status === 200 && (r.headers.get("content-type") ?? "").includes("image/webp"));
r = await anon.req("GET", "/login");
check("slogan nas telas de acesso", r.status === 200 && r.text?.includes("Sua carreira em um oceano de "));
r = await anon.req("GET", "/api/mobile/manual");
check("slogan no manual do app", r.status === 200 && r.json?.slogan === "Sua carreira em um oceano de possibilidades.");
r = await fetch(`${BASE}/api/mobile/manual`, { method: "OPTIONS", headers: { Origin: "http://localhost:8081", "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "authorization" } });
check("pré-checagem de CORS do manual do app responde 204", r.status === 204 && r.headers.get("access-control-allow-origin") === "*", `status ${r.status}`);
r = await anon.req("GET", "/manual");
check("Manual Nautiwork abre sem login", r.status === 200 && r.text?.includes("Manual Nautiwork") && r.text?.includes("/manual-nautiwork.pdf"));
r = await fetch(`${BASE}/manual-nautiwork.pdf`);
check("PDF do manual é servido", r.status === 200 && (r.headers.get("content-type") ?? "").includes("pdf"), `status ${r.status}`);
r = await anon.req("GET", "/api/mobile/manual");
check("manual do app traz as seções de uso", r.status === 200 && r.json?.sections?.length >= 8 && r.json.sections.every((x) => x.blocks?.length));
r = await anon.req("GET", "/jobs?mercado=ti");
check("filtro por área de mercado em /jobs responde 200", r.status === 200, `status ${r.status}`);

// 11. Prioridade 2: currículo, perfil da empresa, imagens, notificações e páginas novas
r = await cand.req("POST", "/api/profile/educations", { institution: "UFPE", course: "Sistemas de Informação", startYear: 2021, endYear: "" });
check("candidato adiciona formação (201)", r.status === 201 && r.json?.endYear === null, JSON.stringify(r.json));
const eduId = r.json?.id;
r = await cand.req("POST", "/api/profile/educations", { institution: "UFPE", course: "SI", startYear: 2022, endYear: 2020 });
check("formação com conclusão antes do início retorna 400", r.status === 400, `status ${r.status}`);
r = await cand.req("PATCH", `/api/profile/educations/${eduId}`, { institution: "UFPE", course: "Sistemas de Informação", startYear: 2021, endYear: 2025 });
check("candidato edita a formação", r.status === 200 && r.json?.endYear === 2025, JSON.stringify(r.json));
r = await cand.req("POST", "/api/profile/experiences", { company: "Loja Centro", role: "Estagiária", startDate: "2023-02-01", endDate: "", description: "Atendimento" });
check("candidato adiciona experiência (201)", r.status === 201, JSON.stringify(r.json));
const expId = r.json?.id;
r = await comp.req("DELETE", `/api/profile/experiences/${expId}`);
check("empresa chamando API de currículo retorna 403", r.status === 403, `status ${r.status}`);

const cand2 = new Client("10.1.0.5");
const cand2Email = `cand2-${run}@teste.local`;
// IP diferente: o cadastro aceita 5 tentativas por IP a cada 10 minutos.
await new Client("10.2.0.1").req("POST", "/api/register", { acceptTerms: true, name: "Outra Pessoa", email: cand2Email, password: "Senha1234", role: "CANDIDATE" });
const l3 = await cand2.login(cand2Email, "Senha1234");
if (l3.session?.user?.id) createdUsers.push(l3.session.user.id);
r = await cand2.req("DELETE", `/api/profile/educations/${eduId}`);
check("outro candidato apagando formação alheia retorna 404", r.status === 404, `status ${r.status}`);
r = await cand.req("DELETE", `/api/profile/educations/${eduId}`);
check("candidato apaga a própria formação", r.status === 200, `status ${r.status}`);

r = await comp.req("PUT", "/api/company/profile", { name: `Empresa ${run} Ltda`, description: "Empresa de teste.", industry: "Tecnologia", website: "https://exemplo.com.br", location: "Recife, PE" });
check("empresa atualiza o próprio perfil", r.status === 200 && r.json?.website === "https://exemplo.com.br", JSON.stringify(r.json));
r = await comp.req("PUT", "/api/company/profile", { name: `Empresa ${run}`, website: "javascript:alert(1)" });
check("site com esquema inválido retorna 400", r.status === 400, `status ${r.status}`);
r = await cand.req("PUT", "/api/company/profile", { name: "Invasão" });
check("candidato editando perfil de empresa retorna 403", r.status === 403, `status ${r.status}`);

// PNG 1x1 real
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
async function upload(client, bytes, type, name) {
  const fd = new FormData();
  fd.append("file", new Blob([bytes], { type }), name);
  const res = await fetch(BASE + "/api/account/image", { method: "POST", body: fd, headers: { cookie: client.cookieHeader() } });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}
r = await upload(cand, png, "image/png", "foto.png");
check("candidato envia foto PNG (201)", r.status === 201 && r.json?.mimeType === "image/png", JSON.stringify(r.json));
r = await upload(cand, Buffer.from("<svg onload=alert(1)>"), "image/png", "falso.png");
check("arquivo disfarçado de PNG retorna 415", r.status === 415, `status ${r.status}`);
r = await upload(cand, Buffer.alloc(1024 * 1024 + 10, 0xff), "image/jpeg", "grande.jpg");
check("imagem acima de 1 MB retorna 413", r.status === 413, `status ${r.status}`);
r = await upload(comp, png, "image/png", "logo.png");
check("empresa envia logotipo", r.status === 201, `status ${r.status}`);

const candId = (await cand.req("GET", "/api/auth/session")).json?.user?.id;
const compId = (await comp.req("GET", "/api/auth/session")).json?.user?.id;
r = await anon.req("GET", `/api/images/${compId}`);
check("logotipo da empresa é público", r.status === 200, `status ${r.status}`);
r = await anon.req("GET", `/api/images/${candId}`);
check("foto do candidato não é pública (404)", r.status === 404, `status ${r.status}`);
r = await cand.req("GET", `/api/images/${candId}`);
check("candidato vê a própria foto", r.status === 200, `status ${r.status}`);
r = await comp.req("GET", `/api/images/${candId}`);
check("empresa que recebeu candidatura vê a foto", r.status === 200, `status ${r.status}`);
r = await other.req("GET", `/api/images/${candId}`);
check("empresa sem candidatura dele não vê a foto (404)", r.status === 404, `status ${r.status}`);

r = await cand.req("PATCH", "/api/notifications", { all: true });
check("candidato marca todas as notificações como lidas", r.status === 200 && r.json?.updated > 0, JSON.stringify(r.json));
r = await cand.req("PATCH", "/api/notifications", {});
check("marcar notificações sem ids/all retorna 400", r.status === 400, `status ${r.status}`);
r = await cand.req("PUT", "/api/account/password", { currentPassword: "errada999", newPassword: "Nova12345" });
check("troca de senha com senha atual errada retorna 400", r.status === 400, `status ${r.status}`);
r = await cand.req("PATCH", "/api/account", { name: "Candidato Renomeado" });
check("candidato altera o próprio nome", r.status === 200 && r.json?.name === "Candidato Renomeado", JSON.stringify(r.json));

const admin = new Client("10.1.0.6");
await admin.login("admin@demo.nautiwork.test", ADMIN_PASSWORD);
const pages = [
  [cand, ["/candidate/dashboard", "/candidate/profile", "/candidate/resume", "/candidate/applications", "/candidate/saved-jobs", "/candidate/settings"]],
  [comp, ["/company/dashboard", "/company/profile", "/company/jobs", "/company/jobs/new", "/company/applications", "/company/candidates", "/company/candidates?q=TypeScript"]],
  [admin, ["/admin/dashboard", "/admin/users", "/admin/companies", "/admin/jobs"]],
];
for (const [client, list] of pages) for (const p of list) {
  r = await client.req("GET", p);
  check(`página ${p} responde 200 para o papel certo`, r.status === 200, `status ${r.status}`);
}
r = await comp.req("GET", "/company/candidates");
check("lista de candidatos da empresa mostra quem se candidatou", r.text.includes("Candidato Renomeado"), "nome não encontrado");
r = await other.req("GET", "/company/candidates");
check("outra empresa não vê esse candidato", !r.text.includes("Candidato Renomeado"), "nome vazou");
r = await cand.req("GET", "/company/candidates");
check("candidato em /company/candidates é redirecionado", r.status >= 300 && r.status < 400, `status ${r.status}`);
r = await comp.req("GET", "/admin/companies");
check("empresa em /admin/companies é redirecionada", r.status >= 300 && r.status < 400, `status ${r.status}`);

// 12. E-mail: confirmação e redefinição de senha. Precisa do servidor com MAIL_DEV_OUTBOX
// apontando para o mesmo arquivo informado aqui (o servidor grava os e-mails nele).
const OUTBOX = process.env.MAIL_DEV_OUTBOX;
if (!OUTBOX) {
  console.log("PULADO  fluxos de e-mail (defina MAIL_DEV_OUTBOX no servidor e neste comando)");
} else {
  const { readFileSync } = await import("node:fs");
  const mailsTo = (to) => { try { return readFileSync(OUTBOX, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((m) => m.to === to); } catch { return []; } };
  const tokenOf = (m) => /token=([A-Za-z0-9_-]+)/.exec(m?.text ?? "")?.[1];

  const mailUser = new Client("10.3.0.1");
  const mailEmail = `mail-${run}@teste.local`;
  r = await mailUser.req("POST", "/api/register", { acceptTerms: true, name: "Pessoa E-mail", email: mailEmail, password: "Senha1234", role: "CANDIDATE" });
  check("cadastro envia e-mail de confirmação", r.status === 201 && mailsTo(mailEmail).length === 1, `status ${r.status}, e-mails ${mailsTo(mailEmail).length}`);
  const lm = await mailUser.login(mailEmail, "Senha1234");
  if (lm.session?.user?.id) createdUsers.push(lm.session.user.id);
  r = await mailUser.req("GET", "/candidate/dashboard");
  check("painel mostra aviso de e-mail não confirmado", r.text.includes("Confirme seu e-mail"), "aviso ausente");
  r = await mailUser.req("GET", `/verify-email?token=${tokenOf(mailsTo(mailEmail)[0])}`);
  check("abrir o link de confirmação não consome o token sozinho", r.status === 200, `status ${r.status}`);
  r = await anon.req("POST", "/api/email/verify", { token: tokenOf(mailsTo(mailEmail)[0]) });
  check("confirmar e-mail pelo link (200)", r.status === 200, JSON.stringify(r.json));
  r = await anon.req("POST", "/api/email/verify", { token: tokenOf(mailsTo(mailEmail)[0]) });
  check("link de confirmação usado de novo retorna 400", r.status === 400, `status ${r.status}`);
  r = await mailUser.req("GET", "/candidate/dashboard");
  check("aviso some depois da confirmação", r.status === 200 && !r.text.includes("Confirme seu e-mail"), `status ${r.status}`);

  const fp = new Client("10.3.0.2");
  r = await fp.req("POST", "/api/password/forgot", { email: "nao-existe@teste.local" });
  const generic = r.json?.message;
  check("esqueci a senha com e-mail inexistente responde 200", r.status === 200, `status ${r.status}`);
  r = await fp.req("POST", "/api/password/forgot", { email: mailEmail });
  check("esqueci a senha com e-mail real dá a mesma resposta", r.status === 200 && r.json?.message === generic, JSON.stringify(r.json));
  const resetMail = mailsTo(mailEmail).find((m) => m.subject.includes("Redefinição"));
  check("link de redefinição usa APP_URL", !!resetMail && resetMail.text.includes(`${BASE}/reset-password?token=`), resetMail?.text?.slice(0, 120));
  r = await fp.req("POST", "/api/password/reset", { token: tokenOf(resetMail), newPassword: "curta" });
  check("nova senha fraca retorna 400", r.status === 400, `status ${r.status}`);
  r = await fp.req("POST", "/api/password/reset", { token: tokenOf(resetMail), newPassword: "Redefinida123" });
  check("redefinição de senha pelo link (200)", r.status === 200, JSON.stringify(r.json));
  r = await mailUser.req("PUT", "/api/profile", { headline: "x", skills: [] });
  check("sessão aberta antes da redefinição deixa de valer (401)", r.status === 401, `status ${r.status}`);
  r = await mailUser.req("GET", "/candidate/dashboard");
  // Com streaming (loading.tsx), o Next redireciona com <meta refresh> em vez de 307; o importante é ir
  // para /login sem enviar nenhum dado do painel.
  const toLogin = (r.status >= 300 && r.status < 400 && r.location?.includes("/login")) || /http-equiv="refresh" content="[^"]*url=\/login/.test(r.text);
  check("página com sessão antiga manda para o login sem mostrar dados", toLogin && !r.text.includes("Perfil preenchido"), `status ${r.status}`);
  let l2 = await new Client("10.3.0.3").login(mailEmail, "Senha1234");
  check("senha antiga não entra mais", !l2.session?.user, JSON.stringify(l2.session));
  const fresh = new Client("10.3.0.4");
  l2 = await fresh.login(mailEmail, "Redefinida123");
  check("senha nova entra", l2.session?.user?.role === "CANDIDATE", JSON.stringify(l2.session));
  r = await fp.req("POST", "/api/password/reset", { token: tokenOf(resetMail), newPassword: "Outra12345" });
  check("link de redefinição usado de novo retorna 400", r.status === 400, `status ${r.status}`);

  r = await fresh.req("PUT", "/api/account/password", { currentPassword: "Redefinida123", newPassword: "TrocadaLogado1" });
  check("troca de senha logado (200)", r.status === 200, JSON.stringify(r.json));
  r = await fresh.req("PUT", "/api/profile", { headline: "x", skills: [] });
  check("troca de senha encerra a sessão atual (401)", r.status === 401, `status ${r.status}`);
  r = await fresh.req("GET", "/api/me");
  check("sessão encerrada não aparece como logada (/api/me)", r.status === 200 && r.json?.user === null, JSON.stringify(r.json));
}

// 13. Suporte, preferências e menu da conta
{
  const sup = new Client("10.4.0.1");
  const supEmail = `sup-${run}@teste.local`;
  await new Client("10.4.0.2").req("POST", "/api/register", { acceptTerms: true, name: "Pessoa Suporte", email: supEmail, password: "Senha1234", role: "CANDIDATE" });
  const ls = await sup.login(supEmail, "Senha1234");
  if (ls.session?.user?.id) createdUsers.push(ls.session.user.id);
  r = await anon.req("POST", "/api/support", { subject: "Teste anônimo", category: "OTHER", message: "Não deveria passar." });
  check("abrir pedido de suporte sem login retorna 401", r.status === 401, `status ${r.status}`);
  r = await sup.req("POST", "/api/support", { subject: "oi", category: "X", message: "curta" });
  check("pedido de suporte inválido retorna 400", r.status === 400, `status ${r.status}`);
  r = await sup.req("POST", "/api/support", { subject: `Teste de suporte ${run}`, category: "BUG", message: "Mensagem de teste criada pelo smoke test." });
  check("candidato abre pedido de suporte (201)", r.status === 201 && r.json?.id, JSON.stringify(r.json));
  const tid = r.json?.id;
  r = await other.req("POST", `/api/support/${tid}/messages`, { body: "intrometido" });
  check("outra conta respondendo pedido alheio retorna 404", r.status === 404, `status ${r.status}`);
  r = await other.req("GET", `/support/${tid}`);
  check("outra conta abrindo a página do pedido não vê o conteúdo", !r.text.includes(`Teste de suporte ${run}`), `status ${r.status}`);
  r = await admin.req("POST", `/api/support/${tid}/messages`, { body: "Resposta da equipe pelo smoke test." });
  check("admin responde ao pedido (201)", r.status === 201, `status ${r.status}`);
  r = await sup.req("GET", `/support/${tid}`);
  check("dono vê a resposta da equipe na conversa", r.status === 200 && r.text.includes("Resposta da equipe pelo smoke test.") && r.text.includes("Respondido"), `status ${r.status}`);
  r = await sup.req("PATCH", `/api/support/${tid}`, { status: "OPEN" });
  check("dono não pode marcar o próprio pedido como aberto pelo status (403)", r.status === 403, `status ${r.status}`);
  r = await sup.req("PATCH", `/api/support/${tid}`, { status: "CLOSED" });
  check("dono encerra o próprio pedido", r.status === 200 && r.json?.status === "CLOSED", JSON.stringify(r.json));
  r = await admin.req("GET", "/admin/support?status=CLOSED");
  check("pedido encerrado aparece na fila do admin", r.text.includes(`Teste de suporte ${run}`), `status ${r.status}`);
  r = await sup.req("GET", "/admin/support");
  check("candidato na fila do admin é redirecionado", r.status >= 300 && r.status < 400 || /url=\/(login)?["']?/.test(r.text) && !r.text.includes(`Teste de suporte ${run}`), `status ${r.status}`);
  r = await sup.req("PATCH", "/api/account/preferences", { emailNotifications: false });
  check("salvar preferência de e-mail", r.status === 200 && r.json?.emailNotifications === false, JSON.stringify(r.json));
  r = await sup.req("PATCH", "/api/account/preferences", { emailNotifications: "talvez" });
  check("preferência inválida retorna 400", r.status === 400, `status ${r.status}`);
  // o menu da conta é montado no navegador a partir de /api/me
  r = await sup.req("GET", "/api/me");
  check("/api/me traz a conta de quem está logado", r.status === 200 && !!r.json?.user?.id && r.json.user.role === "CANDIDATE" && !("passwordHash" in r.json.user), JSON.stringify(r.json));
  check("/api/me não é guardado em cache", /no-store/.test(r.headers.get("cache-control") ?? ""), r.headers.get("cache-control") ?? "sem cabeçalho");
  r = await sup.req("GET", "/api/notifications");
  check("sino lista as notificações com link", r.status === 200 && Array.isArray(r.json?.items) && r.json.items.every((n) => "link" in n), `status ${r.status}`);
  r = await anon.req("GET", "/api/notifications");
  check("sino sem login retorna 401", r.status === 401, `status ${r.status}`);
  r = await anon.req("GET", "/api/me");
  check("/api/me para visitante não traz conta", r.status === 200 && r.json?.user === null && r.json?.mode === null, JSON.stringify(r.json));
  for (const p of ["/support", "/support/new"]) { r = await sup.req("GET", p); check(`página ${p} responde 200 para quem está logado`, r.status === 200, `status ${r.status}`); }
  r = await anon.req("GET", "/support");
  check("visitante em /support vai para o login", (r.status >= 300 && r.status < 400) || /url=\/login/.test(r.text), `status ${r.status}`);
}

// 14. LGPD: aceite dos termos, páginas legais, exportação e exclusão da conta
{
  for (const p of ["/privacidade", "/termos"]) { r = await anon.req("GET", p); check(`página ${p} responde 200`, r.status === 200, `status ${r.status}`); }
  r = await anon.req("GET", "/register");
  check("cadastro mostra o aceite com links para termos e privacidade", r.text.includes('href="/termos"') && r.text.includes('href="/privacidade"'), "links ausentes");
  r = await new Client("10.5.0.9").req("POST", "/api/register", { name: "Sem Aceite", email: `semaceite-${run}@teste.local`, password: "Senha1234", role: "CANDIDATE" });
  check("cadastro sem aceite dos termos retorna 400", r.status === 400 && !!r.json?.fields?.acceptTerms, `status ${r.status}`);

  const lg = new Client("10.5.0.1");
  const lgEmail = `lgpd-${run}@teste.local`;
  await new Client("10.5.0.2").req("POST", "/api/register", { acceptTerms: true, name: "Pessoa LGPD", email: lgEmail, password: "Senha1234", role: "CANDIDATE" });
  await lg.login(lgEmail, "Senha1234");
  r = await anon.req("GET", "/api/account/export");
  check("visitante não exporta dados (401)", r.status === 401, `status ${r.status}`);
  r = await lg.req("GET", "/api/account/export");
  check("exportação baixa um JSON com o e-mail e o aceite dos termos", r.status === 200 && r.json?.conta?.email === lgEmail && !!r.json?.conta?.termsAcceptedAt, `status ${r.status}`);
  check("exportação não inclui hash de senha", !r.text.includes("passwordHash"), "vazou passwordHash");
  r = await lg.req("DELETE", "/api/account", { password: "errada123", confirm: "EXCLUIR" });
  check("exclusão com senha errada retorna 400", r.status === 400, `status ${r.status}`);
  r = await lg.req("DELETE", "/api/account", { password: "Senha1234", confirm: "talvez" });
  check("exclusão sem a palavra EXCLUIR retorna 400", r.status === 400, `status ${r.status}`);
  r = await lg.req("DELETE", "/api/account", { password: "Senha1234", confirm: "EXCLUIR" });
  check("exclusão confirmada retorna 200", r.status === 200, JSON.stringify(r.json));
  r = await lg.req("GET", "/api/auth/session");
  check("sessão da conta excluída deixa de valer", !r.json?.user || (await lg.req("GET", "/api/account/export")).status === 401, "sessão ainda ativa");
  const again = await new Client("10.5.0.3").login(lgEmail, "Senha1234");
  check("conta excluída não consegue entrar de novo", !again.session?.user, "login funcionou");
}

// 15. Modo de visualização do admin: ver como visitante/candidato/empresa com a própria conta; some no login
{
  const va = new Client("10.6.0.1");
  const vs = await va.login("admin@demo.nautiwork.test", ADMIN_PASSWORD);
  if (!vs.session?.user) console.log("  (modo de visualização pulado: conta admin de demonstração indisponível)");
  else {
    r = await va.req("POST", "/api/admin/view", { mode: "candidate" });
    check("admin liga a visão de candidato", r.status === 200 && r.json?.redirect === "/candidate/dashboard", `status ${r.status}`);
    r = await va.req("GET", "/candidate/dashboard");
    const me = await va.req("GET", "/api/me");
    check("na visão de candidato, o painel do candidato abre com a conta do próprio admin", r.status === 200 && me.json?.mode === "candidate" && me.json?.user?.role === "CANDIDATE" && me.json?.user?.email === "admin@demo.nautiwork.test", `status ${r.status} ${JSON.stringify(me.json)}`);
    r = await va.req("GET", "/admin/dashboard");
    // o redirecionamento pode vir como 3xx ou como meta refresh (página em streaming)
    check("na visão de candidato, o painel do admin não abre", (r.status >= 300 && r.status < 400) || (r.text.includes('http-equiv="refresh"') && !r.text.includes("Painel administrativo")), `status ${r.status}`);
    r = await va.req("POST", "/api/saved-jobs", { jobId });
    check("na visão de candidato, o admin salva vaga no próprio perfil", r.status === 200 || r.status === 201, `status ${r.status} ${JSON.stringify(r.json)}`);
    r = await va.req("PATCH", `/api/admin/users/${(await va.req("GET", "/api/me")).json?.user?.id}`, { active: false });
    check("na visão de candidato, as APIs de admin ficam fechadas", r.status === 403, `status ${r.status}`);
    r = await va.req("POST", "/api/admin/view", { mode: "visitor" });
    r = await va.req("GET", "/api/me");
    check("na visão de visitante, o site trata o admin como visitante", r.json?.mode === "visitor" && r.json?.user === null, JSON.stringify(r.json));
    r = await va.req("POST", "/api/admin/view", { mode: "admin" });
    r = await va.req("GET", "/admin/dashboard");
    check("voltar ao modo admin reabre o painel do admin", r.status === 200 && !r.text.includes("Vendo o site como"), `status ${r.status}`);
    await va.req("POST", "/api/admin/view", { mode: "company" });
    await va.login("admin@demo.nautiwork.test", ADMIN_PASSWORD);
    r = await va.req("GET", "/admin/dashboard");
    check("novo login sempre volta ao modo admin", r.status === 200 && !r.text.includes("Vendo o site como"), `status ${r.status}`);
  }
  const intruder = new Client("10.6.0.2");
  await intruder.login("ana@demo.nautiwork.test", DEMO_PASSWORD);
  r = await intruder.req("POST", "/api/admin/view", { mode: "company" });
  check("quem não é admin não liga o modo de visualização (403)", r.status === 403, `status ${r.status}`);
  intruder.cookies.set("nw_view", "company");
  r = await intruder.req("GET", "/company/dashboard");
  check("cookie forjado por não admin é ignorado", r.status >= 300 && r.status < 400, `status ${r.status}`);
}

// 16. Páginas públicas em cache: a segunda visita (vinda do cache) precisa renderizar igual à primeira
{
  for (const path of ["/", "/jobs", "/companies"]) {
    for (const round of ["primeira", "segunda"]) {
      r = await anon.req("GET", path);
      const broken = r.text.includes("Algo deu errado") || r.text.includes("O Nautiwork teve um problema");
      check(`${path} (${round} visita, cache) renderiza sem erro`, r.status === 200 && !broken, `status ${r.status}`);
    }
  }
  r = await anon.req("GET", "/jobs");
  check("cartões de vaga mostram há quanto tempo foram publicadas", /<time[^>]*dateTime=/i.test(r.text), "sem <time>");
}

// 17. Temas: variáveis de todas as paletas e o script que aplica a escolha antes da pintura
{
  r = await anon.req("GET", "/");
  check("página traz as variáveis de cor dos temas", r.text.includes("--c-tide:") && r.text.includes('[data-palette="anemona"][data-mode="light"]'), "sem CSS de temas");
  check("página traz o script que aplica o tema salvo", r.text.includes("nw-theme") && r.text.includes("prefers-color-scheme"), "sem script de tema");
  check("botão de aparência aparece no topo", r.text.includes("Aparência: tema e modo claro ou escuro"), "sem botão");
  check("script de início sabe montar o tema personalizado", r.text.includes("nw-custom"), "sem suporte a tema personalizado");
  r = await anon.req("GET", "/aparencia");
  check("página Aparência abre com a tabela do tema personalizado", r.status === 200 && r.text.includes("Criar meu tema"), `status ${r.status}`);
  r = await anon.req("GET", "/login");
  check("botão de aparência aparece na tela de login", r.text.includes("Aparência: tema e modo claro ou escuro"), "sem botão no login");
}

// 17b. App instalável
r = await anon.req("GET", "/manifest.webmanifest");
check("manifesto do app traz nome, ícones e tela cheia", r.status === 200 && r.json?.short_name === "Nautiwork" && r.json?.display === "standalone" && r.json?.icons?.some((i) => i.purpose === "maskable"), `status ${r.status}`);
r = await anon.req("GET", "/sw.js");
check("service worker é servido", r.status === 200 && r.text.includes("nw-v2") && r.text.includes("atualizar"), `status ${r.status}`);
r = await anon.req("GET", "/splash/splash-1179x2556.png");
check("tela de abertura do iPhone existe", r.status === 200, `status ${r.status}`);
r = await anon.req("GET", "/jobs");
check("barra de abas do celular aparece", r.text.includes('aria-label="Atalhos do app"'), "sem barra de abas");
r = await anon.req("GET", "/icons/maskable-512.png");
check("ícone do app existe", r.status === 200, `status ${r.status}`);
for (const page of ["/app", "/offline"]) {
  r = await anon.req("GET", page);
  check(`página ${page} responde 200`, r.status === 200, `status ${r.status}`);
}

// 17c. App de celular (loja): login por token e API /api/mobile
{
  const app = new Client(`10.8.${Math.floor(Math.random() * 200)}.1`);
  r = await app.req("POST", "/api/mobile/session", { email: candEmail, password: "senhaErrada1" });
  check("app recusa senha errada", r.status === 401, `status ${r.status}`);
  r = await app.req("POST", "/api/mobile/session", { email: candEmail, password: "Senha1234" });
  const token = r.json?.token;
  check("app entra e recebe token", r.status === 200 && typeof token === "string" && !r.headers.get("set-cookie"), `status ${r.status}`);
  const auth = { headers: { authorization: `Bearer ${token}` } };
  r = await app.req("GET", "/api/mobile/me", undefined, auth);
  check("app lê a conta com o token", r.status === 200 && r.json?.email === candEmail && r.json?.role === "CANDIDATE", `status ${r.status}`);
  r = await app.req("GET", "/api/mobile/me", undefined, { headers: { authorization: "Bearer xyz.abc.def" } });
  check("app recusa token inválido", r.status === 401, `status ${r.status}`);
  r = await app.req("GET", "/api/mobile/jobs?q=", undefined, auth);
  const first = r.json?.items?.[0];
  check("app lista vagas com rótulos", r.status === 200 && first && typeof first.workMode === "string" && "saved" in first && first.company?.initials, `status ${r.status}`);
  check("API do app libera CORS", r.headers.get("access-control-allow-origin") === "*", "sem CORS");
  if (first) {
    r = await app.req("GET", `/api/mobile/jobs/${first.id}`, undefined, auth);
    check("app abre o detalhe da vaga", r.status === 200 && r.json?.id === first.id && typeof r.json?.description === "string", `status ${r.status}`);
    r = await cand.req("POST", "/api/mobile/saved", { jobId: first.id });
    check("app não salva sem token (nem com cookie)", r.status === 401, `status ${r.status}`);
    r = await app.req("POST", "/api/mobile/saved", { jobId: first.id }, auth);
    const was = r.json?.saved;
    check("app salva vaga com o token", r.status === 200 && typeof was === "boolean", `status ${r.status}`);
    if (typeof was === "boolean") await app.req("POST", "/api/mobile/saved", { jobId: first.id }, auth);
  }
  r = await cand.req("GET", "/api/mobile/me");
  check("API do app ignora o cookie do site (sem token = 401)", r.status === 401, `status ${r.status}`);
  r = await app.req("GET", "/api/mobile/applications", undefined, auth);
  check("app lista as candidaturas", r.status === 200 && Array.isArray(r.json?.items), `status ${r.status}`);
  r = await app.req("GET", "/api/mobile/notifications", undefined, auth);
  check("app lista os avisos", r.status === 200 && Array.isArray(r.json?.items), `status ${r.status}`);
  r = await app.req("GET", "/api/mobile/saved", undefined, auth);
  check("app lista as vagas salvas", r.status === 200 && Array.isArray(r.json?.items), `status ${r.status}`);
  r = await app.req("DELETE", "/api/mobile/account", { password: "senhaErrada1", confirm: "EXCLUIR" }, auth);
  check("app não exclui a conta com senha errada", r.status === 400, `status ${r.status}`);
}

// 18. Assistente (ligado por padrão, modelo gratuito). Sem chamar o modelo: aparece, valida e
// respeita os modos por perfil. Com o modelo de roteiro (ASSISTANT_MOCK=1 no servidor e
// SMOKE_ASSISTANT_STREAM=1 aqui), testa também a conversa inteira sem gastar créditos.
{
  const ask = (text, role = "user") => ({ messages: [{ id: "m1", role, parts: [{ type: "text", text }] }] });
  r = await anon.req("GET", "/api/assistant");
  if (r.status === 404) {
    // desligado (padrão até a IA ser liberada): nada do assistente aparece
    check("assistente desligado responde 404", true, "");
    r = await anon.req("GET", "/assistente");
    check("página do assistente leva ao início quando desligado", r.status === 307 || r.status === 404, `status ${r.status}`);
    r = await anon.req("GET", "/");
    check("botão do assistente não aparece quando desligado", !r.text.includes('aria-haspopup="dialog"'), "botão visível");
  } else {
  r = await anon.req("GET", "/");
  check("botão do assistente aparece na página", r.text.includes('aria-haspopup="dialog"') && r.text.includes("Assistente"), "sem botão");
  const va = new Client(`10.7.${Math.floor(Math.random() * 200)}.1`);
  r = await va.req("GET", "/api/assistant");
  check("assistente responde o perfil do visitante", r.status === 200 && r.json?.role === "VISITOR" && typeof r.json?.available === "boolean", JSON.stringify(r.json));
  const live = r.json?.available;
  if (!live) console.log("  (assistente indisponível neste servidor: só a validação é testada)");
  r = await va.req("POST", "/api/assistant", { messages: [] });
  check("assistente recusa conversa vazia", r.status === 400 || (!live && r.status === 503), `status ${r.status}`);
  if (live) {
    r = await va.req("POST", "/api/assistant", ask("oi", "assistant"));
    check("assistente exige que a última mensagem seja da pessoa", r.status === 400, `status ${r.status}`);
    r = await va.req("POST", "/api/assistant", ask("x".repeat(1001)));
    check("assistente recusa pergunta longa demais", r.status === 400 && /1000/.test(r.json?.error ?? ""), `status ${r.status}`);
    r = await va.req("POST", "/api/assistant", { ...ask("revise"), mode: "curriculo" });
    check("revisão de currículo pede login de candidato (401)", r.status === 401, `status ${r.status}`);
    r = await va.req("POST", "/api/assistant", { ...ask("anúncio"), mode: "empresa" });
    check("ajuda para empresas pede login de empresa (401)", r.status === 401, `status ${r.status}`);
    r = await va.req("POST", "/api/assistant", { ...ask("oi"), mode: "inexistente" });
    check("modo desconhecido é recusado (400)", r.status === 400, `status ${r.status}`);
  }
  const ca = new Client(`10.7.${Math.floor(Math.random() * 200)}.2`);
  await ca.login("ana@demo.nautiwork.test", DEMO_PASSWORD);
  r = await ca.req("GET", "/api/assistant");
  check("assistente reconhece o candidato logado", r.json?.role === "CANDIDATE" && r.json?.firstName === "Ana", JSON.stringify(r.json));
  if (live) {
    r = await ca.req("POST", "/api/assistant", { ...ask("anúncio"), mode: "empresa" });
    check("candidato não usa a ajuda para empresas (403)", r.status === 403, `status ${r.status}`);
  }

  if (live && process.env.SMOKE_ASSISTANT_STREAM === "1") {
    r = await va.req("POST", "/api/assistant", ask("Quero vagas de tecnologia"));
    check("assistente busca vagas e responde em streaming", r.status === 200 && r.text.includes('"toolName":"buscar_vagas"') && r.text.includes("tool-output-available") && r.text.includes("text-delta"), `status ${r.status} ${r.text.slice(0, 200)}`);
    check("visitante não recebe compatibilidade", !r.text.includes('"compatibilidade":'), "veio compatibilidade");
    r = await ca.req("POST", "/api/assistant", ask("Quero vagas de tecnologia"));
    check("candidato recebe a compatibilidade nas vagas", r.status === 200 && r.text.includes('"compatibilidade":'), `status ${r.status}`);
    r = await ca.req("POST", "/api/assistant", { ...ask("Revise meu currículo"), mode: "curriculo" });
    check("revisão de currículo lê o currículo do candidato", r.status === 200 && r.text.includes('"toolName":"meu_curriculo"') && r.text.includes('"habilidades"'), `status ${r.status} ${r.text.slice(0, 200)}`);
    let last = 0;
    for (let i = 0; i < 9; i++) last = (await va.req("POST", "/api/assistant", ask("oi"))).status;
    check("assistente limita perguntas de visitante (429)", last === 429, `último status ${last}`);
  }
  }
}

// Limpeza: desativa as contas criadas pelo teste (somem das páginas públicas).
if (process.env.SMOKE_CLEANUP === "1") {
  const cleaner = new Client("10.9.0.1");
  await cleaner.login("admin@demo.nautiwork.test", ADMIN_PASSWORD);
  let ok = 0;
  for (const id of createdUsers) { const x = await cleaner.req("PATCH", `/api/admin/users/${id}`, { active: false }); if (x.status === 200) ok++; }
  console.log(`limpeza: ${ok}/${createdUsers.length} contas de teste desativadas`);
}
console.log(`\n${passed} passaram, ${failed} falharam`);
process.exit(failed ? 1 : 0);
