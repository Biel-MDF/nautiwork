import { describe, expect, it } from "vitest";
import { parseResumeText } from "@/modules/resume-reader/parse";
import { countDraft, missingOnly } from "@/modules/resume-reader/service";

const CV = `Mariana Souza Lima
Desenvolvedora Front-end Júnior
São Paulo - SP | (11) 98765-4321 | mariana@email.com
linkedin.com/in/marianalima

OBJETIVO
Atuar como desenvolvedora front-end.

Resumo profissional
Desenvolvedora com 2 anos de experiência em aplicações web.

EXPERIÊNCIA PROFISSIONAL
Desenvolvedora Front-end Estagiária - Loja Azul Comércio Ltda
03/2023 - 12/2023
Criação de telas em React e testes com Jest.
Assistente de Suporte Técnico | TechNova
jan 2024 - atual
Atendimento a clientes.

Formação acadêmica
Técnico em Desenvolvimento de Sistemas - ETEC Parque da Juventude
2021 - 2023
Análise e Desenvolvimento de Sistemas - Universidade Paulista (UNIP)
2024 - 2026 (cursando)

Habilidades:
react, TypeScript, HTML • CSS; Git
`;

describe("leitura de currículo por regras", () => {
  const d = parseResumeText(CV, ["React", "Jest", "TypeScript"], new Date("2026-12-01"));

  it("lê cabeçalho, objetivo e resumo", () => {
    expect(d.headline).toBe("Desenvolvedora Front-end Júnior");
    expect(d.location).toBe("São Paulo - SP");
    expect(d.linkedinUrl).toBe("https://www.linkedin.com/in/marianalima");
    expect(d.objective).toBe("Atuar como desenvolvedora front-end.");
    expect(d.about).toMatch(/^Desenvolvedora com 2 anos/);
    expect(d.yearsExperience).toBe(2);
  });

  it("separa cargo, empresa e datas das experiências", () => {
    expect(d.experiences).toEqual([
      { role: "Desenvolvedora Front-end Estagiária", company: "Loja Azul Comércio Ltda", description: "Criação de telas em React e testes com Jest.", startDate: "2023-03-01", endDate: "2023-12-01" },
      { role: "Assistente de Suporte Técnico", company: "TechNova", description: "Atendimento a clientes.", startDate: "2024-01-01", endDate: null },
    ]);
  });

  it("lê formação sem quebrar 'Técnico em ...'", () => {
    expect(d.educations).toEqual([
      { course: "Técnico em Desenvolvimento de Sistemas", institution: "ETEC Parque da Juventude", startYear: 2021, endYear: 2023 },
      { course: "Análise e Desenvolvimento de Sistemas", institution: "Universidade Paulista (UNIP)", startYear: 2024, endYear: 2026 },
    ]);
  });

  it("padroniza habilidades e acha as conhecidas no texto", () => {
    expect(d.skills).toEqual(["React", "TypeScript", "HTML", "CSS", "Git", "Jest"]);
  });

  it("texto sem estrutura não inventa nada", () => {
    const e = parseResumeText("Lista de compras\narroz\nfeijão");
    expect(countDraft(e)).toBe(0);
  });

  it("devolve só o que falta no perfil", () => {
    const m = missingOnly(d, {
      headline: "Dev", about: null, objective: "", location: null, linkedinUrl: null, yearsExperience: 3,
      skills: ["react", "Git"], experiences: [{ company: "TechNova", role: "assistente de suporte técnico" }], educations: [],
    });
    expect(m.headline).toBeNull();
    expect(m.objective).toBe("Atuar como desenvolvedora front-end.");
    expect(m.yearsExperience).toBeNull();
    expect(m.skills).toEqual(["TypeScript", "HTML", "CSS", "Jest"]);
    expect(m.experiences.map((x) => x.company)).toEqual(["Loja Azul Comércio Ltda"]);
    expect(m.educations).toHaveLength(2);
  });
});
