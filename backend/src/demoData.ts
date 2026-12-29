// Dados fictícios da conta demo, sem acesso a banco.
export const DEMO_EMAIL = 'demo@finanly.dev';

export interface DemoTx {
  day: number; description: string; amountCents: number;
  type: 'INCOME' | 'EXPENSE' | 'TRANSFER' | 'REFUND';
  category: string; necessity: 'ESSENTIAL' | 'NON_ESSENTIAL' | null;
}

export const demoTransactions = (): DemoTx[] => [
  { day: 5, description: 'Salário fictício', amountCents: 520000, type: 'INCOME', category: 'Salário', necessity: null },
  { day: 6, description: 'Aluguel fictício', amountCents: 145000, type: 'EXPENSE', category: 'Moradia', necessity: 'ESSENTIAL' },
  { day: 8, description: 'Supermercado fictício', amountCents: 68420, type: 'EXPENSE', category: 'Alimentação', necessity: 'ESSENTIAL' },
  { day: 10, description: 'Energia fictícia', amountCents: 18635, type: 'EXPENSE', category: 'Moradia', necessity: 'ESSENTIAL' },
  { day: 12, description: 'Transporte fictício', amountCents: 22000, type: 'EXPENSE', category: 'Transporte', necessity: 'ESSENTIAL' },
  { day: 14, description: 'Mercado Livre fictício', amountCents: 25990, type: 'EXPENSE', category: 'Compras', necessity: 'NON_ESSENTIAL' },
  { day: 16, description: 'Streaming fictício', amountCents: 3990, type: 'EXPENSE', category: 'Assinaturas', necessity: 'NON_ESSENTIAL' },
  { day: 18, description: 'Estorno de compra fictícia', amountCents: 5990, type: 'REFUND', category: 'Estornos', necessity: null },
  { day: 20, description: 'Transferência entre minhas contas fictícia', amountCents: 50000, type: 'TRANSFER', category: 'Transferências', necessity: null },
];

