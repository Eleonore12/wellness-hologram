import { fetchGarminActivities, garminConfigured, garminToken, normalizeGarmin } from './sources/garmin';
import { mergeSources, upsertDays } from './sources/merge';
import { fetchOura, freshTokens, normalizeOura, ouraConfigured } from './sources/oura';
import * as store from './store';
import type { DailyRecord } from './types';

const iso = (d: Date) => d.toISOString().slice(0, 10);

export async function sync(): Promise<{ ok: boolean; log: string[]; days: number }> {
  const log: string[] = [];
  const existing = await store.getDays();
  const end = new Date(Date.now() + 86400000);
  const start = new Date(Date.now() - (existing.length ? 14 : 90) * 86400000);
  let oura: DailyRecord[] = [], garmin: DailyRecord[] = [];

  const tokens = await store.getOuraTokens();
  if (tokens && ouraConfigured()) {
    try {
      const { tokens: t, changed } = await freshTokens(tokens);
      if (changed) await store.setOuraTokens(t);
      const diag: string[] = [];
      const raw = await fetchOura(t.access_token, iso(start), iso(end), diag);
      oura = normalizeOura(raw);
      log.push(...diag, `Oura : ${oura.length} jours (sommeil ${raw.sleep.length}, séances ${raw.workouts.length}, tags ${raw.tags.length})`);
    } catch (e) { log.push(`Oura : ${(e as Error).message}`); }
  } else log.push('Oura : pas encore connecté');

  if (garminConfigured()) {
    try {
      const token = await garminToken(process.env.GARMIN_API_KEY!);
      const acts = await fetchGarminActivities(token, iso(start), iso(end));
      garmin = normalizeGarmin(acts);
      log.push(`Garmin : ${acts.length} activités`);
    } catch (e) { log.push(`Garmin : ${(e as Error).message}`); }
  } else log.push('Garmin : pas encore configuré');

  const stamp = new Date().toISOString();
  await store.setSyncLog([...(await store.getSyncLog()), `${stamp} · ${log.join(' · ')}`]);
  if (!oura.length && !garmin.length) return { ok: false, log, days: existing.length };
  const all = upsertDays(existing, mergeSources(oura, garmin));
  await store.setDays(all);
  await store.setLastSync(stamp);
  return { ok: true, log, days: all.length };
}

export async function loadState() {
  const tokens = await store.getOuraTokens();
  return {
    days: await store.getDays(),
    manual: await store.getManual(),
    sources: { oura: Boolean(tokens), ouraReady: ouraConfigured(), garmin: garminConfigured() },
    persistent: store.hasPersistentStore(),
    lastSync: await store.getLastSync(),
    syncLog: (await store.getSyncLog()).slice(-5).reverse(),
    profile: { weightKg: Number(process.env.PROFILE_WEIGHT_KG) || 54, birthYear: Number(process.env.PROFILE_BIRTH_YEAR) || 1995 },
  };
}
