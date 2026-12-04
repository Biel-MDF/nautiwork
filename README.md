# Nautiwork

Site: https://nautiwork.vercel.app · Código: https://github.com/Biel-MDF/nautiwork · Manual: https://nautiwork.vercel.app/manual

Slogan: *Sua carreira em um oceano de **possibilidades**.*

Versão atual: **1.8.1** (04/12/2026). Contato e suporte: nautiwork.br@gmail.com. O que mudou em cada versão está em [`CHANGELOG.md`](CHANGELOG.md). A documentação técnica completa (requisitos, arquitetura, regras de negócio, API, segurança, testes e operação) é mantida no documento do projeto; os arquivos de `docs/` são o recorte técnico de cada assunto.

Plataforma de empregabilidade (projeto de TCC) que conecta candidatos e empresas: perfil profissional e currículo, busca de vagas, candidatura, acompanhamento de status e gestão de recrutamento. Funciona no navegador, como app instalável pelo próprio site (PWA) e tem um app nativo para Android e iPhone em `mobile/` (React Native com Expo, não publicado nas lojas).

## Tecnologias
Next.js 15.5.29 (App Router), React 19, TypeScript, Tailwind CSS 3, PostgreSQL, Prisma 5, Auth.js (next-auth 5.0.0-beta.32, credenciais + JWT), Zod 4, Vitest 5, bcryptjs, jose (token do app), AI SDK 7 (assistente, pela Vercel AI Gateway), Sentry. E-mail pelo Resend e limite de tentativas pelo Upstash Redis, ambos opcionais e chamados por HTTP, sem SDK.

App nativo (`mobile/`): Expo SDK 58, React Native 0.88.1, expo-router, expo-secure-store, expo-image, react-native-svg.

