CREATE TABLE "weight_event_outbox" (
    "eventId" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "goalId" TEXT NOT NULL,
    "envelope" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "SessionEventPublicationStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leaseToken" UUID,
    "leaseUntil" TIMESTAMP(3),
    "lastError" TEXT,
    "publishedAt" TIMESTAMP(3),

    CONSTRAINT "weight_event_outbox_pkey" PRIMARY KEY ("eventId")
);

CREATE UNIQUE INDEX "weight_event_outbox_type_goalId_key" ON "weight_event_outbox"("type", "goalId");
CREATE INDEX "weight_event_outbox_status_nextAttemptAt_leaseUntil_idx" ON "weight_event_outbox"("status", "nextAttemptAt", "leaseUntil");
