import { describe, expect, it } from 'vitest';
import { applyPatch } from '../lib/manual';
import { garminWorkout, normalizeGarmin } from '../lib/sources/garmin';
import { workoutKind } from '../lib/sources/kinds';
import { mergeSources, overlaps, upsertDays } from '../lib/sources/merge';
import { addNames, localTime, longestInactive, normalizeOura, ouraWorkout } from '../lib/sources/oura';
import type { DailyRecord } from '../lib/types';

const empty = { dailyActivity: [], dailyReadiness: [], sleep: [], workouts: [], tags: [], vo2: [], cardioAge: [] };

describe('Oura', () => {
  it('reads local time from offset timestamps', () => {
    expect(localTime('2026-12-16T23:41:12+01:00')).toBe('23:41');
    expect(localTime(undefined)).toBeUndefined();
  });
  it('finds the longest inactive stretch in 5-minute classes', () => {
    expect(longestInactive('1112223222222333')).toBe(30);
    expect(longestInactive(undefined)).toBeUndefined();
  });
  it('normalizes sleep, readiness, activity, tags and cardio age into days', () => {
    const days = normalizeOura({
      ...empty,
      sleep: [
        { day: '2026-12-17', type: 'long_sleep', total_sleep_duration: 24720, deep_sleep_duration: 3480, bedtime_start: '2026-12-16T23:40:00+01:00', average_hrv: 58.4, lowest_heart_rate: 54, average_breath: 14.62 },
        { day: '2026-12-17', type: 'late_nap', total_sleep_duration: 1200 },
      ],
      dailyReadiness: [{ day: '2026-12-17', score: 78, temperature_deviation: 0.081 }],
      dailyActivity: [{ day: '2026-12-17', steps: 6240, sedentary_time: 30000, class_5_min: '2222223', inactivity_alerts: 2 }],
      tags: [
        { tag_type_code: 'tag_generic_caffeine', start_time: '2026-12-17T15:10:00+01:00', start_day: '2026-12-17' },
        { tag_type_code: 'tag_generic_sauna', start_time: '2026-12-17T18:15:00+01:00', start_day: '2026-12-17' },
        { tag_type_code: 'tag_generic_nap', start_day: '2026-12-17' },
      ],
      cardioAge: [{ day: '2026-12-17', vascular_age: 29 }],
      vo2: [{ day: '2026-12-17', vo2_max: 39.1 }],
    });
    expect(days).toHaveLength(1);
    const d = days[0];
    expect(d).toMatchObject({ sleepMin: 412, deepMin: 58, bedtime: '23:40', hrvMs: 58, restingHr: 54, respRate: 14.6, readiness: 78, tempDev: 0.08, steps: 6240, sitMaxMin: 30, vascularAge: 29, vo2max: 39.1 });
    expect(d.tags).toEqual([{ kind: 'coffee', time: '15:10' }, { kind: 'sauna', time: '18:15' }]);
  });
  it('reads the name given by hand, and adds it to stored days without losing heart rate', () => {
    const raw = { day: '2026-12-17', activity: 'other', label: ' Sauna et bain froid ', start_datetime: '2026-12-17T18:10:00+01:00', end_datetime: '2026-12-17T19:25:00+01:00' };
    expect(ouraWorkout(raw)).toMatchObject({ kind: 'other', label: 'other', name: 'Sauna et bain froid', minutes: 75 });
    expect(ouraWorkout({ ...raw, label: 'Pilates' }).kind).toBe('muscu');
    expect(ouraWorkout({ ...raw, label: null }).name).toBeUndefined();
    const old: DailyRecord[] = [{ day: '2026-12-17', tags: [], workouts: [{ source: 'oura', kind: 'other', label: 'other', time: '18:10', minutes: 75, avgHr: 102 }, { source: 'garmin', kind: 'course', label: 'running', time: '18:10', minutes: 30 }] }];
    const next = addNames(old, [raw]);
    expect(next[0].workouts[0]).toMatchObject({ name: 'Sauna et bain froid', avgHr: 102 });
    expect(next[0].workouts[1].name).toBeUndefined();
  });
  it('maps workouts to engine kinds', () => {
    const w = ouraWorkout({ activity: 'strengthTraining', start_datetime: '2026-12-17T12:30:00+01:00', end_datetime: '2026-12-17T13:15:00+01:00' });
    expect(w).toMatchObject({ kind: 'muscu', time: '12:30', minutes: 45, source: 'oura' });
    expect(workoutKind('running')).toBe('course');
    expect(workoutKind('cycling')).toBe('cardio');
    expect(workoutKind('walking')).toBe('other');
  });
});

describe('Garmin', () => {
  it('uses the local start time of the activity', () => {
    const r = garminWorkout({ startTimeLocal: '2026-12-17 18:30:00', startTimeGMT: '2026-12-17 17:30:00', duration: 2100, activityType: { typeKey: 'running' } });
    expect(r).toEqual({ day: '2026-12-17', w: { source: 'garmin', kind: 'course', label: 'running', time: '18:30', minutes: 35 } });
  });
  it('skips activities without time or duration', () => {
    expect(normalizeGarmin([{ activityType: { typeKey: 'running' } }])).toEqual([]);
  });
});

