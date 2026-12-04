# Segurança e dependências

Situação em 04/12/2026: `npm audit` (incluindo dependências de desenvolvimento) retorna **0 vulnerabilidades** no site e no app nativo (`mobile/`). No app, o `minimatch` usado pelo `@expo/fingerprint` (ferramenta de build do Expo) foi forçado para 11.0.9 pelo campo `overrides` do `mobile/package.json`, para fechar a GHSA-g3hv-75wg-m249. No site, o `cross-spawn` (usado pelo ESLint e pelo `@ai-sdk/mcp`) foi atualizado de 7.0.6 para 7.1.2 com `npm audit fix` em 04/12/2026, para fechar a GHSA-ghv9-86vm-4v8m e a GHSA-m6qr-m48x-3xhh (só afetam Windows).

## Atualizações feitas

| Pacote | Antes | Agora | Motivo |
|---|---|---|---|
| next | 14.2.18 | 15.5.29 | A linha 14 não recebe mais correções. A 15.5.29 é a versão de manutenção da linha 15 e fecha as falhas de Server Components, Server Actions, middleware e otimizador de imagem apontadas pelo audit. |
| react, react-dom | 18 | 19 | Exigido pelo App Router do Next 15. |
| eslint-config-next | 14.2.18 | 15.5.29 | Acompanhar o Next; fecha as falhas de `glob` e `minimatch`. |
| next-auth | 5.0.0-beta.25 | 5.0.0-beta.32 | Fecha falha crítica (checagem de sessão que "falha aberta" em erro de configuração) e outras do `@auth/core`. |
| zod | 3.25 | 4.6.7 | Consumo de memória ao validar coleções grandes, corrigido só no Zod 4. Uma linha precisou mudar (`errorMap` virou `error`). |
| vitest | 2.1 | 5.1.1 | Falhas no Vite, esbuild e tinypool (só desenvolvimento). Exige Node 22.12 ou mais novo. |
| postcss (dentro do next) | 8.4.31 | 8.5.33 | O Next 15.5.29 fixa uma versão antiga. Forçada pelo campo `overrides` do `package.json`; o CSS gerado foi conferido depois. |

Por que Next 15.5 e não 16: o 16 troca o `middleware.ts` por `proxy.ts`, remove o `next lint` e muda o empacotador padrão. Seria mais mudança do que a correção exige, e a 15.5 segue recebendo correções.

Mudanças de código da migração: `params` e `searchParams` passaram a ser assíncronos em todas as páginas e rotas (13 arquivos), e o lint passou a rodar pelo ESLint direto (`next lint` está obsoleto).

## Mitigação mantida

`images: { unoptimized: true }` no `next.config.mjs`. O otimizador de imagem fica desligado: `next/image` (usado só na página `/app`) entrega o arquivo como está, e o endpoint `/_next/image` responde 404 e sai da superfície de ataque.

## Medidas no código

- **Senhas:** bcrypt (custo 12); limite de tentativas no login, no cadastro, na troca e na recuperação de senha.
- **Sessões:** JWT com versão conferida no banco a cada requisição. Conta desativada ou senha trocada ou redefinida derrubam todas as sessões abertas.
- **Tokens de e-mail:**
  - 32 bytes aleatórios, guardados só como hash SHA-256.
  - De uso único (marcação atômica, testada com duas requisições simultâneas) e com validade: 1 hora para senha, 24 horas para confirmação.
  - Um pedido novo invalida o anterior.
- **Links nos e-mails:** sempre montados a partir de `APP_URL` em produção. Montar a partir do cabeçalho `Host` permitiria que um atacante forjasse o Host e recebesse o token de outra pessoa.
- **"Esqueci a senha":** mesma resposta para e-mail cadastrado ou não, e nenhum envio para conta desativada.
- **Logs:** em produção sem chave do Resend, o aviso no log não inclui o link.
- **Autorização:** refeita no servidor em toda página e API, com checagem de propriedade nos serviços.
- **Upload:**
  - Tipo conferido pelos bytes do arquivo (SVG recusado, porque pode conter script).
  - Limite de 1 MB checado antes e depois de ler o corpo.
  - Resposta com `nosniff` e CSP restritiva.
