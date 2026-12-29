import { z } from 'zod';

// Nome de usuário único sem diferenciar maiúsculas de minúsculas: "Gustavo",
// "gustavo" e "GUSTAVO" são o mesmo nome e só uma conta pode ficar com ele.
// Guardo o nome como a pessoa digitou para exibir e a versão em minúsculas
// numa coluna própria com índice único no banco, que é quem garante a
// unicidade mesmo com dois cadastros ao mesmo tempo.
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;

// Letras (com acento), números, ponto, hífen e sublinhado, sem espaço e sem
// começar nem terminar com sinal. Assim o nome continua fácil de digitar no
// login e não se confunde com um e-mail, que tem arroba.
const USERNAME_RE = /^[\p{L}\p{N}](?:[\p{L}\p{N}._-]*[\p{L}\p{N}])?$/u;

// Nomes que ninguém pode registrar: a conta demo e palavras que passariam
// impressão de conta oficial do Finanly.
const RESERVED = new Set([
  'demo', 'admin', 'administrador', 'finanly', 'suporte', 'support',
  'root', 'sistema', 'oficial', 'null', 'undefined',
]);

export const normalizeUsername = (raw: string): string => raw.trim().normalize('NFC');
export const usernameLower = (raw: string): string => normalizeUsername(raw).toLowerCase();
export const isReservedUsername = (raw: string): boolean => RESERVED.has(usernameLower(raw));

export const isValidUsername = (raw: string): boolean => {
  const name = normalizeUsername(raw);
  return name.length >= USERNAME_MIN && name.length <= USERNAME_MAX
    && USERNAME_RE.test(name) && !name.includes('..');
};

export const usernameSchema = z.string()
  .transform(normalizeUsername)
  .refine(isValidUsername, { message: 'nome de usuário inválido' })
  .refine(name => !isReservedUsername(name), { message: 'nome de usuário reservado' });

export const USERNAME_HINT = 'Use de 3 a 30 caracteres: letras, números, ponto, hífen ou sublinhado, sem espaços.';
export const USERNAME_TAKEN = 'Este nome de usuário já está em uso. Escolha outro.';

// No login a pessoa digita o nome de usuário ou o e-mail no mesmo campo.
// Quem tem arroba é e-mail, o resto é nome de usuário.
export const loginKind = (identifier: string): 'email' | 'username' =>
  identifier.trim().includes('@') ? 'email' : 'username';

// Violação de unicidade do Prisma (P2002), separando qual campo colidiu para
// responder a mensagem certa mesmo quando a conferência prévia perdeu a
// corrida para outro cadastro simultâneo.
export function uniqueViolationField(e: any): 'email' | 'username' | null {
  if (e?.code !== 'P2002') return null;
  const target = JSON.stringify(e?.meta?.target ?? '');
  if (target.includes('username')) return 'username';
  if (target.includes('email')) return 'email';
  return null;
}
