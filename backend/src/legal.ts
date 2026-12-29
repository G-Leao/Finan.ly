import { z } from 'zod';

// Versão vigente da Política de Privacidade e dos Termos de Uso publicados
// na página pública do Finanly. Cadastro novo só entra com aceite desta
// versão. Conta antiga, criada antes deste registro, continua funcionando
// com as colunas nulas e pode aceitar a versão atual na tela Privacidade.
export const LEGAL_VERSION = '2026-12-29';

export const LEGAL_ACCEPTANCE_ERROR =
  'Leia e aceite a Política de Privacidade e os Termos de Uso para continuar.';

const acceptanceSchema = z.object({
  acceptedTerms: z.literal(true),
  termsVersion: z.literal(LEGAL_VERSION),
});

export interface LegalAcceptanceData {
  termsAcceptedAt: Date;
  termsVersion: string;
}

export type LegalAcceptanceResult =
  | { ok: true; data: LegalAcceptanceData }
  | { ok: false; error: string };

// Aceite válido exige a marcação expressa e a versão atual dos textos.
// Versão antiga, campo ausente ou marcação falsa são recusados sem gravar
// nada, para o registro nunca dizer que a pessoa aceitou um texto que ela
// não viu.
export function parseLegalAcceptance(input: unknown, now: Date = new Date()): LegalAcceptanceResult {
  const parsed = acceptanceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: LEGAL_ACCEPTANCE_ERROR };
  return { ok: true, data: { termsAcceptedAt: now, termsVersion: LEGAL_VERSION } };
}

// Grava o aceite de uma conta que já existe. A função de salvar é recebida
// pronta para a rota usar o Prisma e o teste usar uma conta fictícia em
// memória, sem banco.
export async function recordLegalAcceptance<T>(
  input: unknown,
  save: (data: LegalAcceptanceData) => Promise<T>,
  now: Date = new Date(),
): Promise<{ ok: true; data: LegalAcceptanceData; saved: T } | { ok: false; error: string }> {
  const acceptance = parseLegalAcceptance(input, now);
  if (!acceptance.ok) return acceptance;
  const saved = await save(acceptance.data);
  return { ok: true, data: acceptance.data, saved };
}

export function hasCurrentLegalAcceptance(user: {
  termsAcceptedAt?: Date | string | null;
  termsVersion?: string | null;
}): boolean {
  return Boolean(user.termsAcceptedAt) && user.termsVersion === LEGAL_VERSION;
}

// Campos do aceite que aparecem nos dados da conta e na exportação completa,
// para a pessoa baixar também o registro do que aceitou e quando.
export const LEGAL_ACCEPTANCE_SELECT = {
  termsAcceptedAt: true,
  termsVersion: true,
} as const;
