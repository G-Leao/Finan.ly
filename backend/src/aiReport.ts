// A resposta da IA nem sempre vem no formato pedido: uma seção pode vir como
// texto solto em vez de lista, ou cada item pode vir como objeto. Normalizar
// aqui garante que a tela sempre receba listas de frases, sem quebrar a
// renderização quando o modelo foge do formato.
export const REPORT_SECTIONS = [
  'resumo_financeiro',
  'principais_despesas',
  'comportamentos_identificados',
  'pontos_positivos',
  'pontos_atencao',
  'oportunidades_economia',
  'recomendacoes_praticas',
] as const;

export type Report = Record<(typeof REPORT_SECTIONS)[number], string[]>;

function itemText(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const title = [obj.titulo, obj.title, obj.nome].find(v => typeof v === 'string') as string | undefined;
    const body = [obj.texto, obj.descricao, obj.resumo, obj.content, obj.text].find(v => typeof v === 'string') as string | undefined;
    if (title && body) return `${title.trim()}: ${body.trim()}`;
    if (body) return body.trim();
    if (title) return title.trim();
    return Object.values(obj)
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .map(v => v.trim())
      .join(' · ');
  }
  return '';
}

function sectionLines(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(itemText).filter(Boolean);
  const single = itemText(value);
  return single ? [single] : [];
}

export function normalizeReport(raw: unknown): Report {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  return Object.fromEntries(REPORT_SECTIONS.map(key => [key, sectionLines(source[key])])) as Report;
}

export function parseReport(text: string): Report {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw Object.assign(new Error('A IA devolveu uma resposta que não consegui ler. Tente de novo.'), { status: 502 });
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw Object.assign(new Error('A IA devolveu uma resposta que não consegui ler. Tente de novo.'), { status: 502 });
  }
  return normalizeReport(parsed);
}
