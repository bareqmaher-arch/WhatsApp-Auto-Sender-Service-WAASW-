-- CreateEnum
CREATE TYPE "MsgContentType" AS ENUM ('TEXT', 'IMAGE', 'VIDEO', 'AUDIO', 'DOCUMENT', 'STICKER', 'OTHER');

-- CreateTable
CREATE TABLE "WaMessage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "chatJid" TEXT NOT NULL,
    "waMessageId" TEXT NOT NULL,
    "fromMe" BOOLEAN NOT NULL DEFAULT false,
    "senderJid" TEXT,
    "type" "MsgContentType" NOT NULL DEFAULT 'TEXT',
    "body" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WaMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WaMessage_userId_chatJid_timestamp_idx" ON "WaMessage"("userId", "chatJid", "timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "WaMessage_userId_waMessageId_key" ON "WaMessage"("userId", "waMessageId");

-- AddForeignKey
ALTER TABLE "WaMessage" ADD CONSTRAINT "WaMessage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
