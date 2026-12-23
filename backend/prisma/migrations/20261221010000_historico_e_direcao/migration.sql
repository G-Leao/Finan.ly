-- CreateTable
CREATE TABLE "TransactionEdit" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "oldValue" TEXT,
    "newValue" TEXT,
    "undone" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TransactionEdit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DirectionPref" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "type" "TxType" NOT NULL,

    CONSTRAINT "DirectionPref_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TransactionEdit_transactionId_createdAt_idx" ON "TransactionEdit"("transactionId", "createdAt");

-- CreateIndex
CREATE INDEX "TransactionEdit_userId_idx" ON "TransactionEdit"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "DirectionPref_userId_key_key" ON "DirectionPref"("userId", "key");

-- AddForeignKey
ALTER TABLE "TransactionEdit" ADD CONSTRAINT "TransactionEdit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransactionEdit" ADD CONSTRAINT "TransactionEdit_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DirectionPref" ADD CONSTRAINT "DirectionPref_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
