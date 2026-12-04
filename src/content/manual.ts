// Manual Nautiwork: fonte única do conteúdo. A página /manual e a tela "Manual" do app mostram a parte
// de uso ("uso"); o PDF (scripts/build-manual-pdf.mjs, a partir de /manual/completo) traz também a
// parte técnica ("tecnica"), para a banca. Ao mudar uma regra do sistema, atualize aqui.

export type ManualBlock =
  | { p: string }
  | { list: string[] }
  | { steps: string[] }
  | { table: { head: string[]; rows: string[][] } }
  | { note: string };

export type ManualSection = { id: string; title: string; part: "uso" | "tecnica"; summary: string; blocks: ManualBlock[] };

export const MANUAL_TITLE = "Manual Nautiwork";
export const MANUAL_EDITION = "Edição de dezembro de 2026";
export const MANUAL_PDF = "/manual-nautiwork.pdf";

export const MANUAL_SECTIONS: ManualSection[] = [
  // ───────────── Parte 1: uso ─────────────
  {
    id: "o-que-e", part: "uso", title: "O que é o Nautiwork",
    summary: "Plataforma de empregabilidade que liga candidatos e empresas, com foco em quem procura o primeiro emprego.",
    blocks: [
      { p: "O slogan do Nautiwork é \"Sua carreira em um oceano de possibilidades\". O nome vem do mar: o mercado de trabalho é amplo, e a plataforma funciona como um instrumento de navegação que mostra para onde cada vaga leva." },
      { p: "O Nautiwork é uma plataforma de empregabilidade, desenvolvida como Trabalho de Conclusão de Curso do técnico em Desenvolvimento de Sistemas. Candidatos montam o perfil e o currículo, encontram vagas compatíveis e acompanham cada candidatura. Empresas publicam vagas e recebem os candidatos já ordenados por compatibilidade." },
      { p: "O foco é quem está começando: a plataforma explica por que uma vaga combina ou não com o perfil, mostra o salário na busca, dá prazo para a empresa responder e protege contra vagas falsas." },
      { table: { head: ["Onde usar", "Como"], rows: [
        ["No navegador", "Acesse nautiwork.vercel.app no computador ou no celular."],
        ["Instalado no celular", "Pelo próprio site: abra o menu do navegador e escolha Instalar ou Adicionar à tela inicial. A página /app explica o passo a passo."],
        ["App nativo", "Versão para Android e iPhone feita com Expo. Ainda não está nas lojas: é usada em demonstração."],
      ] } },
      { table: { head: ["Perfil", "Para quem"], rows: [
        ["Visitante", "Quem ainda não tem conta: vê vagas, empresas e o painel de mercado."],
        ["Candidato", "Quem procura emprego ou estágio."],
        ["Empresa", "Quem contrata. O cadastro pede os dados da empresa."],
        ["Administrador", "Equipe que modera a plataforma."],
        ["Imperador", "O administrador principal, com todas as permissões."],
      ] } },
    ],
  },
  {
    id: "visitante", part: "uso", title: "Sem conta: vagas, empresas e mercado",
    summary: "Buscar vagas, conhecer empresas e analisar o próprio perfil sem cadastro.",
    blocks: [
      { list: [
        "Vagas: busca por palavra-chave e filtros de área, cidade, modalidade (presencial, híbrido ou remoto), contrato, nível, salário mínimo, data de publicação, sem experiência, Jovem Aprendiz e PcD.",
        "Visualizações da lista de vagas: compacta (uma linha por vaga, com os detalhes ao lado no computador), cartões, grade ou lista. A ordem pode ser mais recentes ou maior salário.",
        "Empresas: página de cada empresa com descrição, vagas abertas e taxa de resposta às candidaturas.",
        "Mercado: o que as vagas pedem em cada área, as habilidades em alta, a renda média de cada área e uma análise de perfil sem cadastro.",
        "Primeiro emprego: guia com checklist, vagas para quem não tem experiência e dicas para o primeiro currículo.",
      ] },
      { p: "A renda média do Mercado tem duas fontes, sempre lado a lado: o salário médio oficial de uma ocupação típica da área (Novo CAGED, do Ministério do Trabalho, com fonte e data) e a média das faixas salariais das vagas abertas no Nautiwork." },
      { p: "Na análise de perfil, a pessoa informa habilidades, cidade, modalidade e experiência. O resultado mostra as áreas que mais combinam, as vagas compatíveis, as habilidades que mais abririam portas e a renda média das vagas com 50% ou mais de compatibilidade. Nada disso é gravado." },
    ],
  },
  {
    id: "conta", part: "uso", title: "Criar conta e entrar",
    summary: "Cadastro com e-mail e senha ou com o Google, confirmação de e-mail e recuperação de senha.",
    blocks: [
      { steps: [
        "Toque em Criar conta e escolha Candidato ou Empresa.",
        "Preencha nome, e-mail e senha (empresa informa também os dados da empresa) e aceite os Termos de Uso e a Política de Privacidade.",
        "Confirme o e-mail pelo link enviado. O painel lembra enquanto o e-mail não for confirmado.",
      ] },
      { p: "Entrar com o Google: no login ou no cadastro de candidato, toque em Continuar com o Google. Se já existe uma conta com o mesmo e-mail, você entra nela. Se não existe, é criada uma conta de candidato. Empresas se cadastram pelo formulário, porque o cadastro pede dados da empresa." },
      { p: "Esqueci a senha: informe o e-mail e use o link recebido, que vale por 1 hora e uma única vez. Trocar ou redefinir a senha encerra as sessões abertas em todos os aparelhos." },
      { note: "O app nativo tem login próprio, separado do site: entrar no site não entra no app, e o contrário também." },
    ],
  },
  {
    id: "candidato", part: "uso", title: "Candidato: perfil e currículo",
    summary: "Montar o perfil, preencher o currículo à mão ou a partir de um PDF ou foto.",
    blocks: [
      { list: [
        "Perfil: título profissional, cidade, modalidade de trabalho, anos de experiência, objetivo, sobre você e habilidades. Quanto mais completo, mais precisa é a compatibilidade.",
        "Currículo: formação e experiência profissional, com inclusão, edição e exclusão de cada item.",
        "Foto: aparece só para você, para administradores e para empresas que receberam sua candidatura.",
      ] },
      { p: "Preencher com o seu currículo: em Currículo, envie o PDF ou uma foto do currículo em papel. A plataforma lê o texto por regras (sem inteligência artificial) e mostra somente o que ainda falta no seu perfil." },
      { steps: [
        "Toque em Enviar PDF, Enviar foto ou Tirar foto (no app: câmera, galeria ou PDF).",
        "Confira o que foi encontrado: título, cidade, objetivo, sobre você, LinkedIn, anos de experiência, habilidades, experiências e formações.",
        "Corrija o que precisar e desmarque o que não quiser.",
        "Toque em Salvar itens marcados. Nada é salvo antes disso, e campos que você já tinha preenchido nunca são trocados.",
      ] },
      { note: "O arquivo é lido e descartado na hora, sem ficar guardado. PDF escaneado deve ser enviado como foto, com a folha inteira, reta e bem iluminada." },
    ],
  },
  {
    id: "candidaturas", part: "uso", title: "Candidato: vagas e candidaturas",
    summary: "Compatibilidade, candidatura, prazo de resposta de 14 dias e acompanhamento.",
    blocks: [
      { p: "Cada vaga mostra a compatibilidade com o seu perfil, de 0 a 100%, e explica critério por critério o que combina e o que falta. Com login, a lista de vagas também pode ser ordenada por mais compatíveis." },
      { table: { head: ["Critério", "Peso"], rows: [
        ["Habilidades pedidas na vaga", "50"], ["Área", "20"], ["Modalidade", "10"], ["Cidade", "10"], ["Experiência", "10"],
      ] } },
      { p: "Critérios sem informação (por exemplo, vaga sem cidade) são ignorados, e os pesos dos demais são redistribuídos." },
      { list: [
        "Candidatar-se: um toque na vaga. Não é possível se candidatar duas vezes à mesma vaga.",
        "Prazo de resposta: toda candidatura mostra Resposta prevista até DD/MM, 14 dias depois do envio. Se a empresa não responder no prazo, aparece o aviso de prazo vencido.",
        "Status: Enviada, Em análise, Em processo seletivo, Entrevista, Aprovada, Rejeitada ou Retirada, com o histórico de cada mudança. Ao rejeitar, a empresa pode indicar o motivo e as habilidades que faltaram.",
        "Retirar a candidatura: possível enquanto ela não estiver aprovada, rejeitada ou já retirada.",
        "Vagas salvas: guarde vagas para ver depois.",
        "Quem viu meu currículo: lista das empresas que abriram o seu currículo.",
        "Provas de habilidade: testes curtos corrigidos pela plataforma; quem passa ganha o selo comprovada na habilidade, visto pelas empresas.",
        "Projetos confirmados: um professor confirma um projeto seu por link.",
        "Avisos: cada mudança gera um aviso no sino do site e no app, e por e-mail para quem deixa ligado nas Configurações.",
      ] },
    ],
  },
  {
    id: "empresa", part: "uso", title: "Empresa: vagas e candidatos",
    summary: "Publicar vagas, receber candidatos ordenados por compatibilidade e responder no prazo.",
    blocks: [
      { steps: [
        "Complete o perfil da empresa: nome, descrição, área, site, cidade e logotipo.",
        "Em Vagas, toque em Nova vaga e preencha título, descrição, área, modalidade, cidade, contrato, nível, faixa salarial e habilidades pedidas.",
        "Acompanhe as candidaturas: elas chegam ordenadas por compatibilidade.",
        "Atualize o status de cada candidato. Ao rejeitar, informe o motivo: o candidato recebe uma devolutiva útil.",
      ] },
      { list: [
        "Prazo: cada candidatura mostra Responder até DD/MM (14 dias). A taxa de resposta da empresa aparece para os candidatos.",
        "Validade da vaga: se a empresa não confirmar que a vaga continua aberta em 30 dias, ela é pausada sozinha, para não deixar vaga fantasma no ar.",
        "Vagas podem ser editadas, pausadas, reativadas e encerradas a qualquer momento.",
        "Cotas: a página Cotas mostra a cota de aprendizes e de pessoas com deficiência prevista em lei para o porte da empresa.",
        "Acompanhamento após a contratação: 30, 60 e 90 dias depois, a plataforma pergunta como está a experiência.",
      ] },
    ],
  },
  {
    id: "administracao", part: "uso", title: "Administração e Imperador",
    summary: "O que administradores podem fazer e o que é exclusivo do Imperador.",
    blocks: [
      { table: { head: ["Ação", "Administrador", "Imperador"], rows: [
        ["Ver o painel com métricas", "Sim", "Sim"],
        ["Ver listas de contas, empresas e vagas", "Sim", "Sim"],
        ["Moderar vagas e analisar denúncias", "Sim", "Sim"],
        ["Responder pedidos de suporte", "Sim", "Sim"],
        ["Ver o site como visitante, candidato ou empresa", "Sim", "Sim"],
        ["Desativar ou reativar contas", "Não", "Sim"],
        ["Usar as paletas de cores e o tema personalizado", "Não", "Sim"],
      ] } },
      { p: "Existe um único Imperador, garantido pelo banco de dados, e ninguém pode desativá-lo. Na conta dele, o painel se chama Painel do Imperador em todos os menus, no site e no app." },
    ],
  },
  {
    id: "seguranca-usuario", part: "uso", title: "Segurança, privacidade e vagas falsas",
    summary: "Seus dados, LGPD e proteção contra golpes.",
    blocks: [
      { list: [
        "Privacidade (LGPD): em Configurações, Privacidade, você baixa todos os seus dados em um arquivo e pode excluir a conta, com confirmação.",
        "Contato: e-mail, telefone e CEP nunca aparecem para outras pessoas sem autorização.",
        "Vaga suspeita: toque em Denunciar na vaga. A administração analisa.",
        "Nenhuma empresa séria cobra para contratar. Desconfie de pedidos de pagamento, cursos obrigatórios ou dados bancários.",
        "Senha: guardada de forma protegida (bcrypt). Muitas tentativas erradas bloqueiam o login por um tempo.",
      ] },
    ],
  },
  {
    id: "ajustes", part: "uso", title: "Aparência, avisos e suporte",
    summary: "Tema claro ou escuro, notificações por e-mail e pedidos de ajuda.",
    blocks: [
      { list: [
        "Aparência: tema claro, escuro ou igual ao do sistema, e o jeito de exibir as vagas (compacta, cartões, grade ou lista).",
        "Notificações por e-mail: ligue ou desligue em Configurações.",
        "Suporte: abra um pedido com categoria e converse com a equipe. Cada resposta gera um aviso. Cada pessoa pode ter até 5 pedidos abertos. Sem conta, ou se não conseguir entrar, escreva para nautiwork.br@gmail.com.",
      ] },
    ],
  },
  {
    id: "app", part: "uso", title: "No celular",
    summary: "O que o app faz e como ele se relaciona com o site.",
    blocks: [
      { list: [
        "Abas Vagas, Candidaturas, Avisos e Conta.",
        "Vagas com filtros, ordenação e compatibilidade explicada; salvar, compartilhar e se candidatar.",
        "Candidaturas com a etapa atual e o prazo de resposta.",
        "Preencher o perfil com o currículo, por foto da câmera, da galeria ou PDF.",
        "Entrar com e-mail e senha ou com o Google, pelo navegador seguro do celular.",
        "Excluir a conta pelo próprio app.",
      ] },
      { p: "Criar conta com e-mail e editar o perfil e o currículo item por item abrem o site dentro do app." },
    ],
  },

  // ───────────── Parte 2: técnica (só no PDF) ─────────────
  {
    id: "tec-visao", part: "tecnica", title: "Visão técnica e tecnologias",
    summary: "Stack, hospedagem e organização do código.",
    blocks: [
      { table: { head: ["Camada", "Tecnologia"], rows: [
        ["Site e API", "Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS"],
        ["Banco de dados", "PostgreSQL (Neon) com Prisma 5"],
        ["Autenticação", "Auth.js 5: e-mail e senha (bcrypt) e Google (OAuth); sessão JWT conferida no banco"],
        ["Validação", "Zod 4 em toda entrada"],
        ["App nativo", "Expo SDK 58, React Native, expo-router, token no cofre do aparelho"],
        ["Leitura de currículo", "unpdf (texto de PDF) e tesseract.js (OCR em português), no próprio servidor"],
        ["Serviços", "Vercel (hospedagem), Resend (e-mail), Upstash Redis (limite de tentativas), Sentry (erros)"],
        ["Testes", "Vitest (unidade e integração) e teste de fluxo HTTP próprio; integração contínua no GitHub Actions"],
      ] } },
      { p: "Organização: páginas e rotas de API em src/app chamam serviços em src/modules, onde ficam todas as regras de negócio, que usam o Prisma. Componentes de tela não têm regra de negócio, o que permite testar as regras direto contra um banco real." },
      { p: "Publicação: cada envio para a branch main do GitHub gera um deploy de produção na Vercel, ao mesmo tempo em que os testes rodam no GitHub Actions (ainda não há homologação que segure o deploy até os testes passarem). As migrações do banco rodam no build." },
    ],
  },
  {
    id: "tec-requisitos", part: "tecnica", title: "Requisitos",
    summary: "Requisitos funcionais e não funcionais atendidos.",
    blocks: [
      { table: { head: ["Código", "Requisito funcional"], rows: [
        ["RF01", "Cadastrar candidato e empresa, com aceite dos termos (versão e data gravadas)"],
        ["RF02", "Entrar com e-mail e senha ou com o Google; sair; recuperar e trocar a senha"],
        ["RF03", "Confirmar o e-mail por link de uso único"],
        ["RF04", "Manter perfil, habilidades, foto, formação e experiência do candidato"],
        ["RF05", "Ler currículo em PDF ou foto e sugerir só os campos que faltam, com revisão antes de salvar"],
        ["RF06", "Publicar, editar, pausar, reativar e encerrar vagas"],
        ["RF07", "Buscar vagas com filtros, ordenação e paginação"],
        ["RF08", "Calcular a compatibilidade entre candidato e vaga, explicada por critério"],
        ["RF09", "Candidatar-se sem duplicidade e retirar a candidatura"],
        ["RF10", "Atualizar o status com histórico, motivo da recusa e prazo de resposta de 14 dias"],
        ["RF11", "Notificar no site, no app e por e-mail"],
        ["RF12", "Mostrar o mercado por área, com renda média e análise de perfil sem cadastro"],
        ["RF13", "Administrar contas, empresas, vagas, denúncias e suporte, com permissões distintas para o Imperador"],
        ["RF14", "Exportar os próprios dados e excluir a conta (LGPD)"],
      ] } },
      { table: { head: ["Código", "Requisito não funcional"], rows: [
        ["RNF01", "Segurança: autorização refeita no servidor em toda página e API, com checagem de propriedade"],
        ["RNF02", "Privacidade: dados mínimos, contatos protegidos, arquivo de currículo não armazenado"],
        ["RNF03", "Desempenho: páginas públicas geradas de antemão e servidas pela CDN, renovadas a cada 60 segundos"],
        ["RNF04", "Responsividade: uso no celular, no tablet e no computador (testado de 320 a 1280 pixels)"],
        ["RNF05", "Acessibilidade: contraste conferido por teste, navegação por teclado e rótulos para leitores de tela"],
        ["RNF06", "Disponibilidade: site instalável (PWA) com aviso de falta de conexão"],
        ["RNF07", "Manutenibilidade: TypeScript em todo o código, regras em serviços testáveis, testes automáticos a cada envio"],
      ] } },
    ],
  },
  {
    id: "tec-regras", part: "tecnica", title: "Regras de negócio",
    summary: "Como as principais regras funcionam por dentro.",
    blocks: [
      { p: "Compatibilidade: função pura (modules/compatibility.ts) com pesos de 50 para habilidades, 20 para área, 10 para modalidade, 10 para cidade e 10 para experiência. Critérios sem dado saem do cálculo e os pesos são renormalizados. É gravada no momento da candidatura e calculada ao vivo na página da vaga, no painel e no app." },
      { p: "Prazos (modules/hiring.ts): resposta prevista em 14 dias a partir da candidatura; vaga pausada se a empresa não confirmar em 30 dias; acompanhamentos 30, 60 e 90 dias após a contratação. As verificações rodam depois das respostas de /api/me, no máximo a cada 10 minutos por servidor, e são idempotentes." },
      { p: "Leitura de currículo (modules/resume-reader): o texto sai do PDF (unpdf) ou da foto (OCR com tesseract.js e o modelo de português). Regras reconhecem títulos de seção (Experiência, Formação, Habilidades e variações), intervalos de datas (03/2023, mar 2023, 2021 a 2023, atual), cidade com UF, LinkedIn e habilidades já usadas na plataforma. O resultado é comparado com o perfil e só o que falta é devolvido. Gravar é outra chamada, com validação igual à dos formulários, que nunca sobrescreve um campo preenchido." },
      { p: "Renda média (modules/market/salaries.ts): o valor de cada vaga é o meio da faixa salarial (ou o único limite informado). A média por área usa só vagas abertas que informam salário. O valor oficial é o salário médio de admissão CLT de uma ocupação típica da área (Novo CAGED, últimos 12 meses, pela leitura do Portal Salário), revisado a cada semestre." },
      { p: "Permissões (modules/admin-permissions.ts e admin-users.service.ts): desativar ou reativar contas exige ser o Imperador; administradores recebem 403. O Imperador é um campo com índice único parcial no banco, o que garante no máximo um." },
      { p: "Candidatura única: restrição de unicidade (vaga, candidato) no banco, testada inclusive com duas requisições simultâneas. Candidatura, histórico e avisos são gravados na mesma transação." },
    ],
  },
  {
    id: "tec-arquitetura", part: "tecnica", title: "Arquitetura",
    summary: "Sessão, app nativo, páginas públicas e login com o Google.",
    blocks: [
      { list: [
        "Sessão: o JWT guarda a versão de sessão do usuário, conferida no banco a cada página e API. Trocar a senha ou desativar a conta derruba todas as sessões, no site e no app.",
        "App nativo: login por token JWT de 30 dias, assinado com uma chave derivada do segredo do site, de modo que um token do app nunca vale como sessão do site. A API /api/mobile ignora cookies e recusa escrita sem token.",
        "Google no app: o app abre o navegador seguro do sistema; o site devolve um código de 2 minutos, de uso único e preso ao SHA-256 de um segredo gerado no aparelho (como no PKCE). A sessão do site aberta nesse navegador é apagada.",
        "Páginas públicas: o layout não lê cookies; o menu pede /api/me no navegador. Assim as páginas públicas são geradas no build e renovadas a cada 60 segundos pela CDN.",
        "Imagens: foto e logotipo guardados em tabela própria, com o tipo conferido pelos bytes do arquivo, servidos com regra de visibilidade.",
        "PWA: o service worker guarda só arquivos estáticos e a página offline; páginas com dados e a API nunca ficam no aparelho.",
      ] },
    ],
  },
  {
    id: "tec-seguranca", part: "tecnica", title: "Segurança",
    summary: "Medidas aplicadas no código e na infraestrutura.",
    blocks: [
      { list: [
        "Senhas com bcrypt (custo 12) e limite de tentativas em login, cadastro, troca e recuperação de senha, compartilhado entre servidores pelo Redis.",
        "Tokens de e-mail aleatórios de 32 bytes, guardados só como hash, de uso único e com validade (1 hora para senha, 24 horas para confirmação).",
        "Links de e-mail sempre montados a partir do endereço configurado, nunca do cabeçalho Host da requisição.",
        "Item de outra pessoa responde 404, para não revelar que o identificador existe.",
        "Cabeçalhos de segurança: Content-Security-Policy, X-Frame-Options DENY, nosniff, Referrer-Policy e Permissions-Policy.",
        "Login com o Google só com e-mail confirmado pelo Google; liga à conta existente, sem duplicar; conta desativada continua bloqueada.",
        "Currículo enviado lido em memória e descartado; OCR no próprio servidor, sem enviar a foto a terceiros.",
        "Dependências sem vulnerabilidades conhecidas no último npm audit, no site e no app.",
      ] },
    ],
  },
  {
    id: "tec-testes", part: "tecnica", title: "Testes e qualidade",
    summary: "O que é testado automaticamente a cada envio de código.",
    blocks: [
      { table: { head: ["Tipo", "Quantidade", "O que cobre"], rows: [
        ["Unidade", "112", "Compatibilidade, validações, imagens, limite de tentativas, e-mail, contraste dos temas, regras das vagas, provas, token do app, leitura de currículo, renda média"],
        ["Integração", "71", "Serviços contra PostgreSQL real: candidatura duplicada e simultânea, permissões entre empresas, histórico, currículo, senha, tokens, Imperador, login com o Google"],
        ["Fluxo HTTP", "239", "Servidor de produção rodando: cadastro, login, vagas, candidatura, respostas 401, 403, 404 e 409, páginas por perfil, upload, e-mail, API do app, leitura de currículo, Manual e marca"],
      ] } },
      { p: "O GitHub Actions roda tipos, lint, os três grupos de testes e a verificação do app nativo em todo envio para a branch main. Um sinal vermelho impede considerar a versão pronta." },
    ],
  },
  {
    id: "tec-limites", part: "tecnica", title: "Limitações e próximos passos",
    summary: "O que ainda não foi feito ou tem restrição conhecida.",
    blocks: [
      { list: [
        "E-mails saem pelo remetente de teste do Resend, que só entrega ao dono da conta; falta verificar um domínio próprio.",
        "O app nativo não está publicado nas lojas e foi testado na versão web do Expo, não em aparelho real.",
        "A leitura de currículo depende de texto nítido: PDF escaneado precisa ir como foto, e currículos em colunas podem trocar itens de lugar (por isso a revisão é obrigatória).",
        "O salário oficial por área vem de uma ocupação típica, não da área inteira, e precisa de revisão periódica.",
        "O assistente com IA está pronto no código, mas desligado até a liberação do serviço de modelos.",
        "Imagens ficam no banco de dados; com muitos usuários, o ideal é um armazenamento de objetos.",
        "Próximos passos: domínio de e-mail próprio, publicação do app, notificações no celular e edição completa do currículo dentro do app.",
      ] },
    ],
  },
];

export const usageSections = () => MANUAL_SECTIONS.filter((s) => s.part === "uso");
export const technicalSections = () => MANUAL_SECTIONS.filter((s) => s.part === "tecnica");