## Funcionalidades
- Cadastro, login e logout; entrar com o Google (site e app, quando `AUTH_GOOGLE_ID` e `AUTH_GOOGLE_SECRET` estão configurados: só e-mail confirmado pelo Google, liga à conta com o mesmo e-mail ou cria uma de candidato); senhas com bcrypt; sessão JWT conferida no banco a cada requisição (conta ativa e versão de sessão).
- Confirmação de e-mail (link enviado no cadastro, reenvio pelo painel) e recuperação de senha por e-mail (link de uso único, válido por 1 hora). A resposta de "esqueci a senha" é a mesma exista ou não a conta.
- Trocar ou redefinir a senha encerra todas as sessões abertas.
- Limite de tentativas em cadastro, login, troca e recuperação de senha e confirmação de e-mail: compartilhado entre instâncias quando o Upstash está configurado; em memória quando não está.
- Três perfis (candidato, empresa, administrador) com autorização no servidor (`src/lib/rbac.ts`) e middleware como primeira barreira.
- **Candidato:** perfil e habilidades; currículo com formação e experiência (adicionar, editar, excluir); **leitura do currículo em PDF ou foto** (site e app, por regras, sem IA: `src/modules/resume-reader/`): mostra só o que falta no perfil, a pessoa corrige e marca o que entra, nada é salvo antes disso e o arquivo é lido em memória e descartado; prazo de resposta de 14 dias em cada candidatura ("Resposta prevista até" ou aviso de prazo vencido); foto; nome e senha; busca e filtros de vagas; vagas salvas; candidatura sem duplicidade; retirada; histórico de status; notificações com "marcar como lida".
- **Vagas:** lista compacta (uma linha por vaga, detalhes ao lado no computador), cartões, grade ou lista, e ordenação por mais recentes, maior salário ou mais compatíveis (esta só para candidato com perfil), junto dos filtros.
- **Empresa:** perfil editável (nome, descrição, área, site, cidade) e logotipo; criar, editar, pausar, reativar e encerrar vagas; candidaturas ordenadas por compatibilidade; atualização de status; lista de candidatos que se candidataram às suas vagas, com busca; notificações.
- **Administrador:** métricas, listas de contas e empresas, moderação de vagas, suporte e "ver como". Desativar ou reativar contas é só do Imperador; o painel mostra o que administradores podem e não podem fazer (`src/modules/admin-permissions.ts`).
- **Compatibilidade por regras** (`src/modules/compatibility.ts`): habilidades 50, área 20, modalidade 10, cidade 10, experiência 10; critérios sem dado são ignorados e os pesos renormalizados. Sem IA.
- **Imagens:** foto e logotipo em PNG, JPEG ou WebP, até 1 MB, gravados no próprio PostgreSQL (tabela `UserImage`). O formato é conferido pelos bytes do arquivo, não pela extensão. Logotipo de empresa é público; foto de candidato só aparece para o próprio candidato, para administradores e para empresas que receberam candidatura dele.
- Notificações gravadas no banco (não são em tempo real) e, para quem deixa ligado nas Configurações, também enviadas por e-mail. O sino no topo mostra as 8 mais recentes; cada aviso leva à página certa (vaga, candidatura, pedido de suporte).
- **Menu da conta:** avatar no canto superior direito (foto ou inicial colorida) com Meu painel, Configurações de perfil, Configurações (janela com Conta, Foto, Segurança, Notificações e Privacidade), Suporte e Sair.
- **LGPD:** páginas de Política de Privacidade (`/privacidade`) e Termos de Uso (`/termos`); aceite obrigatório no cadastro, com data e versão gravadas (`termsAcceptedAt`, `termsVersion`; versão em `src/lib/legal.ts`); em Configurações, Privacidade: baixar os próprios dados em JSON e excluir a conta (senha + palavra EXCLUIR). A exclusão apaga tudo em cascata; se for empresa, os candidatos com processo em andamento são avisados. Administrador não se exclui por ali.
- **Monitoramento de erros (Sentry):** erros do servidor, das rotas de API e das telas vão para o Sentry quando `NEXT_PUBLIC_SENTRY_DSN` existe; sem ele o SDK fica desligado. Sem gravação de sessão e sem dados pessoais (`sendDefaultPii: false`). Um admin confere a instalação abrindo `/api/admin/sentry-test`.
- **Modo de visualização do admin:** no painel do admin ou no menu da conta, "Ver o site como" visitante, candidato ou empresa. A visão usa a **própria conta do admin** no papel escolhido: na primeira vez é criado um perfil de candidato e um de empresa ligados a ela, que não aparecem nas listas públicas. As ações feitas na visão valem e ficam nesses perfis. O cookie `nw_view` é de sessão, só vale para admin e é apagado a cada login e logout, então a visão de admin sempre volta.
- **Imperador:** um único administrador maior (`User.emperor`, garantido por índice único parcial no banco), com coroa dourada no menu e no painel. Só o Imperador desativa ou reativa contas (candidatos, empresas e administradores), e ninguém desativa o Imperador. Na conta dele o painel se chama "Painel do Imperador" em todos os menus, no site e no app, e só ele usa as paletas de cores e o tema personalizado. É a conta `ga14012009@gmail.com`, definida pela migration `20261128120000_emperor`.
- **SEO:** `sitemap.xml` e `robots.txt` gerados; título, descrição e prévia de link por vaga e por empresa; dados estruturados `JobPosting` para o Google for Jobs. Vagas e empresas da demonstração ficam com `noindex` e fora do sitemap (vaga fictícia no Google é spam).
- **Assistente com IA (desligado por enquanto):** tela `/assistente` e botão flutuante, com quatro modos: vagas e carreira, revisão de currículo, simulado de entrevista e ajuda para empresas (anúncio de vaga e resumo dos candidatos, sem usar idade, gênero, origem, deficiência ou aparência). Cada perfil só vê os modos que fazem sentido para ele. As ferramentas (`src/modules/assistant/`) são só de leitura, rodam no servidor com a permissão de quem pergunta e nunca mandam e-mail, telefone, WhatsApp ou CEP ao modelo. Fica **desligado** até a Vercel AI Gateway ser liberada na conta (verificação com cartão) ou até trocar para um provedor gratuito: com `NEXT_PUBLIC_ASSISTANT` diferente de `1`, somem o botão, os links, o atalho do app e o sitemap, e `/assistente` leva ao início.
- **Contra vaga falsa e vaga fantasma:** salário visível na busca, denúncia de vaga suspeita (análise do admin), aviso "nenhuma empresa séria cobra para contratar", vaga pausada sozinha se a empresa não confirmar em 30 dias, aviso ao candidato depois de 14 dias sem resposta e taxa de resposta de cada empresa (`src/modules/hiring.ts`, `job-safety.ts`).
- **Para quem está começando:** guia `/primeiro-emprego` com checklist, vagas de Jovem Aprendiz e PcD, cotas da empresa (`/company/cotas`), provas de habilidade corrigidas no servidor (`/candidate/provas`), projetos confirmados por professor por link (`/validar-projeto/:token`), estimativa de deslocamento pelo CEP, motivo da recusa com as habilidades que faltaram, "quem viu meu currículo" e acompanhamento de 30, 60 e 90 dias depois da contratação (`/checkin/:id`).
- **Mercado (`/mercado`):** o que as vagas pedem em cada área, renda média de cada área (salário médio oficial de uma ocupação típica, do Novo CAGED pela leitura do Portal Salário, com fonte e data, ao lado da média das faixas salariais das vagas abertas aqui; `src/modules/market/salaries.ts`) e uma análise de perfil sem cadastro (`POST /api/match`, nada é gravado) que mostra também a renda média das vagas com 50% ou mais de compatibilidade.
- **Página inicial:** depois da abertura, as seções (vagas, análise, regras, explorar, começar, dúvidas) ficam numa barra de ícones, à direita no computador e no topo no celular; uma seção por vez, com o endereço `#secao-...`.
- **App instalável (PWA):** manifesto, ícones, telas de abertura do iPhone e iPad, service worker (`public/sw.js`) que guarda só arquivos estáticos e mostra `/offline` sem internet (nunca guarda páginas com dados nem `/api`), aviso "Há uma versão nova" com botão Atualizar, barra de abas inferior no celular e área segura do iPhone. A página `/app` ensina a instalar. Dentro do app (site instalado ou página aberta pelo app nativo com `?origem=app`) as ofertas de "instalar o app" somem.
- **App nativo (`mobile/`):** abas Vagas, Candidaturas, Avisos e Conta; ordenação de vagas; prazo de resposta das candidaturas; leitura do currículo por foto da câmera, da galeria ou PDF; entrar com o Google pelo navegador seguro do sistema (código curto preso a um desafio do app, como no PKCE); vaga com compatibilidade critério por critério, salvar, compartilhar e candidatar-se; vagas salvas; excluir conta. Login por token guardado no cofre do aparelho. Usa a API `/api/mobile` (ver `docs/API.md`). Como rodar e como publicaria nas lojas: `mobile/README.md`.
- **Manual Nautiwork (`/manual`):** o que a plataforma faz, por perfil, também no app (Conta, Manual Nautiwork, via `GET /api/mobile/manual`) e em PDF com a especificação técnica (`public/manual-nautiwork.pdf`). O conteúdo vem de um arquivo só, `src/content/manual.ts`; depois de mudar, gere o PDF de novo com `scripts/build-manual-pdf.mjs` (a partir de `/manual/completo`).
- **Arte da marca:** a arte oficial (logo com ondas, nome e slogan) fica no topo da página inicial do site e da aba Vagas do app, recortada em faixa e num cartão com borda e sombra (`src/components/BrandBanner.tsx`, `public/brand/nautiwork-banner-*.webp`; no app, `BrandBanner` em `mobile/src/components/Logo.tsx` e `mobile/assets/brand-banner.jpg`).
- **Slogan:** "Sua carreira em um oceano de possibilidades." no início (dentro da arte), no rodapé, nas telas de acesso, em Sobre, no Manual (site, app e PDF), no título das páginas e na descrição do app instalável; no app nativo, no login, na aba Vagas (visitante), no Manual e em Conta. A frase fica em `src/lib/brand.ts` (site) e `mobile/src/lib/brand.ts` (app) e aparece pelos componentes `Slogan`.
- **QR code (`/qr`):** com a marca e correção de erro alta, em SVG e PNG de 2000 px (`public/nautiwork-qrcode.*`).
- **Suporte:** pedidos com categoria e conversa entre usuário e equipe, fila para o administrador com filtros por status, aviso no site e por e-mail a cada resposta, limite de 5 pedidos abertos por pessoa.

