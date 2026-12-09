/*
  Warnings:

  - A unique constraint covering the columns `[userId,fileHash]` on the table `Statement` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "Necessity" AS ENUM ('ESSENTIAL', 'NON_ESSENTIAL');

-- AlterTable
ALTER TABLE "Statement" ADD COLUMN     "fileHash" TEXT;

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "confirmed" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "necessity" "Necessity",
ADD COLUMN     "uncertain" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "Preference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "category" TEXT,
    "necessity" "Necessity",

    CONSTRAINT "Preference_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Preference_userId_key_key" ON "Preference"("userId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "Statement_userId_fileHash_key" ON "Statement"("userId", "fileHash");

-- AddForeignKey
ALTER TABLE "Preference" ADD CONSTRAINT "Preference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
