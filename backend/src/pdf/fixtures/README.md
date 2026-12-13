# Fixtures de extratos reais (mascaradas)

Cada teste usa dois arquivos com o mesmo nome:

- `nome.txt`: saída de `npm run inspect -- extrato.pdf --mask` (nomes viram `xxxx`, dígitos viram `9`).
- `nome.expected.json`: o que você espera ler, contando você mesmo no PDF. Exemplo:

```json
{ "types": { "INCOME": 3, "EXPENSE": 12, "TRANSFER": 1 }, "warnings": 0 }
```

Rode `npm test`. Nunca coloque PDFs aqui (o `.gitignore` já bloqueia `*.pdf`).
