import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { handle } from '../lib/mcp';
import { cleanNote, cleanReview, cleanTargets, dayTargets, monday } from '../lib/nutrition';
import { getReviews, setTargets } from '../lib/store';
import { nutritionState } from '../lib/sync';

const T0 = { kcal: 1800, prot: 106, carbs: 217, fat: 64, fib: 29, adjust: true };
function load(S: any, at = '2027-01-10T17:00:00') {
  const fixed = new Date(at).getTime();
  class D extends Date { constructor(...a: any[]) { if (a.length) super(...(a as [any])); else super(fixed); } static now() { return fixed; } }
  const el = { addEventListener() {}, innerHTML: '', style: {}, classList: { add() {}, remove() {}, toggle() {} } };
  const ctx: any = vm.createContext({ Date: D, console, localStorage: { getItem: () => null, setItem() {} }, document: { addEventListener() {}, getElementById: () => el, documentElement: { lang: 'fr' }, querySelector: () => null }, setInterval() {}, navigator: {}, location: {}, window: {}, matchMedia: () => ({ matches: false }) });
  const src = ['core.js', 'bilan.js', 'goals.js', 'habits.js', 'sport.js', 'nutrition.js'].map((f) => readFileSync(`public/app/${f}`, 'utf8')).join('\n');
  vm.runInContext(src + '\n;globalThis.API={load:s=>{MODE="live";loadLive(s)},DAYS,NUT,FT,changesOf,nuTot,nuGoal,nuLeft,nuHeld,nuOptions,nuHead,nuWeek,nuFacts,nuEffects,nuNote,nuPut,nuDrop,nuScale,nuAgain,nuTomorrow,DISH};', ctx);
  ctx.API.load({ days: [], manual: {}, sources: {}, ...S });
  return ctx.API;
}
const it_ = (o = {}) => ({ name: 'Poulet', g: 100, kcal: 400, prot: 40, carbs: 30, fat: 10, fib: 5, ...o });
const meal = (day: string, time: string, o = {}, name = 'Repas') => ({ id: `${day.replace(/-/g, '')}-${time.replace(':', '').padStart(12, 'a')}`, day, time, name, items: [it_(o)], at: `${day}T${time}:00.000Z` });
const nut = (meals: any[], o = {}) => ({ nutrition: { months: ['2027-01'], meals, notes: [], weeks: [], targets: T0, ...o } });

describe('nutrition tab', () => {
  it('feeds Home from logged meals, without sending anything back', () => {
    const a = load({ ...nut([meal('2027-01-09', '13:00')]), manual: { '2027-01-09': { checks: { shake: 1 } } } });
    expect(a.DAYS['2027-01-09'].food).toMatchObject({ kcal: 571, prot: 62, src: 'holo' });
    expect(a.changesOf(a.DAYS['2027-01-09'])).toEqual({});
  });
  it('keeps a Foodvisor screenshot first in Home, and the meals in Nutrition', () => {
    const food = { kcal: 1700, prot: 95, carbs: 180, fat: 60, fib: 24, src: 'capture', at: '2027-01-09T20:00:00.000Z' };
    const a = load({ ...nut([meal('2027-01-09', '13:00')]), manual: { '2027-01-09': { food }, '2027-01-08': { food } } });
    expect(a.DAYS['2027-01-09'].food.kcal).toBe(1700);
    expect(a.nuTot('2027-01-09')).toMatchObject({ kcal: 400, src: 'holo' });
    expect(a.nuTot('2027-01-08')).toMatchObject({ kcal: 1700, src: 'fv' });
  });
  it('clears Home when the last meal is removed', () => {
    const m = meal('2027-01-09', '13:00'), a = load({ ...nut([m]), days: [{ day: '2027-01-05', tags: [], workouts: [] }] });
    a.nuDrop(m.id); expect(a.DAYS['2027-01-09'].food).toBeNull(); expect(a.changesOf(a.DAYS['2027-01-09'])).toEqual({});
  });
  it('adds carbs on cardio days, like the server', () => {
    const day = { day: '2027-01-09', tags: [], workouts: [{ label: 'running', kind: 'course', minutes: 30, time: '18:00', source: 'oura' }] };
    expect(load({ ...nut([]), days: [day] }).nuGoal('2027-01-09')).toMatchObject({ carbs: 247, kcal: 1920 });
    expect(dayTargets(T0, day as any, [])).toEqual({ kcal: 1920, prot: 106, carbs: 247, fat: 64, fib: 29 });
    expect(dayTargets({ ...T0, adjust: false }, day as any, []).carbs).toBe(217);
  });
  it('proposes three different dishes and avoids repeating the day', () => {
    const a = load(nut([meal('2027-01-10', '13:00', { name: 'Saumon' }, 'Saumon et lentilles')])), o = a.nuOptions('2027-01-10');
    expect(o).toHaveLength(3); expect(new Set(o.map((x: any) => x.name)).size).toBe(3);
    expect(o[0].name).not.toMatch(/Saumon/);
  });
  it('offers snacks only when few calories are left, and nothing once targets are met', () => {
    const a = load(nut([meal('2027-01-10', '13:00', { kcal: 1600, prot: 80, fib: 20 })]));
    expect(a.nuOptions('2027-01-10').every((x: any) => x.kcal < 300)).toBe(true);
    expect(load(nut([meal('2027-01-10', '13:00', { kcal: 1700, prot: 110, fib: 30 })])).nuOptions('2027-01-10')).toEqual([]);
  });
  it('treats advice as outdated after a newer meal', () => {
    const n = { day: '2027-01-10', headline: 'x', options: [], at: '2027-01-10T13:05:00.000Z' };
    const a = load(nut([meal('2027-01-10', '13:00')], { notes: [n] }));
    expect(a.nuNote('2027-01-10').fresh).toBe(true);
    a.nuPut(meal('2027-01-10', '16:00')); expect(a.nuNote('2027-01-10').fresh).toBe(false);
  });
  it('scales a food, and keeps today out of the week until the day is over', () => {
    const a = load(nut([meal('2027-01-10', '13:00'), meal('2027-01-09', '13:00')]));
    expect(a.nuScale(it_(), 50)).toMatchObject({ g: 50, kcal: 200, prot: 20, fib: 2.5 });
    expect(a.nuWeek('2027-01-04').on.map((d: any) => d.k)).toEqual(['2027-01-09']);
  });
  it('compares training and rest days only with enough of both', () => {
    const w = (d: string) => ({ day: d, tags: [], workouts: [{ label: 'strengthTraining', kind: 'muscu', minutes: 50, time: '18:00', source: 'oura' }] });
    const ms = [['05', 110], ['06', 70], ['07', 108], ['08', 72]].map(([d, p]) => meal(`2027-01-${d}`, '13:00', { prot: p, kcal: 1700 }));
    expect(load({ ...nut(ms), days: [w('2027-01-05'), w('2027-01-07')] }).nuFacts(load({ ...nut(ms), days: [w('2027-01-05'), w('2027-01-07')] }).nuWeek('2027-01-04'))[0][1]).toMatch(/71 g.*109 g/);
    expect(load({ ...nut(ms.slice(0, 3)), days: [w('2027-01-05'), w('2027-01-07')] }).nuWeek('2027-01-04').on).toHaveLength(3);
  });
});

