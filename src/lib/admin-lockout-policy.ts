export const ADMIN_ACCOUNT_FAILURE_LIMIT = 5;
export const ADMIN_ACCOUNT_LOCK_MS = 15 * 60 * 1000;

export function isAdminAccountLocked(lockedUntil: Date | null, now: Date = new Date()): boolean {
  return lockedUntil !== null && lockedUntil.getTime() > now.getTime();
}
