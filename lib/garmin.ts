import { fetchGarminActivities, GarminError, normalizeGarmin, requestGarminToken } from './sources/garmin';
import * as store from './store';
import type { DailyRecord } from './types';

/** Jeton Garmin en cache (24 h), renouvelé 10 min avant expiration. */
async function token(force = false): Promise<string> {
  const cached = force ? null : await store.getGarminToken();
  if (cached && cached.exp - Date.now() > 10 * 60_000) return cached.token;
  const t = await requestGarminToken(process.env.GARMIN_API_KEY!);
  await store.setGarminToken(t);
  return t.token;
}

/** Lit les activités Garmin ; si le jeton en cache est refusé, en redemande un une fois. */
export async function pullGarmin(startDate: string, endDate: string): Promise<{ acts: any[]; days: DailyRecord[] }> {
  let acts: any[];
  try {
    acts = await fetchGarminActivities(await token(), startDate, endDate);
  } catch (e) {
    if (!(e instanceof GarminError) || (e.status !== 401 && e.status !== 403)) throw e;
    await store.setGarminToken(null);
    acts = await fetchGarminActivities(await token(true), startDate, endDate);
  }
  return { acts, days: normalizeGarmin(acts) };
}

export function typeCounts(days: DailyRecord[]): Record<string, number> {
  const c: Record<string, number> = {};
  for (const d of days) for (const w of d.workouts ?? []) c[w.label] = (c[w.label] ?? 0) + 1;
  return c;
}

/** Séances Garmin retenues après fusion (celles qu'Oura n'a pas). */
export const garminKept = (merged: DailyRecord[]) =>
  merged.reduce((n, d) => n + (d.workouts ?? []).filter(w => w.source === 'garmin').length, 0);
