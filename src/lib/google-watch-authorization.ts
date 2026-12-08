import { timingSafeEqual } from 'node:crypto';

/** Authenticate a push against the exact active, unexpired Google watch. */
export function isAuthorizedGoogleWatch(headers: Headers, watch: {
  googleWatchChannelId: string | null;
  googleWatchResourceId: string | null;
  googleWatchToken: string | null;
  googleWatchExpiration: Date | null;
}, now = new Date()): boolean {
  const token = headers.get('x-goog-channel-token');
  if (!token || !watch.googleWatchToken || !watch.googleWatchExpiration || watch.googleWatchExpiration <= now) return false;
  if (headers.get('x-goog-channel-id') !== watch.googleWatchChannelId || headers.get('x-goog-resource-id') !== watch.googleWatchResourceId) return false;
  const actual = Buffer.from(token), expected = Buffer.from(watch.googleWatchToken);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
