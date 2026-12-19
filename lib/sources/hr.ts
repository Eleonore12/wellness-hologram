/**
 * Fréquence cardiaque pendant une séance : moyenne, maximum et minutes par zone (% de la FC max),
 * à partir d'une série d'échantillons (Oura) ; et charge d'Edwards (TRIMP par zones).
 */
export interface HrSample { t: number; bpm: number }
export interface HrStats { avgHr: number; maxHr: number; zones: number[] }

/** FC max estimée selon l'âge (Tanaka 2001) : 208 − 0,7 × âge. */
export const tanaka = (age: number) => Math.round(208 - 0.7 * age);

/** Zone 1 à 5 : 50-60, 60-70, 70-80, 80-90, 90-100 % de la FC max (0 = sous 50 %). */
export const zoneOf = (bpm: number, hrMax: number) => {
  const p = bpm / hrMax;
  return p < 0.5 ? 0 : p < 0.6 ? 1 : p < 0.7 ? 2 : p < 0.8 ? 3 : p < 0.9 ? 4 : 5;
};

export function statsFromSeries(samples: HrSample[], startMs: number, endMs: number, hrMax: number): HrStats | undefined {
  const s = samples.filter((x) => x.t >= startMs && x.t <= endMs && x.bpm > 30 && x.bpm < 240).sort((a, b) => a.t - b.t);
  if (s.length < 3) return undefined;
  const zones = [0, 0, 0, 0, 0];
  let sum = 0, dur = 0, max = 0;
  s.forEach((x, i) => {
    const next = s[i + 1]?.t ?? Math.min(endMs, x.t + 60_000);
    const sec = Math.min(300, Math.max(0, (next - x.t) / 1000));
    sum += x.bpm * sec; dur += sec; max = Math.max(max, x.bpm);
    const z = zoneOf(x.bpm, hrMax);
    if (z) zones[z - 1] += sec / 60;
  });
  if (!dur) return undefined;
  return { avgHr: Math.round(sum / dur), maxHr: max, zones: zones.map((m) => Math.round(m * 10) / 10) };
}

/** TRIMP d'Edwards : somme des minutes de chaque zone × numéro de zone. */
export const edwards = (zones: number[]) => Math.round(zones.reduce((s, m, i) => s + m * (i + 1), 0));
