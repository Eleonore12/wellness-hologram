import { garminKept, pullGarmin, typeCounts } from './garmin';
import { garminConfigured, keyDaysLeft } from './sources/garmin';
import { droppedGarmin, mergeSources, upsertDays } from './sources/merge';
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

  let garminActs = 0, garminErr: string | null = null;
  if (garminConfigured()) {
    try {
      const r = await pullGarmin(iso(start), iso(end));
      garmin = r.days; garminActs = r.acts.length;
    } catch (e) { garminErr = (e as Error).message; log.push(`Garmin : ${garminErr}`); }
  } else log.push('Garmin : pas encore configuré');

  const stamp = new Date().toISOString();
  const writeLog = async () => store.setSyncLog([...(await store.getSyncLog()), `${stamp} · ${log.join(' · ')}`]);
  if (!oura.length && !garmin.length) {
    if (garminConfigured() && !garminErr) {
      log.push(`Garmin : ${garminActs} activités sur la période`);
      await store.setGarminStatus({ ok: true, at: stamp, activities: garminActs, added: 0, types: {} });
    } else if (garminErr) await store.setGarminStatus({ ok: false, at: stamp, error: garminErr });
    await writeLog();
    return { ok: false, log, days: existing.length };
  }
  const merged = mergeSources(oura, garmin);
  if (garminConfigured() && !garminErr) {
    const added = garminKept(merged);
    const dup = droppedGarmin(oura, garmin);
    const recent = garmin.flatMap((d) => d.workouts.map((w) => `${d.day} ${w.label} ${w.time}`)).slice(-3);
    log.push(`Garmin : ${garminActs} activités, ${added} ajoutées (absentes d’Oura)${recent.length ? ` · dernières : ${recent.join(', ')}` : ''}${dup.length ? ` · déjà dans Oura : ${dup.slice(-3).join(' ; ')}` : ''}`);
    await store.setGarminStatus({ ok: true, at: stamp, activities: garminActs, added, types: typeCounts(garmin) });
  } else if (garminErr) await store.setGarminStatus({ ok: false, at: stamp, error: garminErr });
  const all = upsertDays(existing, merged);
  await writeLog();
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
    garmin: garminConfigured() ? { status: await store.getGarminStatus(), keyDaysLeft: keyDaysLeft() } : null,
    persistent: store.hasPersistentStore(),
    lastSync: await store.getLastSync(),
    syncLog: (await store.getSyncLog()).slice(-5).reverse(),
    profile: {
      weightKg: Number(process.env.PROFILE_WEIGHT_KG) || 54,
      birthYear: Number(process.env.PROFILE_BIRTH_YEAR) || 1995,
      // Objectifs du jour réglés dans Foodvisor
      food: {
        kcal: Number(process.env.TARGET_KCAL) || 1800,
        prot: Number(process.env.TARGET_PROTEIN_G) || 100,
        carbs: Number(process.env.TARGET_CARBS_G) || 205,
        fat: Number(process.env.TARGET_FAT_G) || 61,
        fib: Number(process.env.TARGET_FIBER_G) || 27,
      },
    },
  };
}
