import type { DailyRecord, Workout } from '../types';

const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

/** Deux séances se recouvrent si leurs intervalles se chevauchent ou démarrent à moins de 20 min d'écart. */
export const overlaps = (a: Workout, b: Workout) => {
  const as = toMin(a.time), bs = toMin(b.time);
  return Math.abs(as - bs) < 20 || (as < bs + b.minutes && bs < as + a.minutes);
};

/**
 * Fusionne Oura et Garmin. Oura fait foi pour tout ce qu'elle mesure, séances comprises ;
 * une séance Garmin n'est ajoutée que si aucune séance Oura ne la recouvre ce jour-là.
 */
export function mergeSources(oura: DailyRecord[], garmin: DailyRecord[]): DailyRecord[] {
  const out = new Map<string, DailyRecord>();
  for (const d of oura) out.set(d.day, { ...d, workouts: [...d.workouts], tags: [...d.tags] });
  for (const g of garmin) {
    const cur = out.get(g.day) ?? { day: g.day, workouts: [], tags: [] };
    const extra = g.workouts.filter((w) => !cur.workouts.some((o) => o.source === 'oura' && overlaps(o, w)));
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
