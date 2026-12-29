import { describe, it, expect } from 'vitest';
import { suggest, norm, keyOf, type Necessity } from './categorize';

const prefs = new Map([['netflix', { category: 'Assinaturas', necessity: 'ESSENTIAL' as const }]]);
const semPrefs = new Map<string, { category: string | null; necessity: Necessity | null }>();

describe('suggest', () => {
  it('regra do usuário casa por trecho e vence a padrão', () => expect(suggest('Netflix.com 12/24', 'EXPENSE', prefs)).toEqual({ category: 'Assinaturas', necessity: 'ESSENTIAL', source: 'user' }));
  it('estabelecimento desconhecido vira Outros e não essencial, marcado como automático', () => expect(suggest('Loja Xyz', 'EXPENSE', new Map())).toEqual({ category: 'Outros', necessity: 'NON_ESSENTIAL', source: 'auto' }));
  it('receita nunca recebe essencial', () => expect(suggest('Salário Empresa', 'INCOME', new Map()).necessity).toBeNull());
  it('estornos ganham categoria própria', () => {
    expect(suggest('Estorno de compra Loja', 'REFUND', new Map()).category).toBe('Estornos');
    expect(suggest('Estorno de venda Marketplace', 'EXPENSE', new Map()).category).toBe('Estornos');
  });
});

describe('suggest, regras padrão em tabela', () => {
  const casos: [string, string, Necessity | null][] = [
    ['Supermercado Bom Preço', 'Alimentação', 'ESSENTIAL'],
    ['Padaria Central', 'Alimentação', 'ESSENTIAL'],
    ['iFood Restaurante', 'Alimentação', 'NON_ESSENTIAL'],
    ['Pizzaria do Bairro', 'Alimentação', 'NON_ESSENTIAL'],
    ['Uber viagem', 'Transporte', 'ESSENTIAL'],
    ['Posto de combustível', 'Transporte', 'ESSENTIAL'],
    ['Netflix assinatura mensal', 'Assinaturas', 'NON_ESSENTIAL'],
    ['Spotify Premium', 'Assinaturas', 'NON_ESSENTIAL'],
    ['Steam compra de jogo', 'Lazer', 'NON_ESSENTIAL'],
    ['Cinema ingresso', 'Lazer', 'NON_ESSENTIAL'],
    ['Amazon pedido', 'Compras', 'NON_ESSENTIAL'],
    ['Shopee pedido', 'Compras', 'NON_ESSENTIAL'],
    ['Farmácia Popular', 'Saúde', 'ESSENTIAL'],
    ['Clínica odontológica', 'Saúde', 'ESSENTIAL'],
    ['Aluguel apartamento', 'Moradia', 'ESSENTIAL'],
    ['Copel energia', 'Moradia', 'ESSENTIAL'],
    ['Faculdade mensalidade', 'Educação', 'ESSENTIAL'],
    ['Udemy curso', 'Educação', 'ESSENTIAL'],
    ['Aplicação CDB', 'Investimentos', null],
    ['Tesouro Direto', 'Investimentos', null],
  ];
  it.each(casos)('%s vira %s', (desc, category, necessity) => {
    expect(suggest(desc, 'EXPENSE', semPrefs)).toEqual({ category, necessity, source: 'rule' });
  });

  it('salário como receita fica sem necessidade', () => {
    expect(suggest('Salário Empresa SA', 'INCOME', semPrefs)).toEqual({ category: 'Salário', necessity: null, source: 'rule' });
  });
  it('regra conhecida em receita mantém a categoria e zera a necessidade', () => {
    expect(suggest('Reembolso Uber', 'INCOME', semPrefs)).toEqual({ category: 'Transporte', necessity: null, source: 'rule' });
  });
  it('receita desconhecida vira Outros sem necessidade', () => {
    expect(suggest('Pix de um amigo', 'INCOME', semPrefs)).toEqual({ category: 'Outros', necessity: null, source: 'auto' });
  });
  it('transferência entre contas próprias tem categoria própria', () => {
    expect(suggest('Transferência entre minhas contas', 'TRANSFER', semPrefs)).toEqual({ category: 'Transferências', necessity: null, source: 'rule' });
  });
  it('estorno como saída continua em Estornos e não essencial', () => {
    expect(suggest('Reembolso de venda', 'EXPENSE', semPrefs)).toEqual({ category: 'Estornos', necessity: 'NON_ESSENTIAL', source: 'rule' });
  });
  // Falha conhecida, documentada sem corrigir o comportamento nesta tarefa:
  // a regra de mercado casa antes da regra de compras, então Mercado Livre
  // cai em Alimentação essencial. Quando a ordem for corrigida, este teste
  // passa a falhar e o marcador fails deve sair.
  it.fails('Mercado Livre deveria ser Compras e não essencial', () => {
    expect(suggest('Mercado Livre compra', 'EXPENSE', semPrefs)).toEqual({ category: 'Compras', necessity: 'NON_ESSENTIAL', source: 'rule' });
  });
});

describe('suggest, preferências do usuário', () => {
  it('preferência mais específica vence a genérica', () => {
    const p = new Map<string, { category: string | null; necessity: Necessity | null }>([
      ['mercado', { category: 'Alimentação', necessity: 'ESSENTIAL' }],
      ['mercado livre', { category: 'Compras', necessity: 'NON_ESSENTIAL' }],
    ]);
    expect(suggest('Mercado Livre compra', 'EXPENSE', p)).toEqual({ category: 'Compras', necessity: 'NON_ESSENTIAL', source: 'user' });
  });
  it('preferência em receita zera a necessidade', () => {
    expect(suggest('Netflix reembolso', 'INCOME', prefs)).toEqual({ category: 'Assinaturas', necessity: null, source: 'user' });
  });
  it('chave curta demais não casa por trecho', () => {
    const p = new Map<string, { category: string | null; necessity: Necessity | null }>([
      ['ab', { category: 'Lazer', necessity: 'NON_ESSENTIAL' }],
    ]);
    expect(suggest('Loja abc qualquer', 'EXPENSE', p).source).toBe('auto');
  });
});

describe('norm e keyOf', () => {
  it('norm baixa a caixa e troca números e pontuação por espaço', () => {
    expect(norm('NETFLIX.COM 12/24')).toBe('netflix com');
    expect(norm('  Pix   Loja-123 ')).toBe('pix loja');
  });
  it('keyOf corta a chave normalizada em 30 caracteres', () => {
    expect(keyOf('Transferência recebida pelo Pix Empresa Exemplo SA')).toHaveLength(30);
    expect(keyOf('Netflix.com 12/24')).toBe('netflix com');
  });
});