## Visual
Tema "sonar", inspirado em instrumentos de navegação. Para todos: claro, escuro ou do sistema. As sete paletas e o tema personalizado ficam só para o Imperador, até segunda ordem. Paleta, tipografia, componentes de assinatura, o visual do app e as verificações de acessibilidade estão em `docs/DESIGN.md`.

## Pré-requisitos
Node.js 22.12 ou mais recente (exigido pelo Vitest 5; o Node 20 saiu de suporte em abril de 2026), npm, PostgreSQL 14 ou mais recente.

## Instalação
```bash
npm install
cp .env.example .env        # preencha DATABASE_URL, AUTH_SECRET (openssl rand -base64 32) e APP_URL
npx prisma migrate deploy   # aplica as migrations de prisma/migrations
npm run db:seed
npm run dev                 # http://localhost:3000
```
PostgreSQL rápido com Docker: `docker run -d -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=nautiwork -p 5432:5432 postgres:16`

Ao mudar o `schema.prisma`, crie uma nova migration com `npx prisma migrate dev --name descricao`.

### Variáveis de ambiente
| Variável | Obrigatória | Para quê |
|---|---|---|
| `DATABASE_URL` | sim | PostgreSQL |
| `AUTH_SECRET` | sim | Assinatura das sessões (Auth.js) |
| `APP_URL` | sim em produção | Endereço público usado nos links dos e-mails. Em produção os links nunca são montados a partir do cabeçalho `Host` (que pode ser forjado) |
| `RESEND_API_KEY`, `EMAIL_FROM` | para enviar e-mail de verdade | Conta no Resend com domínio verificado. Sem elas, em desenvolvimento os e-mails aparecem no console do servidor; em produção não são enviados |
| `SUPPORT_EMAIL` | não | Troca o destino dos avisos de novos pedidos de suporte. Sem ela, vão para o e-mail público de suporte, `nautiwork.br@gmail.com` (`SUPPORT_CONTACT_EMAIL` em `src/lib/brand.ts`, o mesmo do rodapé, dos Termos, da Privacidade e do Manual). O e-mail sai com "responder para" o usuário |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | recomendadas em produção | Limite de tentativas compartilhado entre instâncias |
| `NEXT_PUBLIC_ASSISTANT` | para ligar o assistente | `1` liga o assistente (botão, página e API). Sem ela o assistente fica desligado. Lida no build: depois de mudar, publique de novo |
| `AI_GATEWAY_API_KEY` | para o assistente fora da Vercel | Chave da Vercel AI Gateway. Na Vercel não precisa: a autenticação é feita pelo token OIDC do próprio projeto |
| `AI_GATEWAY_MODEL` | não | Modelo do assistente no formato `provedor/modelo`. Padrão: `nvidia/nemotron-3.5-lightning-free`, com `reflection/beam-free` de reserva (gratuitos, mas a Gateway exige a conta verificada). Um modelo pago, como `anthropic/claude-haiku-5.5`, precisa de créditos |
| `ASSISTANT_MOCK` | só para testes | `1` troca a IA por um modelo de roteiro, sem rede. Ignorado em produção |
| `TEST_DATABASE_URL` | só para testes | Banco descartável do `test:integration` |
| `MAIL_DEV_OUTBOX` | só para testes | Grava os e-mails em um arquivo em vez de enviar |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | para entrar com o Google | Cliente OAuth do Google Cloud (tipo "Aplicativo da Web"), com o endereço de retorno `https://<site>/api/auth/callback/google`. Sem elas o botão do Google não aparece. Lidas no build: depois de mudar, publique de novo |
| `NEXT_PUBLIC_SENTRY_DSN` | para o monitoramento de erros | Sem ela o Sentry fica desligado. `SENTRY_ORG`, `SENTRY_PROJECT` e `SENTRY_AUTH_TOKEN` enviam os source maps no build |

