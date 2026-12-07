/**
 * Protection contre les tentatives répétées de connexion (module pur).
 * Une clé (adresse e-mail ou adresse IP) est bloquée après `max` échecs dans la fenêtre,
 * pendant `lockMs`. Les compteurs sont stockés dans la table `login_throttle`.
 */

export type ThrottleState = { failures: number; windowStart: number; lockedUntil: number | null };
export type ThrottleRule = { max: number; windowMs: number; lockMs: number };

export const EMAIL_RULE: ThrottleRule = { max: 5, windowMs: 15 * 60_000, lockMs: 15 * 60_000 };
export const IP_RULE: ThrottleRule = { max: 20, windowMs: 15 * 60_000, lockMs: 15 * 60_000 };

export function isLocked(state: ThrottleState | null, now: number): boolean {
  return Boolean(state?.lockedUntil && state.lockedUntil > now);
}

/** Nouvel état après un échec. */
export function registerFailure(state: ThrottleState | null, now: number, rule: ThrottleRule): ThrottleState {
  const fresh = !state || now - state.windowStart > rule.windowMs || (state.lockedUntil !== null && state.lockedUntil <= now);
  const failures = fresh ? 1 : state.failures + 1;
  const windowStart = fresh ? now : state.windowStart;
  return { failures, windowStart, lockedUntil: failures >= rule.max ? now + rule.lockMs : null };
}
