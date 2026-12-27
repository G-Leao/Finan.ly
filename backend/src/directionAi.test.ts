import { describe, it, expect, afterEach } from 'vitest';
import { parseDirectionAnswer, classifyDirections, directionAiEnabled } from './directionAi';

describe('direção com IA', () => {
  afterEach(() => { delete process.env.GEMINI_API_KEY; });

  it('aceita só ids pedidos e direções válidas', () => {
    const m = parseDirectionAnswer(JSON.stringify({ items: [
      { id: 'a', direction: 'INCOME' }, { id: 'b', direction: 'EXPENSE' },
      { id: 'inventado', direction: 'INCOME' }, { id: 'c', direction: 'TRANSFER' },
    ] }), new Set(['a', 'b', 'c']));
    expect([...m]).toEqual([['a', 'INCOME'], ['b', 'EXPENSE']]);
  });

  it('resposta quebrada vira mapa vazio, sem quebrar a importação', () => {
    expect(parseDirectionAnswer('não é json', new Set(['a'])).size).toBe(0);
    expect(parseDirectionAnswer('{"items":"x"}', new Set(['a'])).size).toBe(0);
  });

  it('sem chave, não chama a IA e devolve vazio', async () => {
    expect(directionAiEnabled()).toBe(false);
    await expect(classifyDirections([{ key: 'a', description: 'PIX FULANO', guess: 'EXPENSE' }])).resolves.toEqual(new Map());
  });
});
