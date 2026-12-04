# Histórico de versões

Todas as mudanças relevantes do Nautiwork, da mais recente para a mais antiga. O formato segue a ideia do [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/): cada versão separa o que foi adicionado, alterado, corrigido e o que mexe em segurança. As versões são numeradas por entrega (versionamento semântico simplificado: a segunda casa sobe a cada lote de funcionalidades, a terceira a cada correção ou ajuste de documentação). Datas no fuso de Brasília.

## [1.8.1] - 2026-12-04

### Alterado
- E-mail de contato e suporte: nautiwork.br@gmail.com, no rodapé, nos Termos, na Política de Privacidade e no Manual (site, app e PDF). Fica em `SUPPORT_CONTACT_EMAIL` (`src/lib/brand.ts`) e é também o destino padrão dos avisos de suporte; a variável `SUPPORT_EMAIL` continua podendo trocar esse destino.

### Corrigido
- Erro de hidratação do React (#418) na página inicial de visitante na primeira visita depois de uma publicação.
- Manual do app sem carregar na versão web logada (pré-checagem de CORS de `/api/mobile/manual` com 405).
- Busca de vagas com página depois da última: agora vai para a última página.
- App: Ler currículo e Excluir conta pedem login; Ler currículo avisa que é só para candidatos; a tela Entrar leva para as vagas quem já entrou.
- Manual: o deploy não espera os testes (texto dizia o contrário); frase do slogan revista.
- Sobre e Termos falam no selo "Demo", como o site mostra.
- Campos de arquivo da leitura de currículo com rótulo para leitores de tela.

## [1.8.0] - 2026-12-04

### Adicionado
- Arte oficial da marca no topo da página inicial do site (visitante e logado) e da aba Vagas do app: recortada em faixa, num cartão com borda e sombra, em WebP de 720 e 1440 px no site e JPEG de 1080 px no app.
- Duas checagens novas no teste de fluxo (238 no total).

### Alterado
- A linha de slogan em texto saiu da abertura do início e do topo da aba Vagas, porque a arte já traz o slogan. No app, a arte substitui o logo pequeno do topo da aba Vagas.

## [1.7.0] - 2026-12-04

### Adicionado
- Slogan da marca, "Sua carreira em um oceano de possibilidades.", em itálico com "possibilidades" em destaque:
  - site: abertura da página inicial, rodapé, telas de acesso, Sobre, capa e introdução do Manual, título padrão das páginas, prévia de link e descrição do app instalável;
  - app: login, aba Vagas para visitantes, Manual e rodapé da aba Conta, e descrição do app (`app.json`);
  - `GET /api/mobile/manual` devolve o campo `slogan`.
- Três checagens novas no teste de fluxo (236 no total).

### Alterado
- PDF do manual gerado de novo (13 páginas), com o slogan.

## [1.6.1] - 2026-12-04

### Alterado
- Documentação do projeto reestruturada como documentação técnica, em 13 seções (visão geral, perfis e permissões, requisitos, arquitetura, tecnologias e modelo de dados, regras de negócio, funcionalidades, API, segurança, testes, operação, limitações e histórico). A parte acadêmica foi para uma aba própria, "Contexto acadêmico", com as referências que faltavam.
- `README.md`, `docs/API.md`, `docs/ARCHITECTURE.md`, `docs/SECURITY.md` e `docs/VALIDACAO.md` conferidos com o código: 51 páginas, 60 rotas de API, 22 modelos, 10 migrations, 112 testes unitários, 71 de integração e 233 checagens de fluxo.
- `docs/API.md` passa a listar `GET /api/mobile/manual` e as rotas fora de `/api` (`/qr/:file`, `/sentry-tunnel`, `/app-login/google`).

### Segurança
- `cross-spawn` atualizado de 7.0.6 para 7.1.2 (`npm audit fix`), fechando a GHSA-ghv9-86vm-4v8m e a GHSA-m6qr-m48x-3xhh. `npm audit` volta a 0 vulnerabilidades no site e no app.

## [1.6.0] - 2026-12-03

### Adicionado
- Manual Nautiwork: página `/manual` no site, tela Conta › Manual Nautiwork no app (`GET /api/mobile/manual`) e PDF `public/manual-nautiwork.pdf`, todos a partir de `src/content/manual.ts`. A versão para impressão fica em `/manual/completo` e o PDF é gerado por `scripts/build-manual-pdf.mjs`.
- QR code do site com a marca no centro, em SVG e PNG de 2000 px (`public/nautiwork-qrcode.*`), baixados em `/qr`.

### Alterado
- Item "Manual" no menu principal, no rodapé e no sitemap.

### Corrigido
- QR code com módulos e cantos quadrados, para que leitores comuns decodifiquem.
- Menu do topo em tablets: o nome da marca não sobrepõe mais os itens.

## [1.5.0] - 2026-12-03

### Adicionado
- Entrar com o Google no site e no app. Só vale e-mail confirmado pelo Google; liga à conta com o mesmo e-mail ou cria uma conta de candidato com o aceite dos termos. No app, o login passa pelo navegador seguro do sistema e volta com um código de 2 minutos, de uso único e preso a um desafio SHA-256 (como no PKCE), trocado em `POST /api/mobile/session/google`.
- Testes de integração do login com o Google (`google-login.test.ts`).

### Alterado
- App nativo nas versões de correção do Expo SDK 58 (`expo install --fix`).

## [1.4.0] - 2026-12-03

### Adicionado
- Leitura de currículo em PDF ou foto, no site e no app, por regras e sem IA: mostra só o que falta no perfil, a pessoa revisa e marca o que entra; o arquivo é lido em memória e descartado (`src/modules/resume-reader/`, `POST /api/profile/resume/read` e `/apply`, e as rotas equivalentes do app).
- Prazo padrão de resposta de 14 dias em cada candidatura ("Resposta prevista até" ou aviso de prazo vencido), para o candidato e para a empresa, no site e no app.
- Renda média por área no Mercado: salário médio oficial de uma ocupação típica (Novo CAGED, pela leitura do Portal Salário) ao lado da média das faixas salariais das vagas abertas; a análise de perfil mostra a renda média das vagas com 50% ou mais de compatibilidade.
- Painel mostra o que administradores podem e não podem fazer (`src/modules/admin-permissions.ts`).

### Alterado
- Página inicial: depois da abertura, as seções ficam numa barra de ícones (à direita no computador, no topo no celular), uma por vez.
- Vagas: lista compacta, uma linha por vaga, e ordenação por mais recentes, maior salário ou mais compatíveis, no site e no app.
- Temas: claro, escuro ou do sistema para todos; as sete paletas e o tema personalizado ficam só para o Imperador.
- Só o Imperador desativa ou reativa contas. Na conta dele, o painel se chama "Painel do Imperador" em todas as telas.

## [1.3.1] - 2026-11-29

### Alterado
- Documentação atualizada com o app instalável, o app nativo e a API do app.

### Corrigido
- Afirmações desatualizadas encontradas na conferência automática da documentação.

## [1.3.0] - 2026-11-28

### Adicionado
- Imperador, o administrador maior: um só (índice único parcial no banco), com coroa dourada e "Painel do Imperador".
- App instalável pelo site (PWA): manifesto, ícones, telas de abertura, service worker só com arquivos estáticos, aviso de nova versão e barra de abas no celular.
- App nativo para Android e iPhone (Expo SDK 58) em `mobile/`, com a API `/api/mobile` e login por token.
- Assistente com IA em quatro modos (desligado em produção até a AI Gateway ser liberada).

### Alterado
- Modo "ver como" usa a própria conta do administrador no papel escolhido; a página não pula mais para o topo ao trocar.

### Corrigido
- Implantação: a Vercel ignora só a pasta `mobile/` da raiz, e não a API `/api/mobile`.
- App: sem oferta de instalar dentro do próprio app; ajustes da análise de desempenho.

## [1.2.0] - 2026-11-26

### Adicionado
- Mercado por área (20 áreas) e análise de perfil sem cadastro (`POST /api/match`).
- Vagas honestas: salário obrigatório, validade de 30 dias, selo Responde candidatos e aviso de 14 dias sem resposta.
- Quem viu meu currículo.
- QR code do site.
- Dez diferenciais: antigolpe e denúncia, vaga de iniciante sem exigência de experiência, cotas de Aprendiz e PcD, provas de habilidade, projetos confirmados por professor, recusa com motivo e cursos, estimativa de deslocamento pelo CEP, WhatsApp com autorização, acompanhamento de 30, 60 e 90 dias e guia do primeiro emprego.
- Notificações clicáveis e sino com contador no topo.

### Alterado
- Páginas públicas geradas de antemão e servidas pela CDN; página inicial de visitante sem passar pelo middleware.
- Assistente desligado por padrão.

### Corrigido
- Correções da revisão geral do site e da demonstração dos diferenciais.

## [1.1.0] - 2026-11-25

### Adicionado
- Modo "ver como" do administrador (visitante, candidato ou empresa).
- Rota `/api/health` (banco e limitador).
- Temas: sete paletas, modo claro e escuro e tema personalizado.
- Assistente com IA (primeira versão).
- SEO: sitemap, robots, prévias de link e dados estruturados `JobPosting`.

### Alterado
- Navegação mais rápida: layouts persistentes, telas de carregamento, cache de dados públicos e pré-carregamento.
- Página inicial revisada e telas de acesso no visual novo.

### Corrigido
- Datas vindas do cache (os cartões de vaga quebraram por cerca de 15 minutos em produção).

## [1.0.0] - 2026-11-24

### Adicionado
- Primeira versão publicada em https://nautiwork.vercel.app: cadastro de candidatos e empresas, perfil e currículo, vagas, candidaturas com compatibilidade por regras e histórico de etapas, notificações, suporte, área administrativa e moderação.
- Aba Início, menu da conta e janela de Configurações.
- Integração contínua no GitHub Actions.
- LGPD: termos e política, aceite registrado, exportação dos dados e exclusão da conta.
- Monitoramento de erros com Sentry.
- Radar de empresas e tela de login ilustrada.

