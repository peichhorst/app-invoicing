CREATE TYPE "OutboundEmailProvider" AS ENUM ('clientwave', 'google');

ALTER TABLE "User"
ADD COLUMN "outboundEmailProvider" "OutboundEmailProvider" NOT NULL DEFAULT 'clientwave';

UPDATE "User"
SET "outboundEmailProvider" = 'google'
WHERE "googleCalendarConnected" = true;
