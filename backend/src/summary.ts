// Regra única dos totais, igual ao resumo impresso no extrato: estorno de
// compra soma nas entradas e os gastos ficam brutos. Transferência entre
// contas próprias não entra em nenhum dos lados.
export interface SummaryTx {
  date: Date;
  amountCents: number;
  type: string;
  category: string | null;
  necessity: string | null;
}

export function aggregateSummary(tx: SummaryTx[]) {
  let income = 0, expense = 0;
  const byCat: Record<string, number> = {};
  const byMonth: Record<string, { income: number; expense: number; essential: number; nonEssential: number }> = {};
  const nec = { essential: 0, nonEssential: 0, unclassified: 0 };

  for (const t of tx) {
    if (t.type === 'TRANSFER') continue;
    const m = t.date.toISOString().slice(0, 7);
    const b = (byMonth[m] ??= { income: 0, expense: 0, essential: 0, nonEssential: 0 });
    if (t.type === 'INCOME' || t.type === 'REFUND') {
      income += t.amountCents;
      b.income += t.amountCents;
    } else if (t.type === 'EXPENSE') {
      expense += t.amountCents;
      b.expense += t.amountCents;
      const c = t.category ?? 'Pendente';
      byCat[c] = (byCat[c] ?? 0) + t.amountCents;
      if (t.necessity === 'ESSENTIAL') { nec.essential += t.amountCents; b.essential += t.amountCents; }
      else if (t.necessity === 'NON_ESSENTIAL') { nec.nonEssential += t.amountCents; b.nonEssential += t.amountCents; }
      else nec.unclassified += t.amountCents;
    }
  }

  return {
    income,
    expense,
    net: income - expense,
    savingsRate: income ? (income - expense) / income : null,
    byCat,
    byMonth,
    nec,
    empty: tx.length === 0,
  };
}