## Testes
| Comando | O que roda | Precisa de |
|---|---|---|
| `npm test` | 112 unitários: leitura de currículo, renda média, compatibilidade, validações, checagem de imagem, limite de tentativas, e-mail, temas (contraste), regras das vagas, provas, modos do assistente, token do app | nada |
| `npm run test:integration` | 71 de serviços (inclui o login com o Google) contra um PostgreSQL real: candidatura duplicada (inclusive simultânea), permissões entre empresas, status e histórico, currículo, notificações, senha, imagens, tokens de e-mail, diferenciais, Imperador, dados do assistente | `TEST_DATABASE_URL` no `.env` |
| `npm run test:smoke` | 239 checagens de fluxo HTTP (220 sem a parte de e-mail) contra o servidor rodando: cadastro, login, vagas, filtros, candidatura, 401/403/404/409, páginas por papel, upload, e-mail, queda de sessão, modo de visualização, PWA, API do app, leitura de currículo, Manual, assistente | servidor rodando e seed aplicado |
| `cd mobile && npm run lint && npm run typecheck` | Lint do Expo e tipos do app nativo | dependências de `mobile/` instaladas |

**Integração contínua:** `.github/workflows/ci.yml` roda tipos, lint, testes unitários, de integração (PostgreSQL em container) e o smoke test completo contra um build de produção. Um segundo job confere o app nativo: tipos, lint, dependências do Expo e empacotamento. Os dois rodam em todo push na `main` e em todo pull request. O resultado aparece na aba Actions do GitHub e como um sinal verde ou vermelho em cada commit.

