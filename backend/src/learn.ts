import { confidenceOf, Confidence } from './pdf/confidence';

// Evidência do próprio extrato: nunca é sobrescrita pelo que o usuário já corrigiu antes.
export const STRONG = ['saldo', 'coluna', 'C/D', 'sinal', 'seção do PDF'];
export type Dir = 'INCOME' | 'EXPENSE' | 'TRANSFER' | 'REFUND';
export interface Read { type: Dir; uncertain: boolean; reason?: string }
export interface Learned extends Read { confidence: Confidence; directionReason: string }

// Aplica a direção aprendida só onde o extrato não deu evidência (sem direção, ou só palavra-chave).
export function applyLearned(t: Read, learned: Dir | undefined): Learned {
  const eligible = (t.uncertain || t.reason === 'palavra-chave') && (t.type === 'INCOME' || t.type === 'EXPENSE');
  if (learned && eligible) return { type: learned, uncertain: false, reason: 'aprendido', confidence: 'MEDIUM', directionReason: 'aprendido' };
  return { ...t, confidence: confidenceOf(t.reason, t.uncertain), directionReason: t.reason ?? 'indefinido' };
}

// Corrigir a direção de uma linha só ensina quando ela não vinha de evidência do extrato.
export const shouldLearn = (reason: string | null | undefined) => !STRONG.includes(reason ?? '');
