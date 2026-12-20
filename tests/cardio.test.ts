import { describe, expect, it } from 'vitest';
import { garminFields, garminWorkout } from '../lib/sources/garmin';
import { edwards, statsFromSeries, tanaka, zoneOf } from '../lib/sources/hr';
import { mergeSources } from '../lib/sources/merge';
import { ouraWorkout } from '../lib/sources/oura';

describe('heart rate zones', () => {
  it('estimates max HR and classifies zones', () => {
    expect(tanaka(31)).toBe(186);
    expect(zoneOf(120, 186)).toBe(2);
    expect(zoneOf(170, 186)).toBe(5);
    expect(zoneOf(80, 186)).toBe(0);
  });
  it('turns a sample series into average, peak and zone minutes', () => {
    const t0 = Date.parse('2026-12-19T15:00:00Z');
    const s = Array.from({ length: 21 }, (_, i) => ({ t: t0 + i * 60_000, bpm: i < 10 ? 125 : 160 }));
    const st = statsFromSeries(s, t0, t0 + 20 * 60_000, 186)!;
    expect(st.maxHr).toBe(160);
    expect(st.zones[1]).toBe(10); // 125 bpm = 67 % → zone 2
    expect(st.zones[3]).toBe(10); // 160 bpm = 86 % → zone 4 (the sample at the window end adds nothing)
    expect(edwards(st.zones)).toBe(10 * 2 + 10 * 4);
  });
});

describe('session cardio from sources', () => {
  it('reads Garmin cardio fields', () => {
    const a = { startTimeLocal: '2026-12-19 15:02:00', duration: 570, activityType: { typeKey: 'treadmill_running' }, averageHR: 158, maxHR: 176, hrTimeInZone_1: 30, hrTimeInZone_2: 60, hrTimeInZone_3: 180, hrTimeInZone_4: 240, hrTimeInZone_5: 60, aerobicTrainingEffect: 2.8, anaerobicTrainingEffect: 1.2, activityTrainingLoad: 41, calories: 98 };
    const { w } = garminWorkout(a)!;
    expect(w).toMatchObject({ avgHr: 158, maxHr: 176, zones: [0.5, 1, 3, 4, 1], te: 2.8, teAn: 1.2, load: 41, kcal: 98, hrSrc: 'garmin' });
    expect(garminFields([a])).toContain('hrTimeInZone_1');
  });
  it('computes Oura session stats from the heart-rate series', () => {
    const t0 = Date.parse('2026-12-19T15:14:00+01:00');
    const w = { activity: 'hiit', intensity: 'hard', calories: 210, start_datetime: '2026-12-19T15:14:00+01:00', end_datetime: '2026-12-19T15:39:00+01:00', _hr: Array.from({ length: 26 }, (_, i) => ({ t: t0 + i * 60_000, bpm: 150 })) };
    expect(ouraWorkout(w, 186)).toMatchObject({ kind: 'hiit', time: '15:14', minutes: 25, avgHr: 150, intensity: 'hard', kcal: 210, hrSrc: 'oura' });
  });
  it('lets the watch enrich a session both sources saw', () => {
    const o = { source: 'oura' as const, kind: 'course' as const, label: 'running', time: '07:00', minutes: 40, avgHr: 140, hrSrc: 'oura' as const };
    const g = { source: 'garmin' as const, kind: 'course' as const, label: 'running', time: '07:02', minutes: 39, avgHr: 152, maxHr: 171, zones: [1, 8, 20, 9, 1], te: 3.4, hrSrc: 'garmin' as const };
    const [d] = mergeSources([{ day: 'x', workouts: [o], tags: [] }], [{ day: 'x', workouts: [g], tags: [] }]);
    expect(d.workouts).toHaveLength(1);
    expect(d.workouts[0]).toMatchObject({ source: 'oura', avgHr: 152, maxHr: 171, te: 3.4, hrSrc: 'garmin' });
  });
});

describe('Oura heart-rate request', () => {
  it('calls /v2/usercollection/heartrate with second-precision datetimes', async () => {
    const { heartrate } = await import('../lib/sources/oura');
    const urls: string[] = [];
    const orig = globalThis.fetch;
    globalThis.fetch = (async (u: string | URL) => { urls.push(String(u)); return new Response(JSON.stringify({ data: [{ bpm: 140, timestamp: '2026-12-19T15:15:00+00:00' }] })); }) as typeof fetch;
    try {
      const s = await heartrate('t', '2026-12-19T15:14:00+01:00', '2026-12-19T15:39:00+01:00');
      expect(s).toHaveLength(1);
      expect(urls[0]).toMatch(/^https:\/\/api\.ouraring\.com\/v2\/usercollection\/heartrate\?/);
      expect(urls[0]).toContain('start_datetime=2026-12-19T14%3A13%3A00Z');
    } finally { globalThis.fetch = orig; }
  });
});

describe('VO2 max and cardiovascular age', () => {
  it('keeps old measurements as history without creating empty days', async () => {
    const { normalizeOura, heartHistory, OURA_SCOPES } = await import('../lib/sources/oura');
    expect(OURA_SCOPES).toContain('heart_health');
    const raw: any = { dailyActivity: [{ day: '2026-12-19', steps: 8000 }], dailyReadiness: [], sleep: [], workouts: [], tags: [],
      vo2: [{ day: '2026-11-02', vo2_max: 39.4 }, { day: '2026-12-19', vo2_max: 40.1 }], cardioAge: [{ day: '2026-12-01', vascular_age: 28 }] };
    const days = normalizeOura(raw);
    expect(days.map((d) => d.day)).toEqual(['2026-12-19']);
    expect(days[0].vo2max).toBe(40.1);
    expect(heartHistory(raw)).toEqual({ vo2: [{ day: '2026-11-02', v: 39.4 }, { day: '2026-12-19', v: 40.1 }], cva: [{ day: '2026-12-01', v: 28 }] });
  });
});
