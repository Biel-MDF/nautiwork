# Endpoints

Todas as rotas ficam em `src/app/api/` e passam pelo `handle` (`src/lib/errors.ts`): entrada validada com Zod, erros em JSON e mensagens em português. A autorização é refeita em cada rota (`requireRole`, em `src/lib/rbac.ts`). "Logado" vale para o cookie do site e para o token do app (`Authorization: Bearer`).

## Conta e acesso

| Método | Rota | Quem | Descrição |
|---|---|---|---|
| POST | /api/register | público | Cria candidato ou empresa, com aceite dos termos |
| GET/POST | /api/auth/* | público | Auth.js (login, logout, sessão) |
| GET | /api/me | público | Quem está navegando: conta, avisos não lidos e modo de visualização. O menu do topo usa isso no navegador, para as páginas públicas poderem ser montadas de antemão |
| PATCH | /api/account | logado | `{name}` |
| DELETE | /api/account | candidato ou empresa | `{password, confirm: "EXCLUIR"}`; apaga a conta em cascata. Administrador recebe 403 |
| PUT | /api/account/password | logado | `{currentPassword, newPassword}`; encerra todas as sessões, inclusive a atual |
| PATCH | /api/account/preferences | logado | Avisos por e-mail |
| GET | /api/account/export | logado | Baixa os próprios dados em JSON (LGPD); 10 por hora |
| POST | /api/account/image | candidato ou empresa | `multipart/form-data`, campo `file`: PNG, JPEG ou WebP até 1 MB |
| DELETE | /api/account/image | candidato ou empresa | Remove a imagem |
| GET | /api/images/:userId | conforme a regra | Logotipo de empresa: público. Foto de candidato: o próprio, admin ou empresa que recebeu candidatura dele. Caso contrário, 404 |
| POST | /api/password/forgot | público | `{email}`; sempre 200 com a mesma mensagem; limite por IP e por e-mail |
| POST | /api/password/reset | público | `{token, newPassword}`; token de uso único, 1 hora; encerra as sessões |
| POST | /api/email/verify | público | `{token}`; confirma o e-mail (token de 24 horas) |
| POST | /api/email/resend | logado | Reenvia o link de confirmação (3 a cada 15 minutos) |

## Vagas e candidaturas

| Método | Rota | Quem | Descrição |
|---|---|---|---|
| GET | /api/jobs | público | Busca com filtros: q, area, mercado (área do /mercado), location, workMode, contractType, seniority, minSalary, salary, days, noExp, aprendiz, pcd, maxMin (minutos de deslocamento, com CEP), sort (`recentes`, `salario` ou `compativeis`; este só para candidato), page (20 por página) |
| POST | /api/jobs | empresa | Cria vaga |
| PATCH | /api/jobs/:id | empresa dona | Edita a vaga, ou `{status}` para pausar, reativar ou encerrar |
| POST | /api/jobs/:id/confirm | empresa dona | Confirma que a vaga segue aberta (renova os 30 dias de validade) |
| POST | /api/jobs/:id/report | logado | Denuncia vaga suspeita; 10 por dia |
| POST | /api/applications | candidato | Candidata-se (`{jobId, coverNote?}`) |
| PATCH | /api/applications/:id | empresa dona | Atualiza o status; na recusa, o motivo e as habilidades que faltaram |
| DELETE | /api/applications/:id | candidato dono | Retira a candidatura |
| POST | /api/saved-jobs | candidato | Alterna vaga salva |
| POST | /api/checkins/:id | candidato ou empresa | Responde ao acompanhamento de 30, 60 ou 90 dias depois da contratação |
| POST | /api/match | público | Análise de perfil sem cadastro (área, habilidades); nada é gravado; 30 a cada 5 minutos por IP |

## Perfil e diferenciais

| Método | Rota | Quem | Descrição |
|---|---|---|---|
| PUT | /api/profile | candidato | Perfil e habilidades |
| PUT | /api/profile/contact | candidato | WhatsApp (com autorização) e CEP (estimativa de deslocamento) |
| POST | /api/profile/educations | candidato | Adiciona formação (`{institution, course, startYear, endYear?}`) |
| PATCH/DELETE | /api/profile/educations/:id | candidato dono | Edita ou exclui formação |
| POST | /api/profile/experiences | candidato | Adiciona experiência (`{company, role, description?, startDate, endDate?}`, datas ISO) |
| PATCH/DELETE | /api/profile/experiences/:id | candidato dono | Edita ou exclui experiência |
| POST | /api/profile/resume/read | candidato | `multipart/form-data` com `file` (PDF ou JPG/PNG/WebP, até 4 MB) → `{found, missing, draft}`: só o que falta no perfil. Não grava nada; o arquivo é lido em memória. 10 leituras a cada 10 min |
| POST | /api/profile/resume/apply | candidato | Grava os itens marcados (`{headline?, about?, objective?, location?, linkedinUrl?, yearsExperience?, skills[], experiences[], educations[]}`). Nunca troca um campo já preenchido |
| POST | /api/projects | candidato | Cadastra projeto e gera o link de confirmação para o professor; 10 por dia |
| DELETE | /api/projects/:id | candidato dono | Exclui projeto |
| POST | /api/projects/validate | público (link) | O professor confirma ou recusa o projeto pelo token; 20 por hora por IP |
| POST | /api/skill-checks | candidato | Começa uma prova: devolve as questões sorteadas, sem as respostas (retoma a prova aberta) |
| POST | /api/skill-checks/:id | candidato dono | Envia as respostas; a correção é feita no servidor |
| PUT | /api/company/profile | empresa | `{name, description?, industry?, website?, location?}` |
| PUT | /api/company/compliance | empresa | Funcionários, cotas de Aprendiz e PcD e CNPJ |
| GET | /api/notifications | logado | Até 8 notificações para o sino do topo, as não lidas primeiro |
| PATCH | /api/notifications | logado | `{ids: [...]}` ou `{all: true}`; só afeta as notificações do próprio usuário |

## Suporte

| Método | Rota | Quem | Descrição |
|---|---|---|---|
| POST | /api/support | logado | Abre pedido; 5 por hora e até 5 abertos por pessoa |
| PATCH | /api/support/:id | dono ou admin | Muda o status do pedido |
| POST | /api/support/:id/messages | dono ou admin | Responde na conversa; 30 por hora |

## Administração e serviço

| Método | Rota | Quem | Descrição |
|---|---|---|---|
| PATCH | /api/admin/users/:id | admin | `{active}`. Só o Imperador mexe em administradores; o Imperador não pode ser desativado |
| PATCH | /api/admin/jobs/:id | admin | `{flagged}` |
| POST | /api/admin/view | admin | `{mode}`: `visitor`, `candidate` ou `company` liga ou troca a visão; `admin` desliga |
| GET | /api/admin/sentry-test | admin | Gera um erro de teste para conferir o Sentry |
| GET | /api/health | público | `{ok, database, rateLimit}`; 503 se o banco ou o Redis falharem. Não mostra endereços nem chaves |

## Assistente (desligado por padrão)

Com `NEXT_PUBLIC_ASSISTANT` diferente de `1`, as duas rotas respondem 404.

| Método | Rota | Quem | Descrição |
|---|---|---|---|
| GET | /api/assistant | público | `{available, role, firstName}` |
| POST | /api/assistant | público | `{messages, mode?, jobId?}`; `mode`: carreira, curriculo (candidato), entrevista (candidato ou visitante), empresa (empresa). Até 40 mensagens; as 16 mais recentes vão ao modelo. Resposta em streaming. Limite: visitante 8 a cada 5 min e 40 por dia por IP; logado 20 a cada 5 min e 150 por dia |

## API do app nativo (`/api/mobile`)

Usada pelo app em `mobile/`. Só vale o token do cabeçalho `Authorization: Bearer <token>`: o middleware retira o cookie do site dessas requisições e recusa escrita sem token (401). Por isso o CORS é aberto (`*`). As respostas trazem rótulos em português e nenhum dado de contato de outras pessoas.

| Método | Rota | Quem | Descrição |
|---|---|---|---|
| POST | /api/mobile/session | público | `{email, password}` → `{token, expiresInDays: 30}`. Limite de 8 tentativas por e-mail e 30 por IP |
| POST | /api/mobile/session/google | público | `{code, verifier}` → token do app. O código vem de `/app-login/google` (vale 2 minutos, uma vez, e só com o `verifier` cujo SHA-256 foi enviado como `ch`) |
| GET | /api/mobile/me | logado | Conta, avisos não lidos e números do candidato |
| GET | /api/mobile/jobs | público | Mesmos filtros de `/api/jobs`; com login, traz compatibilidade e vagas salvas |
| GET | /api/mobile/jobs/:id | público | Vaga completa; com login de candidato, a compatibilidade critério por critério e a candidatura, se houver |
| GET | /api/mobile/applications | candidato | Candidaturas com a etapa atual |
| GET | /api/mobile/saved | candidato | Vagas salvas que seguem no ar |
| POST | /api/mobile/saved | candidato | Alterna vaga salva (mesma regra de `/api/saved-jobs`) |
| POST | /api/mobile/apply | candidato | Candidata-se (mesma regra de `/api/applications`) |
| GET | /api/mobile/notifications | logado | Até 50 notificações |
| PATCH | /api/mobile/notifications | logado | Marca como lidas (mesma regra de `/api/notifications`) |
| POST | /api/mobile/resume/read e /api/mobile/resume/apply | candidato | Mesmas regras de `/api/profile/resume/*` |
| GET | /api/mobile/manual | público | Conteúdo do Manual Nautiwork (mesma fonte de `/manual`, `src/content/manual.ts`) |
| DELETE | /api/mobile/account | candidato ou empresa | Exclui a conta (mesma regra de `/api/account`) |

Erros: JSON `{error, fields?}` com 400, 401, 403, 404, 409, 413 (imagem grande), 415 (formato não aceito), 422, 429, 500 ou 503. Falhas da IA durante a resposta do assistente chegam no próprio streaming, já traduzidas.

## Rotas fora de `/api`

| Método | Rota | Descrição |
|---|---|---|
| GET | /qr/:file | QR code do site (`nautiwork.svg` ou `nautiwork.png`) |
| POST | /sentry-tunnel | Repassa ao Sentry os eventos de erro do navegador |
| GET | /app-login/google | Começa o login do app com o Google: recebe o desafio (`ch`) e o endereço de volta do app, passa pelo Google e devolve um código de 2 minutos para `POST /api/mobile/session/google` |
