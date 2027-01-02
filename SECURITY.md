# Segurança

## Como reportar uma vulnerabilidade

Envie o relato para Dev.g.leao@gmail.com, com os passos para reproduzir o
problema, o impacto observado e, quando possível, uma prova de conceito com
dados fictícios. Não inclua senha, token, extrato real ou dado de outra
pessoa no relato.

Peço que o problema não seja divulgado publicamente antes de haver tempo
razoável para correção. Não há programa de recompensa.

## Escopo

Este documento cobre o código deste repositório: a interface web, a API, a
importação de extratos em PDF e os recursos de inteligência artificial.

## Práticas adotadas no código

- Senhas guardadas somente com hash bcrypt e sessão por token assinado.
- Consultas de dados da conta filtradas pelo usuário autenticado.
- Limites de requisições na autenticação, na API, na importação, na
  exportação e nos recursos de inteligência artificial.
- Arquivo PDF lido em memória, com limite de tamanho, de páginas e de texto,
  sem guardar o arquivo enviado.
- Saídas da inteligência artificial validadas no servidor antes de qualquer
  gravação; descrições e histórico são tratados como dados, não instruções.
- Segredos somente em variáveis de ambiente do servidor, fora do repositório.

## Limites conhecidos

- Backup e restauração dependem do plano do provedor do banco de dados.
- A operação atual usa planos gratuitos ou de baixo custo, sem garantia de
  disponibilidade contínua nem de tempo de resposta para incidentes.
- Este documento não afirma auditoria externa nem conformidade total com
  qualquer norma.
