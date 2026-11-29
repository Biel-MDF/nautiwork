# Nautiwork: app de celular

App nativo (Android e iPhone) feito com React Native e Expo. Usa a mesma API, as mesmas contas e as mesmas regras do site.

## O que tem

- **Vagas:** busca, filtros rápidos (remoto, estágio, sem experiência, júnior, Jovem Aprendiz, PcD, com salário), rolagem infinita e "puxar para atualizar".
- **Vaga:** compatibilidade com o perfil, critério por critério, e as habilidades que faltam. Também dá para salvar, compartilhar e se candidatar com mensagem opcional.
- **Candidaturas:** a etapa atual de cada uma, com barra de progresso.
- **Avisos:** lista completa, marcar como lido. Tocar num aviso abre a vaga ou a candidatura.
- **Conta:** resumo do perfil, vagas salvas, atalhos para o site, sair e **excluir conta** (as lojas exigem).

Login: `POST /api/mobile/session` devolve um token, guardado no cofre do aparelho (Keychain ou Keystore). Trocar a senha no site derruba o app também. A conta é criada no site, com os termos de uso.

## Rodar no seu celular (desenvolvimento)

```bash
cd mobile
npm install
npx expo start
```

Instale o app **Expo Go** no celular e leia o QR code que aparece no terminal. Para apontar para outro servidor, troque `expo.extra.apiUrl` no `app.json`.

## Como publicaria nas lojas (EAS)

O app não está publicado. Se um dia for, o caminho é este. Precisa de uma conta gratuita no Expo (expo.dev) e das contas de desenvolvedor das lojas, no seu nome:

- **Google Play:** taxa única de 25 dólares (play.google.com/console).
- **App Store:** 99 dólares por ano (developer.apple.com). Não precisa de Mac: o EAS compila na nuvem.

```bash
npm install -g eas-cli
eas login
eas init                                  # liga o projeto à sua conta Expo
eas build --platform android --profile preview      # APK para instalar e testar direto no Android
eas build --platform all --profile production       # versões para as lojas
eas submit --platform android             # envia para a Play Store
eas submit --platform ios                 # envia para a App Store (TestFlight)
```

Identificadores: `br.com.nautiwork.app` (Android e iOS). A versão fica em `app.json` → `expo.version`, e o número de build sobe sozinho.

### O que as lojas pedem no cadastro

- **Política de privacidade:** https://nautiwork.vercel.app/privacidade
- **Exclusão de conta:** dentro do app (Conta → Excluir conta) e no site.
- **Conta de teste para a revisão:** crie um candidato de teste no site e informe o e-mail e a senha só no formulário da loja.
- **Capturas de tela:** tire no celular, nas abas Vagas, Vaga, Candidaturas e Conta.
- **Classificação etária:** livre. O app não tem compras nem anúncios.
