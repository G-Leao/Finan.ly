export type Confidence = 'HIGH' | 'MEDIUM' | 'LOW';

// Quanto confiar na direção (entrada ou saída), pela evidência que o parser usou.
export function confidenceOf(reason: string | undefined, uncertain?: boolean): Confidence {
  if (uncertain) return 'LOW';
  if (reason === 'saldo' || reason === 'coluna' || reason === 'coluna tipo' || reason === 'C/D' || reason === 'sinal' || reason === 'seção do PDF') return 'HIGH';
  return 'MEDIUM'; // palavra-chave, fatura ou transferência reconhecida só pelo texto
}
