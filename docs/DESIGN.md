# Identidade visual: tema "sonar"

O Nautiwork tem nome e logo náuticos. O visual trata a plataforma como o painel de um instrumento de navegação no fundo do mar: escuro, preciso e luminoso, sem neon decorativo.

## Temas

O site tem sete paletas (Oceano, Lagoa, Alga, Farol, Âmbar, Anêmona e Abissal), cada uma em modo escuro e claro, mais a opção "Sistema", que segue o aparelho, e um tema personalizado ("Meu tema"). A pessoa escolhe pelo botão de aparência no topo (também na tela de login), em Configurações > Aparência ou na página `/aparencia`. A escolha fica no `localStorage` do aparelho; o padrão é Oceano escuro.

- **Escuro:** mantém a base original (fundo quase preto com o tom da paleta), com brilhos e ondas de luz discretos e botão principal em degradê.
- **Claro:** fundo em tom pastel da paleta, brilhos coloridos nos cantos, ondas de luz à direita, cartões translúcidos e botão principal em degradê.
- **Meu tema:** uma tabela com quatro linhas (Fundo e texto, Destaque, Brilho, Sucesso) e uma coluna por paleta; cada linha escolhe de qual paleta vem aquele grupo de cores. Os grupos foram separados de modo que qualquer combinação mantenha o contraste.
- **Fonte única:** `src/lib/themes.ts` guarda os valores de cada papel por paleta e modo, gera o CSS das variáveis (`--c-<papel>`, em canais RGB), o CSS do tema personalizado e o script que aplica a escolha no `<html>` antes da primeira pintura, sem piscar o tema errado.
- **Papéis novos:** `accent` e `accentb` (início e fim do degradê do botão principal), `onaccent` (texto sobre ele) e `accent2` (cor dos brilhos decorativos). `tide` continua sendo a cor de links e destaques em texto.
- **Contraste:** `src/tests/themes.test.ts` confere as 14 combinações prontas e as 2.401 combinações do tema personalizado nos dois modos (texto 7:1 sobre fundo e cartão, texto secundário a 60% com 4,5:1, links e texto do botão com 4,5:1, borda de campo com 3:1). A menor opacidade de texto usada no site é 60%.

## Paleta (Oceano escuro, o tema original)

| Papel | Token Tailwind | Cor | Uso |
|---|---|---|---|
| Fossa | `fossa` | `#030A1A` | fundo da página |
| Casco | `casco` | `#071631` | painéis e cartões |
| Superfície elevada | `foam` | `#0D2347` | etiquetas, item de menu ativo |
| Corrente | `mist` | `#1A3866` | bordas de painéis e divisórias |
| Borda de campo | `line` | `#4269A1` | bordas de campos de formulário (3:1 contra todos os fundos) |
| Texto | `abyss` | `#E3EDFB` | texto principal; secundário com 60% a 90% de opacidade |
| Sonar | `tide` | `#5CB8FF` | ações, links, foco |
| Sonar claro | `deep` | `#9CD3FF` | hover, iniciais |
| Bioluz | `reef` | `#3DE3C3` | compatibilidade alta, sucesso |
| Coral | `coral` | `#FF8270` | erro, recusa |

Os nomes antigos dos tokens foram mantidos como papéis, para que todas as páginas herdassem o tema.

## Tipografia
- Sora (500, 600, 700): títulos.
- IBM Plex Sans (400, 500, 600): texto e interface.
- Números (salários, porcentagens, contagens) com algarismos tabulares (`.tabular`).

## Raios
Painéis 16 px (`rounded-panel`), controles 10 px (`rounded-control`), etiquetas 6 px, selos de status totalmente arredondados.

## Elementos de assinatura
- **Sonar da página inicial** (`src/components/Sonar.tsx`): cada ponto é uma vaga ativa real; a distância do centro indica a idade da vaga. O feixe dá uma volta linear de 2,6 s ao carregar e cada ponto acende quando ele passa. Com "reduzir movimento" ativado no sistema, tudo aparece parado e aceso. Cada ponto é um link com nome acessível e mostra título e empresa no foco ou no hover.
- **Anel de compatibilidade** (`ScoreRing` em `src/components/ui.tsx`): o arco cobre a porcentagem; bioluz a partir de 60%, sonar entre 30% e 59%.
- **Linha do tempo da candidatura**: etapas em sequência, com a atual acesa.

