CREATE TABLE "BookingWidgetConfig" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "widgetKey" TEXT NOT NULL DEFAULT 'default',
  "logoUrl" TEXT,
  "headingMeetingType" TEXT,
  "headingYourInformation" TEXT,
  "headingChooseDay" TEXT,
  "headingAvailableSlots" TEXT,
  "labelPhone" TEXT,
  "labelVideo" TEXT,
  "labelInPerson" TEXT,
  "descriptionPhone" TEXT,
  "descriptionVideo" TEXT,
  "descriptionInPerson" TEXT,
  "allowedMeetingTypes" TEXT[] NOT NULL DEFAULT ARRAY['phone','video','inperson']::TEXT[],
  "requireMeetingTypeChoice" BOOLEAN NOT NULL DEFAULT true,
  "durationOptions" TEXT[] NOT NULL DEFAULT ARRAY['15','30','45','60','90','120']::TEXT[],
  "defaultTimeZone" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BookingWidgetConfig_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BookingWidgetConfig_userId_widgetKey_key" ON "BookingWidgetConfig"("userId", "widgetKey");
CREATE INDEX "BookingWidgetConfig_userId_idx" ON "BookingWidgetConfig"("userId");

ALTER TABLE "BookingWidgetConfig"
ADD CONSTRAINT "BookingWidgetConfig_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
