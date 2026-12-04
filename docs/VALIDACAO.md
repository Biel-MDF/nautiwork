# Validação

## Rodada de 04/12/2026 (versão 1.6.1)

Node 22, PostgreSQL 16 local, build de produção, servidor em `localhost:3000` com `MAIL_DEV_OUTBOX`. Todos os comandos foram rodados de fato.

| Etapa | Comando | Resultado |
|---|---|---|
| Schema | `npx prisma validate` | válido; 22 modelos, 9 enumerações, 10 migrations |
| Tipos | `npx tsc --noEmit` | 0 erros |
| Lint | `npm run lint` (`--max-warnings=0`) | sem avisos |
| Unitários | `npm test` | 112/112 em 14 arquivos |
| Integração | `npm run test:integration` | 71/71 em 7 arquivos |
| Build | `npm run build` | ok |
| Fluxo HTTP | `npm run test:smoke` (assistente desligado, padrão) | 238/238 na versão 1.8.0 (236 na 1.7.0, 233 na 1.6.1), incluindo e-mail, PWA, API do app, leitura de currículo, Manual, slogan e arte da marca |
| Dependências | `npm audit` no site e em `mobile/` | 0 vulnerabilidades nos dois (o `cross-spawn` foi atualizado para 7.1.2 com `npm audit fix`) |

Observação: o teste de fluxo precisa que `APP_URL` e `BASE_URL` apontem para o mesmo endereço; com o servidor em outra porta, a checagem "link de redefinição usa APP_URL" falha por configuração, não por defeito.

## Rodada de 29/11/2026 (site, app instalável e app nativo)

Node 22, PostgreSQL 16 local, build de produção. Todos os comandos foram rodados de fato.

| Etapa | Comando | Resultado |
|---|---|---|
| Schema | `npx prisma validate` | válido; 22 modelos, 10 migrations |
| Tipos | `npx tsc --noEmit` | 0 erros |
| Lint | `npm run lint` (`--max-warnings=0`) | sem avisos |
| Unitários | `npm test` | 103/103 |
| Integração | `npm run test:integration` | 68/68 |
| Build | `npm run build` | ok |
| Fluxo HTTP | `npm run test:smoke` (assistente desligado, padrão) | 204/204, incluindo PWA, API do app e o cookie do site recusado em `/api/mobile` |
| Otimizador de imagem | `GET /_next/image` | 404 |
| Dependências | `npm audit` no site e em `mobile/` | 0 vulnerabilidades nos dois |
| App nativo | `npx tsc --noEmit`, `npx expo lint`, `npx expo install --check`, `npx expo export --platform web` | sem erros; dependências na versão do SDK 58 |

**App nativo em uso** (versão web do Expo no Chrome, tela de 390 × 844, CPU 4 vezes mais lenta, logado como a candidata demo):

| Tela | Chamadas à API | Rolagem |
|---|---|---|
| Vagas | 3: a conta, a primeira página e a segunda, carregada ao rolar (o navegador soma uma pré-checagem de CORS a cada uma, que não existe no celular) | 60 quadros/s, pior quadro 33 ms |
| Vaga | 1 além da conta | 61 quadros/s, pior quadro 17 ms |
| Candidaturas, Avisos, Salvas | 1 além da conta | sem rolagem (lista curta) |
| Conta | só a conta | 61 quadros/s |

Nenhuma chamada repetida e nenhum erro no console, logado ou como visitante. Fluxos conferidos: busca enquanto digita (uma busca só, depois de parar de digitar), salvar na vaga e voltar (o cartão muda sem recarregar a lista), visitante nas abas que pedem login.

**App instalável:** em `/app`, o botão de instalar aparece no navegador e some com `?origem=app`; o link do rodapé também some na mesma sessão. Páginas principais no celular simulado: maior conteúdo entre 0,2 e 0,55 s e nenhum deslocamento de layout (CLS 0).

**Não validado nesta rodada:** app nativo e site instalado num aparelho real; resposta real do assistente (desligado, depende da Vercel AI Gateway).

## Rodada de 23/11/2026 (primeira versão)

Executada em 23/11/2026 com Node 22, npm 10 e PostgreSQL 16 local, a partir de um build limpo. Todos os comandos foram rodados de fato.

| Etapa | Comando | Resultado |
|---|---|---|
| Schema | `npx prisma validate` | válido |
| Migrations | `npx prisma migrate deploy` | 3 migrations: `init`, `user_image`, `email_tokens_session_version` |
| Seed | `npm run db:seed` | ok; pode ser rodado de novo sem erro |
| Tipos | `npx tsc --noEmit` | 0 erros |
| Lint | `npm run lint` (ESLint direto, `--max-warnings=0`) | sem avisos |
| Unitários | `npm test` | 24/24 |
| Integração | `npm run test:integration` | 25/25 |
| Build | `npm run build` (Next 15.5.29) | ok; único aviso: `jose` no Edge (ver README) |
| Desenvolvimento | `npm run dev` | páginas respondem 200; e-mail aparece no console sem chave do Resend |
| Fluxo HTTP | `npm run test:smoke` com `MAIL_DEV_OUTBOX` | 111/111 |
| Otimizador de imagem | `GET /_next/image` | 404 (desligado) |
| Responsividade e acessibilidade | Chrome headless em 320, 360, 768 e 1280 px; 29 páginas; 3 papéis | sem overflow horizontal; campos com rótulo; imagens com `alt`; botões e links com nome; um `h1` por página; alvos de toque com 40 px ou mais |
| Dependências | `npm audit` | 0 vulnerabilidades |

Para confirmar que os testes de integração detectam falhas, as checagens de dono foram removidas de propósito em dois serviços: os testes correspondentes falharam e voltaram a passar depois da restauração. O lint também foi testado com um arquivo de prova (`<img>` sem `alt`) e acusou o problema.

## Produção (https://nautiwork.vercel.app), 24/11/2026
| Etapa | Resultado |
|---|---|
| Build na Vercel | ok; 3 migrations aplicadas no Neon; seed executado uma vez com senhas aleatórias |
| Teste de fluxo HTTP contra a produção | 92/92 (fluxos de e-mail pulados: não há caixa de saída de teste em produção) |
| Limpeza | contas criadas pelo teste desativadas; não aparecem nas páginas públicas |
| `/_next/image` | 404 |

## Não validado
- Envio real pelo Resend e contador real no Upstash: não há chaves no ambiente. As chamadas foram testadas com respostas simuladas.
- Envio de e-mail em produção (falta a chave do Resend).
- Aparelhos reais e leitor de tela.

## Correções feitas durante as validações
- `prisma/schema.prisma` tinha `generator`, `datasource` e `enum` em uma linha só, formato que o Prisma não aceita. Os cerca de 50 erros de `tsc` eram consequência disso.
- O projeto não tinha `prisma/migrations`; a migration inicial foi criada.
- Barra de navegação estourava a tela em 320 px; abaixo de 360 px a logo mostra só o símbolo.
- Campo de envio de arquivo com 38 px de altura ajustado para 44 px.
- Saudação do painel mostrava "Olá, [Demo]"; marcações entre colchetes agora são ignoradas.