## Acessibilidade verificada
- Contraste WCAG calculado para todas as combinações de texto e fundo: o menor texto fica em 5,3:1 (mínimo exigido: 4,5:1); placeholders em 5,4:1; bordas de campos 3,2:1 ou mais.
- Auditoria automática no Chrome em 320, 360, 768 e 1280 px, 29 páginas e 3 papéis: sem overflow horizontal, campos com rótulo, imagens com `alt`, botões e links com nome, um `h1` por página, alvos de toque com 40 px ou mais.
- Foco visível em todos os controles; `color-scheme: dark` para que os controles nativos sigam o tema.

## App instalável (PWA)
- **Ícones e telas de abertura:** o símbolo da onda em azul sonar sobre fundo azul-escuro com brilho no topo. Telas de abertura geradas para 14 tamanhos de iPhone e iPad (`public/splash/`), porque o iOS não monta uma sozinho e abriria em branco.
- **Barra de abas inferior** (`components/BottomNav.tsx`, só no celular): Início, Vagas, Empresas, Mercado e Painel (ou Entrar). A aba atual fica em sonar com fundo suave; o Painel mostra o número de avisos novos. Some quando o teclado abre.
- **Área segura:** topo, login e barras fixas respeitam a barra de status e a barra de gestos do iPhone.
- **Toque:** sem o destaque azul do navegador, sem a espera do zoom por duplo toque e, no app instalado, sem o "elástico" ao puxar a página.

## App nativo (`mobile/`)
Mesmas cores do tema Oceano escuro (`mobile/src/theme.ts`), o mesmo símbolo desenhado em SVG e ícones Ionicons.
- **Abas:** Vagas, Candidaturas, Avisos (com contador em coral) e Conta.
- **Cartão de vaga:** logotipo ou iniciais da empresa, título, local, modalidade, contrato, salário em destaque, até três habilidades e a idade da vaga. Com login, a compatibilidade num círculo (bioluz a partir de 60% e sonar entre 30% e 59%, as mesmas faixas do site) e o marcador de vaga salva.
- **Tela da vaga:** compatibilidade critério por critério com barras, habilidades que faltam em coral, aviso contra golpes e barra fixa embaixo com salvar e candidatar-se.
- **Candidaturas:** etapa atual em etiqueta colorida e uma barra de progresso de cinco passos.
- **Tela de abertura e ícone adaptativo do Android** gerados a partir do mesmo símbolo (`mobile/assets/`).

## Slogan

"Sua carreira em um oceano de **possibilidades**." Itálico, na cor de destaque do tema (`text-tide`), com a última palavra em negrito, como na arte oficial da marca. No site, a classe `.slogan` (em `globals.css`) e o componente `src/components/Slogan.tsx`; no app, `Slogan` em `mobile/src/components/Logo.tsx`. A frase vem de `src/lib/brand.ts` e `mobile/src/lib/brand.ts`: mude nos dois lugares.

## Arte da marca

A arte oficial (símbolo com ondas, "NAUTIWORK" e o slogan sobre ondas azuis) aparece no topo da página inicial do site e da aba Vagas do app. Foi recortada da original (1672 × 941) para uma faixa de 1480 × 780, mantendo as ondas das bordas e o slogan inteiro. Fica num cartão com fundo branco, borda (`border-line`), cantos de 16 px e sombra, para funcionar igual no tema claro e no escuro. No site, até 600 px de largura (`.brand-banner`), em WebP de 720 e 1440 px escolhido pelo `srcset`; no app, JPEG de 1080 px pelo `expo-image`. O texto alternativo é "Nautiwork. Sua carreira em um oceano de possibilidades.". Como a arte já traz o slogan, a linha de slogan em texto saiu da abertura do início (continua no rodapé, no acesso, em Sobre e no Manual).

