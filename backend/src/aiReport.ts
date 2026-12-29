// A resposta da IA nem sempre vem no formato pedido: uma seção pode vir como
// texto solto em vez de lista, ou cada item pode vir como objeto. Normalizar
// aqui garante que a tela sempre receba listas de frases, sem quebrar a
// renderização quando o modelo foge do formato.
export const REPORT_SECTIONS = [
  'avaliacao_geral',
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

const SECTION_ALIASES: Record<(typeof REPORT_SECTIONS)[number], string[]> = {
  avaliacao_geral: ['avaliacaoGeral', 'avaliação_geral', 'avaliacao', 'avaliação', 'general_assessment', 'overall', 'veredito_geral', 'conclusao', 'conclusão'],
  resumo_financeiro: ['resumo', 'resumoFinanceiro', 'financial_summary', 'financialSummary', 'summary', 'visao_geral', 'visão_geral'],
  principais_despesas: ['principaisDespesas', 'maiores_despesas', 'maioresDespesas', 'top_expenses', 'topExpenses', 'main_expenses', 'mainExpenses', 'despesas'],
  comportamentos_identificados: ['comportamentosIdentificados', 'comportamentos', 'behaviors', 'behaviour', 'behavior', 'habitos', 'hábitos', 'padroes', 'padrões'],
  pontos_positivos: ['pontosPositivos', 'positivos', 'positive_points', 'positivePoints', 'strengths', 'pontos_fortes'],
  pontos_atencao: ['pontosAtencao', 'pontos_de_atencao', 'pontosDeAtencao', 'pontos_de_atenção', 'atencao', 'atenção', 'attention_points', 'attentionPoints', 'warnings', 'alertas', 'riscos'],
  oportunidades_economia: ['oportunidadesEconomia', 'oportunidades_de_economia', 'oportunidadesDeEconomia', 'economia', 'savings_opportunities', 'savingsOpportunities', 'opportunities'],
  recomendacoes_praticas: ['recomendacoesPraticas', 'recomendacoes', 'recomendações', 'recommendations', 'practical_recommendations', 'practicalRecommendations', 'acoes', 'ações', 'next_steps'],
};

const plainKey = (key: string) => key.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

function unwrapReport(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const obj = raw as Record<string, unknown>;
  for (const key of ['report', 'relatorio', 'relatório', 'analysis', 'analise', 'análise', 'result', 'resultado', 'data']) {
    const inner = obj[key];
    if (inner && typeof inner === 'object' && !Array.isArray(inner)) return unwrapReport(inner);
  }
  return obj;
}

export function normalizeReport(raw: unknown): Report {
  const source = unwrapReport(raw);
  const byPlainKey = new Map(Object.entries(source).map(([key, value]) => [plainKey(key), value]));
  const report = Object.fromEntries(REPORT_SECTIONS.map(key => {
    const aliases = [key, ...SECTION_ALIASES[key]];
    const value = aliases.map(alias => byPlainKey.get(plainKey(alias))).find(v => v !== undefined);
    return [key, sectionLines(value)];
  })) as Report;
  // Se o modelo inventar nomes de seção, preservo o texto útil no resumo em
  // vez de entregar uma tela vazia sem explicação.
  if (REPORT_SECTIONS.every(key => report[key].length === 0)) {
    const known = new Set(REPORT_SECTIONS.flatMap(key => [key, ...SECTION_ALIASES[key]]).map(plainKey));
    report.resumo_financeiro = Object.entries(source)
      .filter(([key]) => !known.has(plainKey(key)))
      .flatMap(([, value]) => sectionLines(value));
  }
  return report;
}

export function parseReport(text: string): Report {
  return parseAnalysis(text).report;
}

// A análise completa traz, além das seções, a avaliação de cada lançamento
// na chave itens. Leio o JSON uma vez só e devolvo os dois pedaços para a
// validação dos itens acontecer em aiItems.
export function parseAnalysis(text: string): { report: Report; itens: unknown } {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  const candidate = start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned;
  let parsed: unknown;
  try {
    parsed = JSON.parse(candidate);
  } catch {
    throw Object.assign(new Error('A IA devolveu uma resposta que não consegui ler. Tente de novo.'), { status: 502, transient: true });
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw Object.assign(new Error('A IA devolveu uma resposta que não consegui ler. Tente de novo.'), { status: 502, transient: true });
  }
  const report = normalizeReport(parsed);
  if (REPORT_SECTIONS.every(key => report[key].length === 0)) {
    throw Object.assign(new Error('A IA devolveu uma resposta vazia. Tente gerar a análise de novo.'), { status: 502, transient: true });
  }
  const source = unwrapReport(parsed);
  const itens = source.itens ?? source.items ?? source.lancamentos ?? source.avaliacoes ?? source.avaliacoes_itens;
  return { report, itens };
}
