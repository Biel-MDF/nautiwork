// Limites e disponibilidade do assistente (usados pela rota e pelos testes).

export const ASSISTANT_LIMITS = {
  messages: 40, // mensagens aceitas no corpo
  history: 16, // mensagens que vão para o modelo (as mais recentes)
  userText: 1000, // caracteres da pergunta
  bodyBytes: 120_000,
};

/** Ambiente de teste: modelo de roteiro, sem rede. Nunca em produção. */
export function assistantMockEnabled() {
  return process.env.ASSISTANT_MOCK === "1" && process.env.VERCEL_ENV !== "production";
}

/** Desligado até a IA estar liberada. Para ligar: NEXT_PUBLIC_ASSISTANT=1 na Vercel e novo deploy.
 * NEXT_PUBLIC_ porque o navegador também precisa saber (botões e links do assistente). */
export function assistantEnabled() {
  return process.env.NEXT_PUBLIC_ASSISTANT === "1" || assistantMockEnabled();
}

/** Há credencial para a AI Gateway? Na Vercel, o token OIDC é fornecido pela plataforma. */
export function assistantAvailable() {
  return assistantMockEnabled() || !!(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN || process.env.VERCEL);
}