O teste de integração **apaga e recria** o banco de `TEST_DATABASE_URL`. Por segurança, ele se recusa a rodar se a URL for igual a `DATABASE_URL` ou se o nome do banco não tiver "test".

Para o teste de fluxo: `npm run build && MAIL_DEV_OUTBOX=/tmp/outbox.jsonl npm start` em um terminal e `MAIL_DEV_OUTBOX=/tmp/outbox.jsonl npm run test:smoke` em outro (o mesmo arquivo nos dois). Sem `MAIL_DEV_OUTBOX`, a parte de e-mail é pulada. Use `BASE_URL` para outro endereço. Com o assistente desligado (padrão), o teste confere que ele some do site. Para testar a resposta dele sem gastar créditos, faça o build e suba o servidor com `ASSISTANT_MOCK=1` e rode o teste com `SMOKE_ASSISTANT_STREAM=1`.

## Contas de demonstração (após o seed)
Senha de todas: `Demo@12345`
- `admin@demo.nautiwork.test` (administrador)
- `mares@demo.nautiwork.test` e `farol@demo.nautiwork.test` (empresas)
- `ana@demo.nautiwork.test`, `bruno@demo.nautiwork.test`, `carla@demo.nautiwork.test` (candidatos)

As mesmas contas entram no app nativo.

Todos os dados do seed são fictícios e marcados com "[Demo]".

## Estrutura
```
prisma/            schema (22 modelos), 10 migrations e seed
scripts/           teste de fluxo HTTP (smoke-test.mjs) e seed no deploy
public/            service worker, ícones, telas de abertura, capturas do app
src/app/           páginas (51) e Route Handlers (api/, incluindo api/mobile/ do app)
src/components/    UI e formulários (client)
src/modules/       regras de negócio (vagas, candidaturas, currículo, conta, imagens, compatibilidade, diferenciais, app, assistente)
src/lib/           auth, rbac, token do app, validações (Zod), db, erros, temas
src/tests/         testes unitários; src/tests/integration/ com os de banco
mobile/            app nativo (Expo): src/app (telas), src/lib (API, login), src/components
docs/              arquitetura, endpoints, segurança, visual e validação
CHANGELOG.md       histórico de versões
```

## Deploy
Publicado em **https://nautiwork.vercel.app** (Vercel, plano Hobby, time Noxus), com PostgreSQL do Neon provisionado pelo Marketplace da Vercel (região us-east-1).

Como está montado:
- **Build:** a Vercel roda o script `vercel-build`: `prisma generate`, `prisma migrate deploy` (pela conexão direta `DATABASE_URL_UNPOOLED`), `scripts/seed-on-deploy.mjs` e `next build`. Node 22.x.
- **Seed:** só roda com `SEED_ON_DEPLOY=1`. Foi usado uma vez, no primeiro deploy, e a variável foi removida em seguida, porque o seed apaga e recria os dados de demonstração. Em produção, as senhas das contas demo vêm de `SEED_PASSWORD` e `SEED_ADMIN_PASSWORD` (aleatórias); a senha padrão do README só vale localmente.
- **Variáveis na Vercel:** as do Neon (criadas pela integração), `AUTH_SECRET`, `APP_URL=https://nautiwork.vercel.app`, `SEED_PASSWORD` e `SEED_ADMIN_PASSWORD`.
- **`.vercelignore`:** impede o envio do `.env` local, do `.next`, do `node_modules` e da pasta `/mobile` (o app nativo não faz parte do site).
- **Assistente:** desligado (`NEXT_PUBLIC_ASSISTANT` não definida). Quando ligado, usa a Vercel AI Gateway com autenticação OIDC do projeto (sem chave); a Gateway só libera os modelos, inclusive os gratuitos, depois que a conta do time é verificada com cartão.
- **App nativo:** não é publicado. Para gerar um APK de teste ou publicar nas lojas, o passo a passo (conta Expo, EAS, taxas das lojas) está em `mobile/README.md`.
- **Configurados:** Resend (`RESEND_API_KEY`, `EMAIL_FROM` e `SUPPORT_EMAIL`, com o remetente de teste) e Upstash Redis, pela integração da Vercel. `GET /api/health` em produção responde `"rateLimit":"redis"`.

