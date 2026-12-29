// Estado e erros do provedor de IA, sem expor chave nenhuma. Serve para o
// /health mostrar se a IA está configurada neste serviço e para a tela
// receber uma mensagem clara em vez de um erro genérico.
export function aiStatus(env: NodeJS.ProcessEnv = process.env) {
  if (env.GEMINI_API_KEY) return { configured: true, provider: 'gemini', model: env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite' };
  if (env.OPENAI_API_KEY) return { configured: true, provider: 'openai', model: env.OPENAI_MODEL ?? 'gpt-4o-mini' };
  return { configured: false, provider: null, model: null };
}

export function providerError(status: number) {
  // Limite momentâneo e erro do lado do provedor costumam passar numa nova
  // tentativa segundos depois. Chave ou modelo recusado não passa, então
  // esse erro não é transitório e não vale repetir a chamada.
  const transient = status === 429 || status >= 500;
  if (status === 429) return Object.assign(new Error('Limite da IA atingido no provedor. Tente mais tarde.'), { status: 502, transient, providerStatus: status });
  if (status === 400 || status === 401 || status === 403) {
    return Object.assign(new Error('A chave ou o modelo da IA foi recusado pelo provedor. Confira a configuração no servidor.'), { status: 502, transient, providerStatus: status });
  }
  return Object.assign(new Error('Falha no serviço de IA'), { status: 502, transient, providerStatus: status });
}

// Uma nova tentativa automática quando a falha é transitória. Sem isso, um
// 503 momentâneo do provedor virava erro na tela e só funcionava se a pessoa
// tentasse de novo na mão.
export async function withTransientRetry<T>(fn: () => Promise<T>, delayMs = 900): Promise<T> {
  try {
    return await fn();
  } catch (e: any) {
    if (!e?.transient) throw e;
    await new Promise(resolve => setTimeout(resolve, delayMs));
    return fn();
  }
}

export function isTimeout(e: any) {
  return e?.name === 'TimeoutError' || e?.name === 'AbortError';
}

export const timeoutError = () => Object.assign(new Error('A IA demorou demais para responder. Tente de novo.'), { status: 504 });