describe('coach texts and targets', () => {
  it('refuses dangerous or broken targets', () => {
    expect(cleanTargets(T0).ok).toBe(true);
    for (const o of [{ kcal: 900 }, { prot: 400 }, { fib: '29' }, { adjust: 1 }]) expect(cleanTargets({ ...T0, ...o }).ok).toBe(false);
  });
  it('checks advice and reviews', () => {
    expect(cleanNote({ headline: 'Bon déjeuner.', options: [{ name: 'Dahl', protein_g: 37, fiber_g: 16, kcal: 645 }], tomorrow: { title: 'Glucides à midi' } }).ok).toBe(true);
    for (const b of [{}, { headline: 'x', date: '2999-01-01' }, { headline: 'x', options: [{ name: 'Dahl' }] }, { headline: 'x'.repeat(200) }]) expect(cleanNote(b).ok).toBe(false);
    const r = cleanReview({ week_start: '2026-12-31', headline: 'ok' }); expect(r.ok && r.value.week).toBe('2026-12-28');
    expect(monday('2027-01-03')).toBe('2026-12-28');
  });
  it('lets Claude read a week, write the review, and use her own targets', async () => {
    const rpc = async (name: string, args: object) => { const x: any = await handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }); return x.result.isError ? { error: x.result.content[0].text } : JSON.parse(x.result.content[0].text); };
    await setTargets({ ...T0, prot: 120 });
    await rpc('save_meal', { date: '2026-12-15', time: '13:00', name: 'Bowl', items: [{ name: 'Poulet', grams: 100, kcal: 165, protein_g: 31, carbs_g: 0, fat_g: 4, fiber_g: 0 }] });
    const w = await rpc('get_week', { week_start: '2026-12-17' });
    expect(w.days).toHaveLength(7); expect(w.days_logged).toBe(1); expect(w.days[1].left.protein_g).toBe(89);
    expect((await rpc('save_week_review', { week_start: '2026-12-17', headline: 'Bonne semaine.', trial: { title: 'Légumineuses 3 fois' } })).week_start).toBe('2026-12-14');
    expect((await getReviews())[0].trial?.title).toBe('Légumineuses 3 fois');
    expect((await rpc('save_advice', { date: '2026-12-15', headline: 'Bien.' })).saved).toBe(true);
    expect((await rpc('get_day', { date: '2026-12-15' })).advice_shown.headline).toBe('Bien.');
    expect((await nutritionState()).targets.prot).toBe(120);
  });
});
