import fs from 'fs'; import pdf from 'pdf-parse'; // uso: npm run inspect -- caminho.pdf (mostra o texto lido, só no seu terminal)
(async () => { const f = process.argv[2]; if (!f) { console.log('uso: npm run inspect -- caminho.pdf'); return; }
  const pages: string[] = [];
  await pdf(fs.readFileSync(f), { pagerender: async (pg: any) => { const tc = await pg.getTextContent(); let y: number | null = null, s = '';
    for (const it of tc.items) { const ny = it.transform[5]; s += (y !== null && Math.abs(ny - y) > 2 ? '\n' : ' ') + it.str; y = ny; } pages.push(s); return s; } });
  pages.slice(0, 2).forEach((p, i) => console.log(`--- página ${i + 1} ---\n${p}`)); })();
