// Estado e erros do provedor de IA, sem expor chave nenhuma. Serve para o
// /health mostrar se a IA está configurada neste serviço e para a tela
// receber uma mensagem clara em vez de um erro genérico.
export function aiStatus(env: NodeJS.ProcessEnv = process.env) {
  if (env.GEMINI_API_KEY) return { configured: true, provider: 'gemini', model: env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite' };
  if (env.OPENAI_API_KEY) return { configured: true, provider: 'openai', model: env.OPENAI_MODEL ?? 'gpt-4o-mini' };
  return { configured: false, provider: null, model: null };
}

export function providerError(status: number) {
  if (status === 429) return Object.assign(new Error('Limite da IA atingido no provedor. Tente mais tarde.'), { status: 502 });
  if (status === 400 || status === 401 || status === 403) {
    return Object.assign(new Error('A chave ou o modelo da IA foi recusado pelo provedor. Confira a configuração no servidor.'), { status: 502 });
  }
  return Object.assign(new Error('Falha no serviço de IA'), { status: 502 });
}

export function isTimeout(e: any) {
  return e?.name === 'TimeoutError' || e?.name === 'AbortError';
}

export const timeoutError = () => Object.assign(new Error('A IA demorou demais para responder. Tente de novo.'), { status: 504 });
