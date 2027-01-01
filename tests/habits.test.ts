import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { cleanPlan } from '../lib/labs';

function load(days: any[], manual: any = {}) {
  const fixed = new Date('2027-01-10T12:00:00').getTime();
  class D extends Date { constructor(...a: any[]) { if (a.length) super(...(a as [any])); else super(fixed); } static now() { return fixed; } }
  const el = { addEventListener() {}, innerHTML: '', style: {}, classList: { add() {}, remove() {}, toggle() {} } };
  const ctx: any = vm.createContext({ Date: D, console, localStorage: { getItem: () => null, setItem() {} }, document: { addEventListener() {}, getElementById: () => el, documentElement: { lang: 'fr' }, querySelector: () => null }, setInterval() {}, navigator: {}, location: {}, window: {}, matchMedia: () => ({ matches: false }) });
  const src = ['core.js', 'bilan.js', 'goals.js', 'habits.js'].map((f) => readFileSync(`public/app/${f}`, 'utf8')).join('\n');
  vm.runInContext(src + '\n;globalThis.API={load:s=>{MODE="live";loadLive(s)},BM,HAB,HSRC,RULE,ruleOf,habPlan,habVal,habMet};', ctx);
  ctx.API.load({ days, manual, sources: {}, labPlan: { panel: '2027-01-01', start: '2027-01-02', habits: ['fish'], ticks: { fish: ['2027-01-02', '2027-01-08'] } } });
  return ctx.API;
}
const rule = (a: any, k: string, v: number, lo?: number, hi?: number) => a.ruleOf({ k, v, lo, hi, f: lo != null && v < lo ? 'low' : 'high' });

describe('habits after a blood panel', () => {
  const a = load([{ day: '2027-01-08', tags: [], workouts: [{ label: 'running', kind: 'course', minutes: 40, time: '12:00', source: 'oura' }, { label: 'walking', kind: 'other', minutes: 60, time: '18:00', source: 'oura' }] }], { '2027-01-09': { checks: { d3k2: 3 } } });
  it('gives studied habits for lipids, glucose, liver and vitamin D', () => {
    for (const [k, v, lo, hi] of [['ldl', 1.7, undefined, 1.6], ['hdl', 0.48, 0.5], ['tg', 1.8, undefined, 1.5], ['gly', 1.08, 0.7, 1], ['ggt', 50, undefined, 40], ['vitd', 24, 30, 100]] as any[]) {
      const r = rule(a, k, v, lo, hi);
      expect([k, r.kind, r.h.length > 0]).toEqual([k, 'do', true]);
    }
  });
  it('sends to a doctor when no habit applies, or when the value is far out', () => {
    for (const [k, v, lo, hi] of [['tsh', 5.2, 0.4, 4], ['leuco', 3, 4, 10], ['plaq', 500, 150, 400], ['ca', 2.9, 2.2, 2.6], ['crea', 120, 45, 84], ['dfg', 50, 60], ['hb', 10, 12, 16], ['ferr', 8, 15, 150], ['gly', 1.3, 0.7, 1], ['gly', 0.5, 0.7, 1], ['hba1c', 6.6, undefined, 6], ['ldl', 2, undefined, 1.6], ['tg', 6, undefined, 1.5], ['alat', 90, undefined, 35], ['vitd', 8, 30, 100], ['vitd', 130, 30, 100], ['crp', 30, undefined, 5]] as any[])
      expect([k, v, rule(a, k, v, lo, hi).kind]).toEqual([k, v, 'doc']);
  });
  it('asks nothing for a harmless gap, and a retest for a mild CRP', () => {
    expect(rule(a, 'ggt', 8, 9, 36).kind).toBe('ok');
    expect(rule(a, 'crp', 7, undefined, 5).kind).toBe('re');
  });
  it('covers every test in both directions, with known habits and sources', () => {
    for (const k of Object.keys(a.BM)) for (const f of ['low', 'high']) expect(['do', 'ok', 're', 'doc']).toContain(a.ruleOf({ k, v: 1, f }).kind);
    for (const r of Object.values(a.RULE) as any[]) for (const q of Object.values(r) as any[]) for (const h of q.h ?? []) expect(a.HAB[h]).toBeTruthy();
    for (const h of Object.values(a.HAB) as any[]) for (const s of h.s) expect(a.HSRC[s][1]).toMatch(/^https:/);
  });
  it('lists a habit once for several results', () => {
    const p = { date: '2027-01-01', r: { ldl: { v: 1.7, hi: 1.6 }, apob: { v: 1.3, hi: 1.25 }, hdl: { v: 0.4, lo: 0.5 } } };
    const pl = a.habPlan(p), c = pl.filter((x: any) => x.id === 'cardio');
    expect([c.length, c[0].rs.length]).toEqual([1, 3]);
  });
  it('measures the last 7 days: cardio without walks, supplements, manual ticks', () => {
    expect([a.habVal('cardio'), a.habVal('vitd'), a.habVal('fish'), a.habMet('fish'), a.habVal('fibre')]).toEqual([40, 1, 1, true, null]);
  });
  it('validates a saved plan', () => {
    const ok = { panel: '2027-01-01', start: '2027-01-02', habits: ['cardio', 'cardio'], ticks: { fish: ['2027-01-03'] } };
    expect(cleanPlan(ok)).toEqual({ ok: true, value: { ...ok, habits: ['cardio'] } });
    expect(cleanPlan({ ...ok, habits: [] }).ok).toBe(false);
    expect(cleanPlan({ ...ok, ticks: { fish: ['hier'] } }).ok).toBe(false);
    expect(cleanPlan({ ...ok, panel: 'x' }).ok).toBe(false);
  });
});
