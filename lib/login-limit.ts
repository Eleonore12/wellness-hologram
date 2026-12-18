import { createHash } from 'node:crypto';
import type { LoginRecord } from './store';

/** 3 codes erronés en 15 min depuis une même adresse IP → 15 min de blocage. */
export const MAX_FAILS = 3;
export const WINDOW_MS = 15 * 60_000;
export const LOCK_MS = 15 * 60_000;

export const empty = (now: number): LoginRecord => ({ fails: 0, windowStart: now, lockedUntil: 0 });

export const lockedFor = (r: LoginRecord | null, now: number) => (r && r.lockedUntil > now ? r.lockedUntil - now : 0);

/** État après une tentative échouée, et nombre d'essais restants (0 = bloqué). */
export function afterFail(r: LoginRecord | null, now: number): { rec: LoginRecord; left: number } {
  let rec = r && now - r.windowStart < WINDOW_MS && r.lockedUntil <= now ? { ...r } : empty(now);
  rec.fails += 1;
  if (rec.fails >= MAX_FAILS) {
    rec = { fails: 0, windowStart: now, lockedUntil: now + LOCK_MS };
    return { rec, left: 0 };
  }
  return { rec, left: MAX_FAILS - rec.fails };
}

/** Identifiant de l'appelant : IP vue par Vercel, hachée (aucune IP en clair dans la base). */
export function clientId(headers: Headers): string {
  const ip = (headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || headers.get('x-real-ip') || 'unknown';
  return createHash('sha256').update(ip).digest('hex').slice(0, 24);
}