- **Links externos do perfil da empresa:** só `http://` e `https://`, com `rel="noopener noreferrer nofollow"`.
- **HTML dos e-mails:** os dados do usuário são escapados (testado com `<script>` no nome).
- **Login do app nativo:**
  - Token JWT de 30 dias, assinado com uma chave própria derivada do `AUTH_SECRET`: um token do app não vale como sessão do site, e um token assinado com o segredo do site é recusado pelo app (testado em `src/tests/mobile-token.test.ts`).
  - Leva a `sessionVersion`: trocar ou redefinir a senha, ou desativar a conta, derruba o app junto com o site.
  - Guardado no cofre do sistema (Keychain no iPhone, Keystore no Android), nunca em arquivo comum.
  - Mesmo limite de tentativas do login do site por e-mail, mais 30 por IP; a senha é comparada mesmo quando o e-mail não existe, para o tempo de resposta não revelar contas.
- **API do app (`/api/mobile`) com CORS aberto:** o middleware retira o cookie do site dessas requisições e recusa escrita sem o token. Um site qualquer pode chamar essa API, mas nunca com a sessão de quem está no navegador (testado: com cookie e sem token, a resposta é 401).
- **App instalável (PWA):** o service worker guarda só arquivos estáticos e a tela sem conexão. Páginas e `/api` nunca ficam no aparelho, então nada pessoal sobra num celular emprestado.
- **Cabeçalhos de segurança** em todas as respostas: CSP com `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'` e `object-src 'none'`; `X-Frame-Options: DENY`; `nosniff`; `Referrer-Policy`; `Permissions-Policy`; sem `X-Powered-By`.
- **Imperador:** só pode existir um (índice único parcial no banco); só ele desativa ou reativa contas (de qualquer perfil) e ninguém o desativa. Administradores recebem 403 ao tentar.
- **Entrar com o Google:** só entra quem tem o e-mail confirmado pelo Google (`email_verified`); a conta com o mesmo e-mail é usada (nunca uma segunda conta), e conta desativada continua bloqueada. As chaves ficam nas variáveis da Vercel. No app, o navegador do sistema devolve um código de 2 minutos, de uso único e preso ao SHA-256 de um segredo gerado no aparelho (como no PKCE): quem interceptar o endereço `nautiwork://` não consegue trocar o código. O endereço de volta só aceita os esquemas do app (`nautiwork://`, `exp://`), e a sessão do site aberta para o login é apagada nesse navegador.
- **Leitura de currículo:** o arquivo (PDF ou imagem, conferido pelo tipo, até 4 MB e 6 páginas) é lido em memória e descartado; nada é gravado na leitura. A gravação é outra chamada, só com os itens marcados, validada como os formulários comuns e sem trocar campo já preenchido. O OCR roda no próprio servidor (tesseract.js, modelo de português do pacote), sem enviar a foto a terceiros.
- **Assistente com IA (desligado):**
  - Ferramentas só de leitura, executadas no servidor com a permissão de quem pergunta; o modelo nunca escolhe de quem são os dados. Ferramentas de outro perfil ou modo nem são oferecidas (testado com o modelo tentando chamá-las).
  - Dados mínimos ao provedor de IA: nada de e-mail, telefone, WhatsApp, CEP, foto ou senha; candidatos aparecem para a empresa só pelo primeiro nome. O modo empresa proíbe usar idade, gênero, origem, deficiência ou aparência.
  - Texto de vagas e empresas pode trazer instruções escondidas (injeção de prompt). Como as ferramentas não alteram nada e só enxergam os dados da própria pessoa, o pior efeito é uma resposta enganosa, não um vazamento.
  - Respostas renderizadas sem HTML: só caminhos internos (`/jobs/...`) viram links.
  - Custo controlado: limite de perguntas por IP e por conta, histórico cortado nas 16 últimas mensagens, até 6 etapas e 2.000 tokens por resposta. O modelo de roteiro dos testes (`ASSISTANT_MOCK`) não liga em produção.

## Pontos em aberto

- O assistente não tem orçamento próprio no código: quando for ligado com um modelo pago, o teto de gasto deve ser definido na Vercel AI Gateway (budget). Sem Upstash, o limite de perguntas também é por instância.
- O token do app vale 30 dias e não há lista de tokens para revogar um só aparelho: sair no app apaga o token do aparelho, e trocar a senha derruba todos.
- O "esqueci a senha" pode responder em tempos diferentes quando a conta existe, porque há envio de e-mail. Isso dá margem para descobrir se um e-mail está cadastrado. Uma fila de envio resolveria.
- Sem Upstash configurado, o limite de tentativas é por instância e se baseia em `x-forwarded-for`, que só é confiável atrás de um proxy que reescreva o cabeçalho (a Vercel faz isso).
