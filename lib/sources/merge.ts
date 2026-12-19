import type { DailyRecord, Workout } from '../types';

const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

/**
 * Deux séances sont la même si elles démarrent à moins de 5 min d'écart, ou si elles se chevauchent
 * sur au moins la moitié de la plus courte. Deux séances enchaînées (un run de 10 min puis un HIIT)
 * restent donc distinctes, même si elles démarrent à quelques minutes l'une de l'autre.
 */
export const overlaps = (a: Workout, b: Workout) => {
  const as = toMin(a.time), bs = toMin(b.time);
  if (Math.abs(as - bs) < 5) return true;
  const shared = Math.min(as + a.minutes, bs + b.minutes) - Math.max(as, bs);
  return shared > 0 && shared >= 0.5 * Math.max(1, Math.min(a.minutes, b.minutes));
};

/** Séances Garmin écartées parce qu'Oura les a déjà, pour le journal de synchro. */
export function droppedGarmin(oura: DailyRecord[], garmin: DailyRecord[]): string[] {
  const byDay = new Map(oura.map((d) => [d.day, d]));
  const out: string[] = [];
  for (const g of garmin) for (const w of g.workouts) {
    const twin = byDay.get(g.day)?.workouts.find((o) => o.source === 'oura' && overlaps(o, w));
    if (twin) out.push(`${g.day} ${w.label} ${w.time} (${w.minutes} min) = Oura ${twin.label} ${twin.time}`);
  }
  return out;
}

/**
 * Fusionne Oura et Garmin. Oura fait foi pour tout ce qu'elle mesure, séances comprises ;
 * une séance Garmin n'est ajoutée que si aucune séance Oura ne la recouvre ce jour-là.
 */
export function mergeSources(oura: DailyRecord[], garmin: DailyRecord[]): DailyRecord[] {
  const out = new Map<string, DailyRecord>();
  for (const d of oura) out.set(d.day, { ...d, workouts: [...d.workouts], tags: [...d.tags] });
  for (const g of garmin) {
    const cur = out.get(g.day) ?? { day: g.day, workouts: [], tags: [] };
    const extra = g.workouts.filter((w) => {
      const i = cur.workouts.findIndex((o) => o.source === 'oura' && overlaps(o, w));
      if (i < 0) return true;
      // Même séance : Oura garde la séance, la montre apporte ses données cardio, plus fiables à l'effort.
      if (w.avgHr) {
        const { avgHr, maxHr, zones, te, teAn, load } = w;
        cur.workouts[i] = { ...cur.workouts[i], avgHr, maxHr, zones: zones ?? cur.workouts[i].zones, te, teAn, load, hrSrc: 'garmin' };
      }
      return false;
    });
    cur.workouts = [...cur.workouts, ...extra].sort((a, b) => a.time.localeCompare(b.time));
    out.set(g.day, cur);
  }
  return [...out.values()].sort((a, b) => a.day.localeCompare(b.day));
}

/** Les journées fraîches remplacent les anciennes pour la même date ; le reste est conservé. */
export function upsertDays(existing: DailyRecord[], fresh: DailyRecord[], keep = 400): DailyRecord[] {
  const map = new Map(existing.map((d) => [d.day, d]));
  for (const d of fresh) map.set(d.day, d);
  return [...map.values()].sort((a, b) => a.day.localeCompare(b.day)).slice(-keep);
}
