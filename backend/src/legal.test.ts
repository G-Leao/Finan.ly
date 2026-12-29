import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  LEGAL_ACCEPTANCE_ERROR, LEGAL_ACCEPTANCE_SELECT, LEGAL_VERSION,
  hasCurrentLegalAcceptance, parseLegalAcceptance, recordLegalAcceptance,
} from './legal';

const AGORA = new Date('2026-12-29T17:00:00.000Z');

describe('aceite da Política de Privacidade e dos Termos de Uso', () => {
  it('recusa cadastro sem aceite, com aceite falso ou com versão antiga', () => {
    for (const corpo of [
      {},
      { acceptedTerms: false, termsVersion: LEGAL_VERSION },
      { acceptedTerms: true },
      { acceptedTerms: true, termsVersion: '2026-01-01' },
      { acceptedTerms: 'sim', termsVersion: LEGAL_VERSION },
      null,
    ]) {
      const resultado = parseLegalAcceptance(corpo, AGORA);
      expect(resultado.ok).toBe(false);
      if (!resultado.ok) expect(resultado.error).toBe(LEGAL_ACCEPTANCE_ERROR);
    }
  });

  it('aceite da versão atual grava data e versão', () => {
    const resultado = parseLegalAcceptance(
      { acceptedTerms: true, termsVersion: LEGAL_VERSION },
      AGORA,
    );
    expect(resultado).toEqual({
      ok: true,
      data: { termsAcceptedAt: AGORA, termsVersion: LEGAL_VERSION },
    });
  });

  it('conta antiga sem registro aceita a versão atual e fica registrada', async () => {
    const contaAntiga: { termsAcceptedAt: Date | null; termsVersion: string | null } = {
      termsAcceptedAt: null,
      termsVersion: null,
    };
    expect(hasCurrentLegalAcceptance(contaAntiga)).toBe(false);

    const resultado = await recordLegalAcceptance(
      { acceptedTerms: true, termsVersion: LEGAL_VERSION },
      async data => {
        contaAntiga.termsAcceptedAt = data.termsAcceptedAt;
        contaAntiga.termsVersion = data.termsVersion;
        return contaAntiga;
      },
      AGORA,
    );

    expect(resultado.ok).toBe(true);
    expect(contaAntiga).toEqual({ termsAcceptedAt: AGORA, termsVersion: LEGAL_VERSION });
    expect(hasCurrentLegalAcceptance(contaAntiga)).toBe(true);
  });

  it('aceite recusado não chama a gravação', async () => {
    let gravou = false;
    const resultado = await recordLegalAcceptance(
      { acceptedTerms: false, termsVersion: LEGAL_VERSION },
      async () => { gravou = true; },
      AGORA,
    );
    expect(resultado.ok).toBe(false);
    expect(gravou).toBe(false);
  });

  it('migration cria colunas anuláveis e não apaga nada', () => {
    const sql = fs.readFileSync(
      path.join(__dirname, '..', 'prisma', 'migrations', '20261229150000_aceite_privacidade_termos', 'migration.sql'),
      'utf8',
    );
    expect(sql).toContain('ADD COLUMN "termsAcceptedAt" TIMESTAMP(3)');
    expect(sql).toContain('ADD COLUMN "termsVersion" TEXT');
    expect(sql).not.toContain('NOT NULL');
    expect(sql).not.toContain('DROP');
    expect(sql).not.toContain('DELETE');
  });

  it('registro do aceite entra nos dados da conta e na exportação', () => {
    expect(LEGAL_ACCEPTANCE_SELECT).toEqual({ termsAcceptedAt: true, termsVersion: true });
    const conta = fs.readFileSync(path.join(__dirname, 'account.ts'), 'utf8');
    const exportacao = conta.slice(conta.indexOf("accountApi.get('/me/export'"));
    expect(exportacao).toContain('...LEGAL_ACCEPTANCE_SELECT');
    const cadastro = fs.readFileSync(path.join(__dirname, 'auth.ts'), 'utf8');
    expect(cadastro).toContain('parseLegalAcceptance(req.body)');
    expect(cadastro).toContain('...acceptance.data');
  });
});
