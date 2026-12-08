-- Scheduling writes and private reads go through the session-authorized application server.
ALTER TABLE "SchedulingEventType" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SchedulingHost" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AvailabilityException" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BookingParticipant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BookingNotification" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "RateLimitBucket" ENABLE ROW LEVEL SECURITY;
