export const API: string = (import.meta as any).env?.VITE_API_URL ?? ''; // vazio no desenvolvimento (o Vite faz proxy); URL do backend em produção
export const brl = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const token = {
  get: () => localStorage.getItem('finanly_token'),
  set: (t: string) => localStorage.setItem('finanly_token', t),
  clear: () => localStorage.removeItem('finanly_token'),
};

export async function api<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { ...(init.headers as any) };
  if (token.get()) headers.Authorization = `Bearer ${token.get()}`;
  if (init.body && !(init.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  let r: Response;
  try { r = await fetch(API + path, { ...init, headers }); }
  catch { throw new Error('Não consegui falar com o servidor. Se ele estava parado, leva até 1 minuto para acordar. Tente de novo.'); }
  if (r.status === 401 && !path.startsWith('/auth')) { token.clear(); location.reload(); }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? 'Erro na requisição');
  return r.status === 204 ? (undefined as T) : r.json();
}
