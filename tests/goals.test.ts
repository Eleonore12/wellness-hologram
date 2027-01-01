import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { applyPatch } from '../lib/manual';

/** Charge le moteur de l'app (core.js) et goals.js dans un contexte isolé, avec des journées réelles fournies. */
function load(days: any[], manual: any = {}, now = '2027-01-10T12:00:00') {
  const fixed = new Date(now).getTime();
  class D extends Date { constructor(...a: any[]) { if (a.length) super(...(a as [any])); else super(fixed); } static now() { return fixed; } }
  const el = { addEventListener() {}, innerHTML: '', style: {}, classList: { add() {}, remove() {}, toggle() {} } };
  const ctx: any = vm.createContext({ Date: D, console, localStorage: { getItem: () => null, setItem() {} }, document: { addEventListener() {}, getElementById: () => el, documentElement: { lang: 'fr' }, querySelector: () => null }, setInterval() {}, navigator: {}, location: {}, window: {}, matchMedia: () => ({ matches: false }) });
  const src = ['core.js', 'goals.js'].map((f) => readFileSync(`public/app/${f}`, 'utf8')).join('\n');
  vm.runInContext(src + '\n;globalThis.API={load:s=>{MODE="live";loadLive(s)},gWeek,recapWeek,gVerdict,changesOf,day:k=>DAYS[k]};', ctx);
  ctx.API.load({ days, manual, sources: {} });
  return ctx.API;
}
const w = (label: string, kind: string, minutes: number) => ({ label, kind, minutes, time: '12:00', source: 'oura' });
const day = (d: string, workouts: any[], tags: any[] = []) => ({ day: d, tags, workouts });

describe('weekly goals', () => {
  const days = [day('2026-12-28', [w('strengthTraining', 'muscu', 45)]), day('2026-12-29', [w('walking', 'other', 40), w('running', 'course', 14)]), day('2026-12-30', [w('sauna', 'other', 45)]),
    day('2026-12-31', [w('running', 'course', 15), w('HIIT', 'hiit', 20)]), day('2027-01-03', [], [{ kind: 'sauna', time: '18:00' }])];
  it('counts sport from 15 min, never walks, and one sauna per day from a tag or an activity', () => {
    const k = load(days).gWeek('2026-12-28');
    expect([k.sport, k.sauna]).toEqual([3, 2]);
    expect([k.ok.sport, k.ok.sauna]).toEqual([true, true]);
  });
  it('keeps a tagged sauna even when the day was saved earlier without one', () => {
    expect(load(days, { '2027-01-03': { sauna: null } }).gWeek('2026-12-28').sauna).toBe(2);
  });
  it('meets a daily goal from 5 days out of 7, scaled to the days tracked in the first week', () => {
    const m: any = {};
    for (const d of ['04', '05', '06', '07', '08']) m[`2027-01-${d}`] = { goals: { light: true, walk: d !== '08' } };
    m['2027-01-01'] = m['2027-01-02'] = { goals: { light: true } };
    m['2027-01-03'] = { goals: { light: true } };
    const a = load(days, m), full = a.gWeek('2027-01-04'), first = a.gWeek('2026-12-28');
    expect([full.light, full.ok.light, full.walk, full.ok.walk]).toEqual([5, true, 4, false]);
    expect([first.tr, first.need, first.light, first.ok.light]).toEqual([3, 3, 3, true]);
  });
  it('shows the review from Sunday 21:35, until read, and never before tracking began', () => {
    const at = (t: string, m: any = {}) => load(days, m, t).recapWeek(new Date(t));
    expect(at('2027-01-03T21:34:00')).toBeNull();
    expect(at('2027-01-03T21:35:00')).toBe('2026-12-28');
    expect(at('2027-01-05T09:00:00')).toBe('2026-12-28');
    expect(at('2027-01-05T09:00:00', { '2027-01-03': { goals: { read: true } } })).toBeNull();
  });
  it('merges goal patches without touching the rest of the day', () => {
    const r = applyPatch('2027-01-04', { coffees: ['08:00'], goals: { light: true } }, { goals: { walk: true } });
    expect(r.ok && r.value).toEqual({ coffees: ['08:00'], goals: { light: true, walk: true } });
    expect(applyPatch('2027-01-04', {}, { goals: { nope: true } }).ok).toBe(false);
  });
});

describe('manual edits and Oura tags', () => {
  const D = '2027-01-09', tags = [{ kind: 'sauna', time: '18:00' }, { kind: 'coffee', time: '09:00' }];
  const edit = (api: any, f: (d: any) => void) => { const d = api.day(D); f(d); return JSON.parse(JSON.stringify(api.changesOf(d))); };
  const save = (cur: any, patch: any) => { const r = applyPatch(D, cur, patch); if (!r.ok) throw new Error(r.error); return { [D]: r.value }; };
  it('sends only what changed, so a tag that arrives later still shows', () => {
    const p = edit(load([day(D, [])]), (d) => { d.checks.mag = 1; });
    expect(p).toEqual({ checks: { mag: 1 } });
    expect(load([day(D, [], tags)], save({}, p)).day(D).sauna.time).toBe('18:00');
  });
  it('recovers days saved with empty values before the fix', () => {
    const d = load([day(D, [], tags)], { [D]: { sauna: null, cold: null, coffees: [], alcohol: 0 } }).day(D);
    expect([d.sauna.time, d.coffees.length]).toEqual(['18:00', 1]);
  });
  it('keeps a tag hidden once removed by hand, and a manual value over the tag', () => {
    const p = edit(load([day(D, [], tags)]), (d) => { d.sauna = null; });
    expect(p).toEqual({ sauna: null, off: { sauna: true } });
    expect(load([day(D, [], tags)], save({}, p)).day(D).sauna).toBe(null);
    expect(load([day(D, [], tags)], { [D]: { sauna: { n: 4, min: 15, temp: 80, time: '19:00' } } }).day(D).sauna.n).toBe(4);
  });
  it('does not hide a later tag when an entry was added then undone', () => {
    const p = edit(load([day(D, [])], { [D]: { sauna: { n: 1, min: 15, temp: 80, time: '19:00' } } }), (d) => { d.sauna = null; });
    expect(p.off).toEqual({ sauna: false });
    expect(load([day(D, [], tags)], save({}, p)).day(D).sauna.time).toBe('18:00');
  });
  it('shows a sauna recorded as an activity with its real length, over the tag and old empty values', () => {
    const act = day(D, [w('sauna', 'other', 42)], tags);
    const d = load([act], { [D]: { sauna: null } }).day(D);
    expect([d.sauna.min, d.sauna.n, d.sauna.act]).toEqual([42, 1, 'Oura']);
    expect(edit(load([act]), (x) => { x.checks.mag = 1; })).toEqual({ checks: { mag: 1 } });
    const off = load([act], { [D]: { sauna: null, off: { sauna: true } } });
    expect([off.day(D).sauna, off.gWeek('2027-01-04').sauna]).toEqual([null, 0]);
  });
});
