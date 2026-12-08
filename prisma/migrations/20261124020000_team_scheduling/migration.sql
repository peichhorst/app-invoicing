-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "cancelReason" TEXT,
ADD COLUMN     "cancelledAt" TIMESTAMP(3),
ADD COLUMN     "currency" TEXT NOT NULL DEFAULT 'usd',
ADD COLUMN     "eventTypeId" TEXT,
ADD COLUMN     "googleSyncError" TEXT,
ADD COLUMN     "intakeAnswers" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "invoiceId" TEXT,
ADD COLUMN     "manageTokenExpiresAt" TIMESTAMP(3),
ADD COLUMN     "manageTokenHash" TEXT,
ADD COLUMN     "paymentExpiresAt" TIMESTAMP(3),
ADD COLUMN     "priceCents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "googleLastSyncedAt" TIMESTAMP(3),
ADD COLUMN     "googleSyncError" TEXT,
ADD COLUMN     "googleSyncToken" TEXT,
ADD COLUMN     "googleWatchToken" TEXT;

-- CreateTable
CREATE TABLE "SchedulingEventType" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "mode" TEXT NOT NULL DEFAULT 'INDIVIDUAL',
    "timezone" TEXT NOT NULL DEFAULT 'America/Los_Angeles',
    "duration" INTEGER NOT NULL DEFAULT 30,
    "buffer" INTEGER NOT NULL DEFAULT 0,
    "noticeMinutes" INTEGER NOT NULL DEFAULT 60,
    "horizonDays" INTEGER NOT NULL DEFAULT 60,
    "priceCents" INTEGER NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'usd',
    "location" TEXT,
    "intakeQuestions" JSONB NOT NULL DEFAULT '[]',
    "reminderMinutes" JSONB NOT NULL DEFAULT '[1440,60]',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SchedulingEventType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SchedulingHost" (
    "eventTypeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "assignedCount" INTEGER NOT NULL DEFAULT 0,
    "lastAssignedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SchedulingHost_pkey" PRIMARY KEY ("eventTypeId","userId")
);

-- CreateTable
CREATE TABLE "AvailabilityException" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "closed" BOOLEAN NOT NULL DEFAULT true,
    "windows" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AvailabilityException_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingParticipant" (
    "bookingId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "googleEventId" TEXT,
    "googleEtag" TEXT,
    "lastSyncedAt" TIMESTAMP(3),

    CONSTRAINT "BookingParticipant_pkey" PRIMARY KEY ("bookingId","userId")
);

-- CreateTable
CREATE TABLE "BookingNotification" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lockedAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "error" TEXT,
    "payload" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookingNotification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RateLimitBucket" (
    "id" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RateLimitBucket_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SchedulingEventType_slug_key" ON "SchedulingEventType"("slug");

-- CreateIndex
CREATE INDEX "SchedulingEventType_companyId_active_idx" ON "SchedulingEventType"("companyId", "active");

-- CreateIndex
CREATE INDEX "SchedulingHost_userId_idx" ON "SchedulingHost"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "AvailabilityException_userId_date_key" ON "AvailabilityException"("userId", "date");

-- CreateIndex
CREATE INDEX "BookingParticipant_userId_idx" ON "BookingParticipant"("userId");

-- CreateIndex
CREATE INDEX "BookingParticipant_userId_googleEventId_idx" ON "BookingParticipant"("userId", "googleEventId");

-- CreateIndex
CREATE UNIQUE INDEX "BookingNotification_key_key" ON "BookingNotification"("key");

-- CreateIndex
CREATE INDEX "BookingNotification_status_dueAt_idx" ON "BookingNotification"("status", "dueAt");

-- CreateIndex
CREATE INDEX "RateLimitBucket_expiresAt_idx" ON "RateLimitBucket"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_invoiceId_key" ON "Booking"("invoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_manageTokenHash_key" ON "Booking"("manageTokenHash");

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_eventTypeId_fkey" FOREIGN KEY ("eventTypeId") REFERENCES "SchedulingEventType"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchedulingEventType" ADD CONSTRAINT "SchedulingEventType_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchedulingEventType" ADD CONSTRAINT "SchedulingEventType_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchedulingHost" ADD CONSTRAINT "SchedulingHost_eventTypeId_fkey" FOREIGN KEY ("eventTypeId") REFERENCES "SchedulingEventType"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchedulingHost" ADD CONSTRAINT "SchedulingHost_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AvailabilityException" ADD CONSTRAINT "AvailabilityException_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingParticipant" ADD CONSTRAINT "BookingParticipant_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingParticipant" ADD CONSTRAINT "BookingParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingNotification" ADD CONSTRAINT "BookingNotification_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Guard scheduling configuration even for callers outside the application API.
ALTER TABLE "SchedulingEventType" ADD CONSTRAINT "SchedulingEventType_configuration_check" CHECK (
  "mode" IN ('INDIVIDUAL','MEMBER','ROUND_ROBIN','COLLECTIVE') AND "duration" BETWEEN 5 AND 480
  AND "buffer" BETWEEN 0 AND 480 AND "noticeMinutes" BETWEEN 0 AND 10080 AND "horizonDays" BETWEEN 1 AND 180
  AND "priceCents" >= 0 AND "currency" = 'usd'
);
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_priceCents_check" CHECK ("priceCents" >= 0);
-- Existing individual bookings already reserve their primary host.
INSERT INTO "BookingParticipant" ("bookingId", "userId") SELECT id, "userId" FROM "Booking" ON CONFLICT DO NOTHING;
