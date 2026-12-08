-- Bookings and intake answers are served through application-authorized APIs, never direct anonymous database reads.
ALTER TABLE "Booking" ENABLE ROW LEVEL SECURITY;
