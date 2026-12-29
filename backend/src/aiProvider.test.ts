import { describe, expect, it } from 'vitest';
import { aiStatus, isTimeout, providerError, withTransientRetry } from './aiProvider';

describe('aiStatus', () => {
  it('sem chave, IA não configurada e nenhuma chave exposta', () => {
    expect(aiStatus({})).toEqual({ configured: false, provider: null, model: null });
  });

  it('com Gemini, mostra provedor e modelo padrão', () => {
    const s = aiStatus({ GEMINI_API_KEY: 'x' });
    expect(s).toEqual({ configured: true, provider: 'gemini', model: 'gemini-3.5-flash-lite' });
    expect(JSON.stringify(s)).not.toContain('x');
  });

  it('Gemini tem preferência e o modelo pode ser trocado', () => {
    expect(aiStatus({ GEMINI_API_KEY: 'x', OPENAI_API_KEY: 'y', GEMINI_MODEL: 'outro-modelo' }).model).toBe('outro-modelo');
  });
});

describe('providerError', () => {
  it('429 vira limite atingido', () => {
    expect(providerError(429).message).toContain('Limite da IA');
  });

  it('chave ou modelo recusado vira mensagem de configuração', () => {
    expect(providerError(400).message).toContain('recusado pelo provedor');
    expect(providerError(403).message).toContain('recusado pelo provedor');
  });

  it('timeout é reconhecido pelo nome do erro', () => {
    expect(isTimeout({ name: 'TimeoutError' })).toBe(true);
    expect(isTimeout(new Error('outro'))).toBe(false);
  });
});

describe('withTransientRetry', () => {
  it('erro transitório do provedor ganha uma nova tentativa e pode passar', async () => {
    let calls = 0;
    const fn = async () => { calls++; if (calls === 1) throw providerError(503); return 'ok'; };
    await expect(withTransientRetry(fn, 0)).resolves.toBe('ok');
    expect(calls).toBe(2);
  });

  it('chave recusada não repete a chamada', async () => {
    let calls = 0;
    const fn = async () => { calls++; throw providerError(403); };
    await expect(withTransientRetry(fn, 0)).rejects.toThrow('recusado pelo provedor');
    expect(calls).toBe(1);
  });

  it('se a nova tentativa também falhar, o erro aparece', async () => {
    let calls = 0;
    const fn = async () => { calls++; throw providerError(500); };
    await expect(withTransientRetry(fn, 0)).rejects.toThrow('Falha no serviço de IA');
    expect(calls).toBe(2);
  });

  it('429 e 5xx são transitórios, 4xx de configuração não', () => {
    expect((providerError(429) as any).transient).toBe(true);
    expect((providerError(503) as any).transient).toBe(true);
    expect((providerError(401) as any).transient).toBe(false);
  });
});
