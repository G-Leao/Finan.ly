import { describe, it, expect } from 'vitest';
import { applyLearned, shouldLearn } from './learn';

describe('aprendizado de direção', () => {
  it('preenche linha sem direção com o que o usuário já corrigiu antes', () => {
    const r = applyLearned({ type: 'EXPENSE', uncertain: true, reason: 'indefinido' }, 'INCOME');
    expect(r).toMatchObject({ type: 'INCOME', uncertain: false, confidence: 'MEDIUM', directionReason: 'aprendido' });
  });
  it('nunca sobrescreve evidência do extrato (saldo, colunas, sinal, seção)', () => {
    for (const reason of ['saldo', 'coluna', 'C/D', 'sinal', 'seção do PDF']) {
      const r = applyLearned({ type: 'EXPENSE', uncertain: false, reason }, 'INCOME');
      expect(r).toMatchObject({ type: 'EXPENSE', confidence: 'HIGH', directionReason: reason });
    }
  });
  it('palavra-chave é evidência fraca e pode ser trocada pelo aprendido', () => {
    expect(applyLearned({ type: 'EXPENSE', uncertain: false, reason: 'palavra-chave' }, 'INCOME').type).toBe('INCOME');
  });
  it('transferência própria e estorno reconhecidos pelo texto não são trocados', () => {
    expect(applyLearned({ type: 'TRANSFER', uncertain: false, reason: 'palavra-chave' }, 'INCOME').type).toBe('TRANSFER');
    expect(applyLearned({ type: 'REFUND', uncertain: false, reason: 'palavra-chave' }, 'EXPENSE').type).toBe('REFUND');
  });
  it('sem nada aprendido mantém a leitura e a confiança do parser', () => {
    expect(applyLearned({ type: 'EXPENSE', uncertain: true, reason: 'indefinido' }, undefined)).toMatchObject({ type: 'EXPENSE', uncertain: true, confidence: 'LOW' });
  });
  it('só aprende com correção de linha sem evidência do extrato', () => {
    expect(shouldLearn('saldo')).toBe(false); expect(shouldLearn('palavra-chave')).toBe(true); expect(shouldLearn('indefinido')).toBe(true); expect(shouldLearn(null)).toBe(true);
  });
});
