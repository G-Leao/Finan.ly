-- CreateEnum
CREATE TYPE "Confidence" AS ENUM ('HIGH', 'MEDIUM', 'LOW');

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN "confidence" "Confidence",
ADD COLUMN "directionReason" TEXT;

-- Dados antigos: só se sabe que as linhas incertas são de baixa confiança; o resto fica nulo
UPDATE "Transaction" SET "confidence" = 'LOW' WHERE "uncertain" = true;
