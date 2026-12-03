// Renda média de cada área de mercado, de duas fontes que a página mostra lado a lado:
// 1. Oficial: salário médio de admissão CLT de uma ocupação típica da área, do Novo CAGED
//    (Ministério do Trabalho e Emprego), na leitura do Portal Salário, que publica a média
//    dos últimos 12 meses por código CBO. É conteúdo editorial: revise a cada semestre.
// 2. Nautiwork: média das faixas salariais das vagas abertas aqui (calculada na hora).
// Função pura para a parte calculada: recebe as vagas prontas, não acessa o banco.

export type OfficialSalary = {
  /** ocupação usada como referência da área */
  occupation: string;
  cbo: string;
  /** média mensal em reais (salário base CLT, sem adicionais) */
  average: number;
  /** jornada média semanal da ocupação, em horas */
  hours?: number;
  url: string;
};

export const SALARY_SOURCE = "Portal Salário, com dados do Novo CAGED (MTE), últimos 12 meses, regime CLT";
export const SALARY_CHECKED = "dezembro de 2026";

const P = "https://www.salario.com.br/profissao/";

export const OFFICIAL_SALARY: Record<string, OfficialSalary> = {
  ti: { occupation: "Analista de desenvolvimento de sistemas", cbo: "2124-05", average: 8432.01, url: `${P}analista-de-desenvolvimento-de-sistemas-cbo-212405/` },
  dados: { occupation: "Cientista de dados", cbo: "2031-05", average: 10983.78, hours: 41, url: `${P}cientista-de-dados-data-scientist/` },
  medicina: { occupation: "Médico clínico", cbo: "2251-25", average: 10317.57, hours: 25, url: `${P}medico-clinico-cbo-225125/` },
  enfermagem: { occupation: "Enfermeiro", cbo: "2235-05", average: 4461.4, hours: 38, url: `${P}enfermeiro-cbo-223505/` },
  biologia: { occupation: "Biólogo", cbo: "2211-05", average: 4343.75, url: `${P}biologo-cbo-221105/` },
  psicologia: { occupation: "Psicólogo clínico", cbo: "2515-10", average: 3807.33, hours: 34, url: `${P}psicologo-clinico-cbo-251510/` },
  engenharia: { occupation: "Engenheiro civil", cbo: "2142-05", average: 9808.94, hours: 42, url: `${P}engenheiro-civil-cbo-214205/` },
  arquitetura: { occupation: "Arquiteto de edificações", cbo: "2141-05", average: 7538.28, hours: 42, url: `${P}arquiteto-de-edificacoes-cbo-214105/` },
  direito: { occupation: "Advogado", cbo: "2410-05", average: 5660.53, hours: 41, url: `${P}advogado-cbo-241005/` },
  financas: { occupation: "Analista financeiro", cbo: "2525-45", average: 4912.38, hours: 43, url: `${P}analista-financeiro-instituicoes-financeiras-cbo-252545/` },
  marketing: { occupation: "Analista de marketing", cbo: "1423-35", average: 4886.46, hours: 43, url: `${P}analista-de-marketing-cbo-142335/` },
  vendas: { occupation: "Vendedor (comércio varejista)", cbo: "5211-10", average: 1917.54, hours: 43, url: `${P}vendedor-interno-cbo-521110/` },
  educacao: { occupation: "Professor de matemática no ensino médio", cbo: "2321-55", average: 4539.45, hours: 30, url: `${P}professor-de-matematica-no-ensino-medio-cbo-232155/` },
  letras: { occupation: "Tradutor", cbo: "2614-20", average: 6754.2, hours: 41, url: `${P}tradutor-de-textos-escritos-cbo-261420/` },
  jornalismo: { occupation: "Jornalista", cbo: "2611-25", average: 4722.57, hours: 37, url: `${P}jornalista-cbo-261125/` },
  design: { occupation: "Designer gráfico", cbo: "2624-10", average: 3768.03, hours: 43, url: `${P}desenhista-industrial-grafico-designer-grafico-cbo-262410/` },
  gestao: { occupation: "Analista de recursos humanos", cbo: "2524-05", average: 4384.21, hours: 43, url: `${P}analista-de-recursos-humanos-cbo-252405/` },
  logistica: { occupation: "Analista de logística", cbo: "2527-15", average: 3930.13, hours: 43, url: `${P}analista-de-logistica-cbo-252715/` },
  agro: { occupation: "Engenheiro agrônomo", cbo: "2221-10", average: 9723.99, hours: 42, url: `${P}engenheiro-agronomo-cbo-222110/` },
  ambiental: { occupation: "Engenheiro ambiental", cbo: "2140-05", average: 9848.1, hours: 42, url: `${P}engenheiro-ambiental-cbo-214005/` },
};

/** Valor de referência de uma vaga: meio da faixa, ou o único limite informado. */
export function jobSalaryPoint(min: number | null | undefined, max: number | null | undefined) {
  if (min && max) return (min + max) / 2;
  return min || max || null;
}

export type SalaryAverage = { average: number; jobs: number };

/** Média das faixas salariais de um conjunto de vagas; null se nenhuma informa salário. */
export function averageSalary(jobs: { salaryMin: number | null; salaryMax: number | null }[]): SalaryAverage | null {
  let sum = 0, n = 0;
  for (const j of jobs) {
    const v = jobSalaryPoint(j.salaryMin, j.salaryMax);
    if (v) { sum += v; n++; }
  }
  return n ? { average: Math.round(sum / n), jobs: n } : null;
}

export const brl = (n: number) => `R$ ${Math.round(n).toLocaleString("pt-BR")}`;
