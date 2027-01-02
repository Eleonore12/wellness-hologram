import { garminKept, pullGarmin, typeCounts } from './garmin';
import { garminConfigured, garminFields, keyDaysLeft } from './sources/garmin';
import { tanaka } from './sources/hr';
import { droppedGarmin, mergeSources, upsertDays } from './sources/merge';
import { localNow, mealTotals } from './meals';
import type { Targets } from './nutrition';
import { addNames, fetchOura, fetchWorkouts, freshTokens, heartHistory, normalizeOura, ouraConfigured, type OuraRaw } from './sources/oura';
import * as store from './store';
import type { DailyRecord } from './types';

const iso = (d: Date) => d.toISOString().slice(0, 10);

export async function sync(): Promise<{ ok: boolean; log: string[]; days: number }> {
  const log: string[] = [];
  const existing = await store.getDays();
  const end = new Date(Date.now() + 86400000);
  const start = new Date(Date.now() - (existing.length ? 14 : 90) * 86400000);
  let oura: DailyRecord[] = [], garmin: DailyRecord[] = [];
  let raw: OuraRaw | null = null, ouraLine = '', acts: any[] = [], named: any[] | null = null;

  const tokens = await store.getOuraTokens();
  if (tokens && ouraConfigured()) {
    try {
      const { tokens: t, changed } = await freshTokens(tokens);
      if (changed) await store.setOuraTokens(t);
      const diag: string[] = [];
      raw = await fetchOura(t.access_token, iso(start), iso(end), diag);
      log.push(...diag);
      if (existing.length && !(await store.getNamesDone())) {
        const from = new Date(Date.now() - 180 * 86400000);
        named = await fetchWorkouts(t.access_token, iso(from), iso(end)).catch(() => null);
      }
      ouraLine = `sommeil ${raw.sleep.length}, séances ${raw.workouts.length}, tags ${raw.tags.length}`;
    } catch (e) { log.push(`Oura : ${(e as Error).message}`); }
  } else log.push('Oura : pas encore connecté');

  let garminActs = 0, garminErr: string | null = null;
  if (garminConfigured()) {
    try {
      const r = await pullGarmin(iso(start), iso(end));
      garmin = r.days; garminActs = r.acts.length; acts = r.acts;
    } catch (e) { garminErr = (e as Error).message; log.push(`Garmin : ${garminErr}`); }
  } else log.push('Garmin : pas encore configuré');

  // FC max : réglée à la main (la même valeur que dans Oura, Réglages > Activité), sinon l'estimation selon l'âge.
  // Les pics des capteurs optiques sont trop souvent des artefacts pour servir de référence.
  const age = new Date().getFullYear() - (Number(process.env.PROFILE_BIRTH_YEAR) || 1995);
  const hrMax = Number(process.env.PROFILE_HR_MAX) || tanaka(age);
  await store.setHrMax(hrMax);
  if (raw) {
    oura = normalizeOura(raw, hrMax);
    const h = heartHistory(raw), old = await store.getHeart();
    const mergeH = (a: { day: string; v: number }[], b: { day: string; v: number }[]) => [...new Map([...a, ...b].map((x) => [x.day, x])).values()].sort((x, y) => x.day.localeCompare(y.day)).slice(-400);
    await store.setHeart({ vo2: mergeH(old.vo2, h.vo2), cva: mergeH(old.cva, h.cva) });
    log.push(`Oura : ${oura.length} jours (${ouraLine}, VO2 max ${h.vo2.length ? h.vo2[h.vo2.length - 1].v + ' le ' + h.vo2[h.vo2.length - 1].day : 'aucune'}, âge cardio ${h.cva.length ? h.cva[h.cva.length - 1].v + ' le ' + h.cva[h.cva.length - 1].day : 'aucun'})`);
  }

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
    const withHr = merged.flatMap((d) => d.workouts).filter((w) => w.avgHr);
    log.push(`Cardio : ${withHr.length} séances avec FC (montre ${withHr.filter((w) => w.hrSrc === 'garmin').length}, bague ${withHr.filter((w) => w.hrSrc === 'oura').length}) · FC max retenue ${hrMax} bpm · champs Garmin : ${garminFields(acts).join(', ') || 'aucun'}`);
    log.push(`Garmin : ${garminActs} activités, ${added} ajoutées (absentes d’Oura)${recent.length ? ` · dernières : ${recent.join(', ')}` : ''}${dup.length ? ` · déjà dans Oura : ${dup.slice(-3).join(' ; ')}` : ''}`);
    await store.setGarminStatus({ ok: true, at: stamp, activities: garminActs, added, types: typeCounts(garmin) });
  } else if (garminErr) await store.setGarminStatus({ ok: false, at: stamp, error: garminErr });
  let all = upsertDays(existing, merged);
  if (named) {
    all = addNames(all, named);
    await store.setNamesDone();
  }
  const others = oura.flatMap((d) => d.workouts).filter((w) => /^other$/i.test(w.label));
  if (others.length) log.push(`Activités Oura « Other » : ${others.length}, dont ${others.filter((w) => w.name).length} avec un nom (${[...new Set(others.map((w) => w.name).filter(Boolean))].slice(0, 4).join(', ') || 'aucun'})`);
  await writeLog();
  await store.setDays(all);
  await store.setLastSync(stamp);
  return { ok: true, log, days: all.length };
}

/** Objectifs du jour : ceux réglés dans l'app, sinon ceux des variables (Foodvisor). */
export async function foodTargets(): Promise<Targets> {
  return (await store.getTargets()) ?? {
    kcal: Number(process.env.TARGET_KCAL) || 1800,
    prot: Number(process.env.TARGET_PROTEIN_G) || 106,
    carbs: Number(process.env.TARGET_CARBS_G) || 217,
    fat: Number(process.env.TARGET_FAT_G) || 64,
    fib: Number(process.env.TARGET_FIBER_G) || 29,
    adjust: true,
  };
}

/** Repas et conseils de trois mois (le mois en cours et les deux d'avant), bilans et objectifs. Les mois plus anciens sont lus à la demande. */
export async function nutritionState() {
  const month = localNow().day.slice(0, 7);
  const months = [0, 1, 2].map((n) => { const d = new Date(`${month}-01T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() - n); return d.toISOString().slice(0, 10); });
  const [meals, notes, weeks, targets] = await Promise.all([Promise.all(months.map(store.getMealsMonth)), Promise.all(months.map(store.getNotesMonth)), store.getReviews(), foodTargets()]);
  return { months: months.map((m) => m.slice(0, 7)), meals: meals.flat(), notes: notes.flat(), weeks: weeks.slice(-26), targets };
}

async function claudeState() {
  const status = await store.getClaudeStatus();
  const meals = await store.getMealsMonth(localNow().day);
  const last = meals[meals.length - 1];
  return { connected: Boolean(status), last: last ? { name: last.name, day: last.day, time: last.time, ...mealTotals(last) } : null };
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
      hrMax: (await store.getHrMax()) ?? null,
      food: await foodTargets(),
    },
    heart: await store.getHeart(),
    labs: await store.getLabs(),
    labPlan: (await store.getLabPlan()) ?? null,
    sport: await store.getSport(),
    claude: await claudeState(),
    nutrition: await nutritionState(),
  };
}
