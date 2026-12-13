import { describe, it, expect } from 'vitest'; import { suggest } from './categorize';
const prefs = new Map([['netflix', { category: 'Assinaturas', necessity: 'ESSENTIAL' as const }]]);
describe('suggest', () => {
  it('regra do usuário casa por trecho e vence a padrão', () => expect(suggest('Netflix.com 12/24', 'EXPENSE', prefs)).toEqual({ category: 'Assinaturas', necessity: 'ESSENTIAL', source: 'user' }));
  it('estabelecimento desconhecido fica sem sugestão', () => expect(suggest('Loja Xyz', 'EXPENSE', new Map()).category).toBeNull());
  it('receita nunca recebe essencial', () => expect(suggest('Salário Empresa', 'INCOME', new Map()).necessity).toBeNull());
});
