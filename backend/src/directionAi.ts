// Direção (entrada ou saída) com IA, só onde o extrato não deu evidência forte.
// Opcional de verdade: sem GEMINI_API_KEY, ou se a chamada falhar, devolve mapa
// vazio e a importação segue com as regras locais e a revisão manual.
// Para a IA vão só descrições curtas e o palpite atual. Sem valores, sem datas,
// sem nome do arquivo e sem nenhum dado da conta.
import { AI_DATA_GUARD } from './security';

export type AiDir = 'INCOME' | 'EXPENSE';

export interface DirectionCandidate { key: string; description: string; guess: AiDir }

const MODEL = () => process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite';
export const directionAiEnabled = () => !!process.env.GEMINI_API_KEY;

// Valida a resposta da IA antes de usar: só ids pedidos, só INCOME ou EXPENSE.
export function parseDirectionAnswer(text: string, allowed: Set<string>): Map<string, AiDir> {
  const out = new Map<string, AiDir>();
  let items: unknown;
  try { items = JSON.parse(text)?.items; } catch { return out; }
  if (!Array.isArray(items)) return out;
  for (const it of items) {
    const id = (it as any)?.id, dir = (it as any)?.direction;
    if (typeof id === 'string' && allowed.has(id) && (dir === 'INCOME' || dir === 'EXPENSE')) out.set(id, dir);
  }
  return out;
}

export async function classifyDirections(candidates: DirectionCandidate[]): Promise<Map<string, AiDir>> {
  const key = process.env.GEMINI_API_KEY;
  const unique = [...new Map(candidates.map(c => [c.key, c])).values()].slice(0, 60);
  if (!key || !unique.length) return new Map();
  const prompt = [
    'Você classifica movimentações de extrato bancário brasileiro como entrada (INCOME) ou saída (EXPENSE) de dinheiro da conta.',
    'Use só a descrição. Pix ou transferência recebida, salário, benefício, cashback, rendimento e estorno ou reembolso de compra são INCOME.',
    'Compra, pagamento, boleto, tarifa, saque, débito automático, mensalidade, pix enviado e estorno ou reembolso de venda são EXPENSE, porque desfazem um recebimento.',
    'Se a descrição não deixar claro, omita o item em vez de chutar. Não invente ids.',
    AI_DATA_GUARD,
    'Responda somente JSON no formato {"items":[{"id":"...","direction":"INCOME"|"EXPENSE"}]}.',
    JSON.stringify(unique.map(c => ({ id: c.key, descricao: c.description.slice(0, 80), palpiteAtual: c.guess }))),
  ].join('\n');
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL())}:generateContent`, {
      method: 'POST', signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0, responseMimeType: 'application/json' },
      }),
    }).finally(() => clearTimeout(timer));
    if (!r.ok) return new Map();
    const data: any = await r.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text ?? '').join('') ?? '';
    return parseDirectionAnswer(text, new Set(unique.map(c => c.key)));
  } catch {
    return new Map(); // fallback honesto: sem IA, vale a regra local e a revisão
  }
}
