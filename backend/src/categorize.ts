const RULES: [RegExp, string][] = [
  [/ifood|restaurante|mercado|supermerc|padaria|lanch/i, 'Alimentação'], [/uber|99|posto|combust|estacionamento/i, 'Transporte'],
  [/netflix|spotify|prime|assinatura|youtube/i, 'Assinaturas'], [/farmácia|drogaria|hospital|clínica/i, 'Saúde'],
  [/aluguel|condomínio|energia|água|internet/i, 'Moradia'], [/escola|curso|faculdade|udemy/i, 'Educação'],
  [/salário|folha pagamento/i, 'Salário'], [/cdb|tesouro|rendimento|investimento/i, 'Investimentos']];
export const categorize = (d: string, type: string) =>
  type === 'TRANSFER' ? 'Transferências' : RULES.find(([r]) => r.test(d))?.[1] ?? null; // null => pendente
