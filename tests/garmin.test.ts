import { afterEach, describe, expect, it, vi } from 'vitest';
import { garminMessage, keyDaysLeft, normalizeGarmin, parseTokenResponse, requestGarminToken, tokenExpiry } from '../lib/sources/garmin';
import { workoutKind } from '../lib/sources/kinds';

const jwt = (payload: object) => `x.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.y`;

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); delete process.env.GARMIN_KEY_EXPIRES; });

describe('Garmin token', () => {
  it('reads a raw JWT, a JSON string and a JSON object', () => {
    expect(parseTokenResponse(' abc.def.ghi \n')).toBe('abc.def.ghi');
    expect(parseTokenResponse('"abc.def.ghi"')).toBe('abc.def.ghi');
    expect(parseTokenResponse('{"access_token":"t1","expires_in":86400}')).toBe('t1');
    expect(() => parseTokenResponse('')).toThrow();
  });
  it('takes the expiry from the JWT, or 23 h', () => {
    expect(tokenExpiry(jwt({ exp: 1_800_000_000 }))).toBe(1_800_000_000_000);
    expect(tokenExpiry('opaque', 0)).toBe(23 * 3600_000);
  });
  it('explains each status in plain words', () => {
    expect(garminMessage('jeton', 401)).toMatch(/expiré/);
    expect(garminMessage('jeton', 500)).toMatch(/pas ta clé/);
    expect(garminMessage('activités', 429)).toMatch(/limite/);
  });
  it('retries a 500 then succeeds', async () => {
    vi.useFakeTimers();
    const f = vi.fn()
      .mockResolvedValueOnce(new Response('', { status: 500 }))
      .mockResolvedValueOnce(new Response(jwt({ exp: 2_000_000_000 }), { status: 200 }));
    vi.stubGlobal('fetch', f);
    const p = requestGarminToken(' key ');
    await vi.runAllTimersAsync();
    const t = await p;
    expect(t.exp).toBe(2_000_000_000_000);
    expect(f).toHaveBeenCalledTimes(2);
    expect(f.mock.calls[0][1].headers.Authorization).toBe('ApiKey key');
  });
  it('does not retry a refused key', async () => {
    const f = vi.fn().mockResolvedValue(new Response('', { status: 401 }));
    vi.stubGlobal('fetch', f);
    await expect(requestGarminToken('k')).rejects.toThrow(/expiré/);
    expect(f).toHaveBeenCalledTimes(1);
  });
});

describe('Garmin activities', () => {
  it('normalizes a real-shaped activity list', () => {
    const days = normalizeGarmin([
      { activityId: 1, startTimeLocal: '2026-12-15 12:34:10', startTimeGMT: '2026-12-15 11:34:10', duration: 2655.3, activityType: { typeKey: 'strength_training' } },
      { activityId: 2, startTimeLocal: '2026-12-15 19:02:00', duration: 1800, activityType: { typeKey: 'treadmill_running' } },
      { activityId: 3, startTimeLocal: '2026-12-16 08:00:00', duration: 3600, activityType: { typeKey: 'indoor_cardio' } },
    ]);
    expect(days.map(d => [d.day, d.workouts!.map(w => `${w.kind}@${w.time}/${w.minutes}`)])).toEqual([
      ['2026-12-15', ['muscu@12:34/44', 'course@19:02/30']],
      ['2026-12-16', ['cardio@08:00/60']],
    ]);
  });
  it('classifies common Garmin type keys', () => {
    expect(workoutKind('hiit')).toBe('hiit');
    expect(workoutKind('lap_swimming')).toBe('cardio');
    expect(workoutKind('indoor_cycling')).toBe('cardio');
    expect(workoutKind('walking')).toBe('other');
  });
  it('counts days left on the key', () => {
    process.env.GARMIN_KEY_EXPIRES = '2027-01-10';
    expect(keyDaysLeft(Date.parse('2027-01-01T12:00:00Z'))).toBe(10);
    process.env.GARMIN_KEY_EXPIRES = 'bientôt';
    expect(keyDaysLeft()).toBeNull();
  });
});

describe('Garmin token cache', () => {
  it('reuses the cached token and renews it once after a 401', async () => {
    process.env.GARMIN_API_KEY = 'k';
    const store = await import('../lib/store');
    const { pullGarmin } = await import('../lib/garmin');
    await store.setGarminToken({ token: 'old', exp: Date.now() + 3600_000 });
    const f = vi.fn(async (url: string | URL, init?: any) => {
      const u = String(url);
      if (u.includes('/token')) return new Response(jwt({ exp: Math.floor(Date.now() / 1000) + 86400 }));
      return init.headers.Authorization === 'Bearer old' ? new Response('', { status: 401 }) : new Response('[]', { headers: { 'content-type': 'application/json' } });
    });
    vi.stubGlobal('fetch', f);
    const r = await pullGarmin('2026-12-01', '2026-12-18');
    expect(r.acts).toEqual([]);
    expect(f.mock.calls.filter(c => String(c[0]).includes('/token'))).toHaveLength(1);
    expect((await store.getGarminToken())!.token).not.toBe('old');
    delete process.env.GARMIN_API_KEY;
  });
});
