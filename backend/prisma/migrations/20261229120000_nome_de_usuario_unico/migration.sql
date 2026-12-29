-- Nome de usuário único sem diferenciar maiúsculas de minúsculas.
-- As colunas nascem anuláveis para nenhuma conta existente quebrar: quem já
-- tem conta continua entrando pelo e-mail e pode escolher o nome depois.
ALTER TABLE "User" ADD COLUMN "username" TEXT;
ALTER TABLE "User" ADD COLUMN "usernameLower" TEXT;

-- A conta demo fica com o nome reservado dela.
UPDATE "User"
SET "username" = 'demo', "usernameLower" = 'demo'
WHERE lower("email") = 'demo@finanly.dev';

-- Quem já tinha um nome simples no aplicativo fica com ele como nome de
-- usuário, desde que seja um nome válido e nenhuma outra conta tenha o
-- mesmo nome em outra caixa. Nome repetido ou com espaço não é atribuído a
-- ninguém automaticamente: essas contas escolhem o nome na tela de
-- privacidade, sem risco de entregar o nome de uma pessoa para outra.
WITH candidates AS (
    SELECT
        "id",
        btrim("name") AS candidate,
        lower(btrim("name")) AS candidate_lower,
        COUNT(*) OVER (PARTITION BY lower(btrim("name"))) AS qty
    FROM "User"
    WHERE "usernameLower" IS NULL
      AND btrim("name") ~ '^[A-Za-z0-9À-ÖØ-öø-ÿ][A-Za-z0-9À-ÖØ-öø-ÿ._-]{1,28}[A-Za-z0-9À-ÖØ-öø-ÿ]$'
      AND btrim("name") NOT LIKE '%..%'
      AND lower(btrim("name")) NOT IN (
          'demo', 'admin', 'administrador', 'finanly', 'suporte', 'support',
          'root', 'sistema', 'oficial', 'null', 'undefined'
      )
)
UPDATE "User" u
SET "username" = c.candidate, "usernameLower" = c.candidate_lower
FROM candidates c
WHERE u."id" = c."id"
  AND c.qty = 1
  AND NOT EXISTS (
      SELECT 1 FROM "User" x WHERE x."usernameLower" = c.candidate_lower
  );

-- A unicidade de verdade fica neste índice sobre a versão em minúsculas:
-- "Gustavo", "gustavo" e "GUSTAVO" colidem aqui mesmo em cadastros
-- simultâneos. Contas sem nome escolhido ficam fora do índice.
CREATE UNIQUE INDEX "User_usernameLower_key" ON "User"("usernameLower");