describe('merge', () => {
  const day = (o: Partial<DailyRecord>): DailyRecord => ({ day: '2026-12-17', workouts: [], tags: [], ...o });
  it('keeps Oura and adds only Garmin sessions Oura does not have', () => {
    const oura = [day({ sleepMin: 400, workouts: [{ source: 'oura', kind: 'muscu', label: 'strength', time: '12:30', minutes: 45 }] })];
    const garmin = [day({ workouts: [
      { source: 'garmin', kind: 'muscu', label: 'strength_training', time: '12:34', minutes: 44 },
      { source: 'garmin', kind: 'course', label: 'running', time: '19:00', minutes: 30 },
    ] })];
    const m = mergeSources(oura, garmin);
    expect(m[0].sleepMin).toBe(400);
    expect(m[0].workouts.map((w) => `${w.source}:${w.time}`)).toEqual(['oura:12:30', 'garmin:19:00']);
  });
  it('detects overlapping sessions', () => {
    expect(overlaps({ source: 'oura', kind: 'course', label: '', time: '10:00', minutes: 60 }, { source: 'garmin', kind: 'course', label: '', time: '10:40', minutes: 20 })).toBe(true);
    expect(overlaps({ source: 'oura', kind: 'course', label: '', time: '10:00', minutes: 30 }, { source: 'garmin', kind: 'course', label: '', time: '11:00', minutes: 20 })).toBe(false);
  });
  it('lets fresh days replace stored ones', () => {
    const r = upsertDays([day({ day: '2026-12-16', steps: 1 }), day({ steps: 2 })], [day({ steps: 3 })]);
    expect(r.map((d) => d.steps)).toEqual([1, 3]);
  });
});

describe('manual entries', () => {
  it('accepts a valid patch and sorts coffees', () => {
    const r = applyPatch('2026-12-17', {}, { checks: { crea: 5 }, times: { crea: '08:12' }, coffees: ['15:10', '08:05'], sauna: { n: 4, min: 15, temp: 80, time: '18:15' }, prot: 60 });
    expect(r.ok && r.value.coffees).toEqual(['08:05', '15:10']);
  });
  it('rejects unknown products, bad times and bad dates', () => {
    expect(applyPatch('2026-12-17', {}, { checks: { aspirin: 1 } }).ok).toBe(false);
    expect(applyPatch('2026-12-17', {}, { coffees: ['25:00'] }).ok).toBe(false);
    expect(applyPatch('17/12', {}, {}).ok).toBe(false);
  });
});

describe('back-to-back sessions', () => {
  it('keeps a 10-minute Garmin run followed by an Oura HIIT', async () => {
    const { mergeSources, overlaps, droppedGarmin } = await import('../lib/sources/merge');
    const run = { source: 'garmin' as const, kind: 'course' as const, label: 'treadmill_running', time: '15:02', minutes: 10 };
    const hiit = { source: 'oura' as const, kind: 'hiit' as const, label: 'hiit', time: '15:14', minutes: 25 };
    const sauna = { source: 'oura' as const, kind: 'other' as const, label: 'sauna', time: '16:00', minutes: 45 };
    expect(overlaps(hiit, run)).toBe(false);
    const day = mergeSources([{ day: '2026-12-19', workouts: [hiit, sauna], tags: [] }], [{ day: '2026-12-19', workouts: [run], tags: [] }]);
    expect(day[0].workouts.map((w) => w.label)).toEqual(['treadmill_running', 'hiit', 'sauna']);
    expect(droppedGarmin([{ day: '2026-12-19', workouts: [hiit], tags: [] }], [{ day: '2026-12-19', workouts: [run], tags: [] }])).toEqual([]);
  });
  it('still drops the same session seen by both', async () => {
    const { overlaps } = await import('../lib/sources/merge');
    const g = { source: 'garmin' as const, kind: 'course' as const, label: 'running', time: '07:00', minutes: 40 };
    expect(overlaps({ ...g, source: 'oura', label: 'running', time: '07:03', minutes: 38 }, g)).toBe(true);
    expect(overlaps({ ...g, source: 'oura', label: 'running', time: '07:12', minutes: 30 }, g)).toBe(true);
  });
});

describe('a run inside a ring-recorded HIIT', () => {
  it('stays a separate session', async () => {
    const { overlaps } = await import('../lib/sources/merge');
    const run = { source: 'garmin' as const, kind: 'course' as const, label: 'treadmill_running', time: '12:04', minutes: 10 };
    expect(overlaps({ source: 'oura', kind: 'hiit', label: 'HIIT', time: '12:06', minutes: 30 }, run)).toBe(false);
    expect(overlaps({ source: 'oura', kind: 'course', label: 'running', time: '12:06', minutes: 9 }, run)).toBe(true);
  });
});
