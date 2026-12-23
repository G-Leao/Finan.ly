// Histórico de edições: guarda o valor antigo de cada campo para poder desfazer.
export const TRACKED = ['description', 'date', 'amountCents', 'type', 'category', 'necessity'] as const;
export type Tracked = typeof TRACKED[number];
export type Snapshot = { description: string; date: Date; amountCents: number; type: string; category: string | null; necessity: string | null };
export interface FieldChange { field: Tracked; oldValue: string | null; newValue: string | null }

const ser = (k: Tracked, v: unknown): string | null => (v === null || v === undefined ? null : k === 'date' ? (v as Date).toISOString() : String(v));

export function diffFields(before: Snapshot, after: Partial<Snapshot>): FieldChange[] {
  const out: FieldChange[] = [];
  for (const k of TRACKED) {
    if (!(k in after)) continue;
    const o = ser(k, before[k]), n = ser(k, after[k]);
    if (o !== n) out.push({ field: k, oldValue: o, newValue: n });
  }
  return out;
}

// Converte o texto guardado de volta para o valor do campo (usado ao desfazer).
export function revertData(changes: { field: string; oldValue: string | null }[]): Partial<Snapshot> {
  const d: Record<string, unknown> = {};
  for (const c of changes) {
    if (!(TRACKED as readonly string[]).includes(c.field)) continue;
    d[c.field] = c.oldValue === null ? null : c.field === 'date' ? new Date(c.oldValue) : c.field === 'amountCents' ? parseInt(c.oldValue, 10) : c.oldValue;
  }
  return d as Partial<Snapshot>;
}
