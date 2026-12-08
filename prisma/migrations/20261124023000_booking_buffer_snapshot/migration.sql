ALTER TABLE "Booking" ADD COLUMN "bufferMinutes" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_bufferMinutes_check" CHECK ("bufferMinutes" BETWEEN 0 AND 480);
