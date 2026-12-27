import { describe, it, expect } from 'vitest'; import { suggest } from './categorize';
const prefs = new Map([['netflix', { category: 'Assinaturas', necessity: 'ESSENTIAL' as const }]]);
describe('suggest', () => {
  it('regra do usuário casa por trecho e vence a padrão', () => expect(suggest('Netflix.com 12/24', 'EXPENSE', prefs)).toEqual({ category: 'Assinaturas', necessity: 'ESSENTIAL', source: 'user' }));
  it('estabelecimento desconhecido vira Outros e não essencial, marcado como automático', () => expect(suggest('Loja Xyz', 'EXPENSE', new Map())).toEqual({ category: 'Outros', necessity: 'NON_ESSENTIAL', source: 'auto' }));
  it('receita nunca recebe essencial', () => expect(suggest('Salário Empresa', 'INCOME', new Map()).necessity).toBeNull());
  it('estornos ganham categoria própria', () => {
    expect(suggest('Estorno de compra Loja', 'REFUND', new Map()).category).toBe('Estornos');
    expect(suggest('Estorno de venda Marketplace', 'EXPENSE', new Map()).category).toBe('Estornos');
  });
});
