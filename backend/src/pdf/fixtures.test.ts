import { describe, it, expect } from 'vitest'; import fs from 'fs'; import path from 'path'; import { nubank } from './nubank';
const dir = path.join(__dirname, 'fixtures');
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.txt')) : [];
describe('fixtures reais mascaradas', () => {
  if (!files.length) it.skip('nenhuma fixture em src/pdf/fixtures (veja o README da pasta)', () => {});
  for (const f of files) it(f, () => {
    const pages = fs.readFileSync(path.join(dir, f), 'utf8').split(/--- página \d+ ---\r?\n/).filter(Boolean);
    const exp = JSON.parse(fs.readFileSync(path.join(dir, f.replace(/\.txt$/, '.expected.json')), 'utf8'));
    const r = nubank.parse(pages); const count: Record<string, number> = {}; r.txs.forEach(t => { count[t.type] = (count[t.type] ?? 0) + 1; });
    expect(count).toEqual(exp.types); if (exp.warnings !== undefined) expect(r.warnings.length).toBe(exp.warnings); // fixtures mascaradas trocam os dígitos, então a conferência de totais só vale quando informada
  });
});