Publicação automática: o projeto na Vercel está ligado a este repositório. Cada push na `main` gera um deploy de produção; outras branches geram prévias.

O banco de produção não aceita conexão direta de fora da Vercel a partir de redes com a porta 5432 bloqueada; nesses casos, migrations e seed rodam pelo build.

Teste de fluxo contra a produção: `BASE_URL=https://nautiwork.vercel.app SEED_PASSWORD=... SEED_ADMIN_PASSWORD=... SMOKE_CLEANUP=1 npm run test:smoke`. Com `SMOKE_CLEANUP=1`, as contas criadas pelo teste são desativadas no final.

## Limitações conhecidas
- O e-mail usa o remetente de teste do Resend (`onboarding@resend.dev`), que só entrega para o dono da conta do Resend. Para enviar a qualquer usuário é preciso verificar um domínio próprio.
- Contas criadas antes do aceite dos termos (24/11/2026) não têm `termsAcceptedAt`; não há tela pedindo o aceite a elas.
- Os textos de Privacidade e Termos foram escritos para o projeto, mas não passaram por revisão jurídica.
- Com o Next 15, quando a sessão é derrubada (senha trocada) e a pessoa abre uma página protegida, o redirecionamento para o login é feito por `<meta refresh>` e não por um 307, porque a página já começou a ser enviada (`loading.tsx`). Nenhum dado da página é enviado; o teste de fluxo confere isso.
- O "esqueci a senha" responde igual para e-mail existente ou não, mas o tempo de resposta pode diferir (quando a conta existe, há envio de e-mail).
- Confirmar o e-mail não é obrigatório para usar a plataforma; o painel mostra um aviso até a confirmação.
- O `next build` mostra um aviso do pacote `jose` (dependência do Auth.js) sobre `CompressionStream` no Edge Runtime. É um alerta da análise estática: o middleware funciona e foi testado em todos os redirecionamentos.
- O `postcss` usado internamente pelo Next foi forçado para 8.5.33 (campo `overrides` do `package.json`) para fechar falhas do 8.4.31. O CSS gerado foi conferido depois da troca. Ao atualizar o Next, vale remover o override e checar se ainda é necessário.
- Imagens no banco funcionam bem no volume de um TCC; com muitos usuários, o ideal é um armazenamento de objetos (S3, Vercel Blob), o que exige credenciais externas.
- A leitura do currículo funciona com PDF que tem texto e com foto nítida. PDF escaneado precisa virar foto; currículos com colunas lado a lado ou títulos fora do comum podem ter itens trocados de lugar, por isso tudo passa pela revisão antes de salvar.
- O salário médio oficial de cada área é de uma ocupação típica (não da área inteira) e é conteúdo editorial: precisa ser revisto a cada semestre.
- O assistente está desligado até a Vercel AI Gateway ser liberada. Quando ligado, depende de um serviço externo: pode ficar indisponível, sem créditos ou errar em respostas. As ferramentas impedem que ele invente dados, mas o texto que ele escreve sobre esses dados não é conferido automaticamente.
- O app nativo foi testado pela versão web do Expo (Chrome simulando um celular, CPU 4 vezes mais lenta), não num aparelho real. Criar conta com e-mail e editar perfil e currículo abrem o site (a leitura do currículo é feita no app); os avisos não chegam por notificação no celular (aparecem ao abrir o app).
- O app instalável (PWA) não funciona sem internet além da tela de aviso: de propósito, nenhuma página com dados pessoais fica guardada no aparelho.
- Responsividade e acessibilidade básica verificadas de forma automatizada no Chrome (320, 360, 768 e 1280 px); não houve teste em aparelhos reais nem com leitor de tela.

## Próximas evoluções
Verificar um domínio próprio no Resend, liberar o assistente (verificar a Gateway ou usar um provedor gratuito), notificações no celular para o app nativo, editar perfil e currículo dentro do app, armazenamento de objetos para imagens e Next 16 quando o Auth.js v5 sair do beta.
