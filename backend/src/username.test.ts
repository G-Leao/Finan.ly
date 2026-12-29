import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  isValidUsername, isReservedUsername, loginKind, normalizeUsername,
  uniqueViolationField, usernameLower, usernameSchema,
} from './username';

describe('nome de usuário único sem diferenciar caixa', () => {
  it('Gustavo, gustavo e GUSTAVO caem na mesma chave', () => {
    expect(usernameLower('Gustavo')).toBe('gustavo');
    expect(usernameLower('gustavo')).toBe('gustavo');
    expect(usernameLower('GUSTAVO')).toBe('gustavo');
    expect(usernameLower('  GuStAvO  ')).toBe('gustavo');
  });

  it('preserva o nome como foi digitado para exibição', () => {
    expect(normalizeUsername('  Gustavo  ')).toBe('Gustavo');
    expect(usernameSchema.parse(' Gustavo ')).toBe('Gustavo');
  });

  it('aceita letras com acento, números, ponto, hífen e sublinhado', () => {
    for (const name of ['Gustavo', 'joão.pedro', 'maria-clara', 'ana_2026', 'fabiane03']) {
      expect(isValidUsername(name), name).toBe(true);
    }
  });

  it('recusa espaço, arroba, sinal nas pontas e tamanho fora do limite', () => {
    for (const name of ['Gustavo Leão', 'gustavo@exemplo.dev', '.gustavo', 'gustavo.', '-gustavo', 'gu', 'a'.repeat(31), 'gus..tavo', '']) {
      expect(isValidUsername(name), name).toBe(false);
    }
  });

  it('nome reservado não pode ser registrado em nenhuma caixa', () => {
    expect(isReservedUsername('demo')).toBe(true);
    expect(isReservedUsername('DEMO')).toBe(true);
    expect(usernameSchema.safeParse('Admin').success).toBe(false);
    expect(usernameSchema.safeParse('gustavo').success).toBe(true);
  });

  it('login separa e-mail de nome de usuário pelo arroba', () => {
    expect(loginKind('Gustavo')).toBe('username');
    expect(loginKind('gustavo@exemplo.dev')).toBe('email');
  });

  it('migration cria as colunas anuláveis, reserva a demo e só herda nome único', () => {
    const sql = fs.readFileSync(
      path.join(__dirname, '..', 'prisma', 'migrations', '20261229120000_nome_de_usuario_unico', 'migration.sql'),
      'utf8',
    );
    expect(sql).toContain('ADD COLUMN "username" TEXT');
    expect(sql).toContain('ADD COLUMN "usernameLower" TEXT');
    expect(sql).toContain("lower(\"email\") = 'demo@finanly.dev'");
    expect(sql).toContain('COUNT(*) OVER (PARTITION BY lower(btrim("name")))');
    expect(sql).toContain('c.qty = 1');
    expect(sql).toContain('CREATE UNIQUE INDEX "User_usernameLower_key" ON "User"("usernameLower")');
    expect(sql).not.toContain('DROP');
    expect(sql).not.toContain('DELETE');
  });

  it('colisão de unicidade aponta o campo certo', () => {
    expect(uniqueViolationField({ code: 'P2002', meta: { target: ['usernameLower'] } })).toBe('username');
    expect(uniqueViolationField({ code: 'P2002', meta: { target: ['email'] } })).toBe('email');
    expect(uniqueViolationField({ code: 'P2002', meta: { target: 'User_usernameLower_key' } })).toBe('username');
    expect(uniqueViolationField(new Error('outro erro'))).toBeNull();
  });
});
