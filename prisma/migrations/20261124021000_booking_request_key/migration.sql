ALTER TABLE "Booking" ADD COLUMN "requestKey" TEXT;
CREATE UNIQUE INDEX "Booking_requestKey_key" ON "Booking"("requestKey");
