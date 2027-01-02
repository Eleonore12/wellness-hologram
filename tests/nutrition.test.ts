import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { handle } from '../lib/mcp';
import { cleanMeal, cleanQuality, plantsOf, qualityScore, qualityWord } from '../lib/meals';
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
  vm.runInContext(src + '\n;globalThis.API={load:s=>{MODE="live";loadLive(s)},DAYS,NUT,FT,changesOf,nuTot,nuGoal,nuLeft,nuHeld,nuOptions,nuHead,nuWeek,nuFacts,nuEffects,nuNote,nuPut,nuDrop,nuScale,nuAgain,nuTomorrow,DISH,nuQual,qScore,qWord,qDay,nuPlants,qWeak,nuDemo};', ctx);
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

const mk = (o: Record<string, number>) => ({ marks: Object.fromEntries(Object.entries(o).map(([k, n]) => [k, { n, why: 'x' }])), text: 'Bien.' });
const wire = (o: Record<string, number>, more = {}) => ({ ...Object.fromEntries(Object.entries(o).map(([k, level]) => [k, { level, why: 'x' }])), summary: 'Bien.', ...more });
const LUNCH = { fats: 3, protein: 3, carbs: 3, processing: 2, vegetables: 1 };

describe('meal quality', () => {
  it('validates levels, reasons and summary, and accepts a partial rating', () => {
    expect(cleanQuality(wire(LUNCH)).ok).toBe(true);
    expect(cleanQuality(wire({ carbs: 3 })).ok).toBe(true);
    expect(cleanQuality(wire({})).ok).toBe(false);
    expect(cleanQuality(wire({ carbs: 4 })).ok).toBe(false);
    expect(cleanQuality({ ...wire({ carbs: 3 }), summary: '' }).ok).toBe(false);
    expect(cleanQuality(wire({ carbs: 3 }, { next_time: { title: '' } })).ok).toBe(false);
  });
  it('gives the same overall word on the server and in the app', () => {
    const a = load(nut([]));
    for (const o of [LUNCH, { ...LUNCH, vegetables: 3 }, { carbs: 1 }, { fats: 2, carbs: 2 }, { fats: 3 }] as Record<string, number>[]) {
      const q = (cleanQuality(wire(o)) as any).value, FR: any = { excellent: 'Excellent', 'very good': 'Très bon', good: 'Bon', 'to improve': 'À améliorer' };
      expect(a.qWord(a.qScore({ quality: q }))).toBe(FR[qualityWord(qualityScore(q))]);
    }
    expect(qualityWord(qualityScore((cleanQuality(wire(LUNCH)) as any).value))).toBe('very good');
  });
  it('rates the day from its meals, larger meals counting more, and ignores unrated ones', () => {
    const big = { ...meal('2027-01-09', '13:00', { kcal: 900 }), quality: mk({ vegetables: 1, fats: 3 }) }, small = { ...meal('2027-01-09', '20:00', { kcal: 100 }), quality: mk({ vegetables: 3 }) };
    const a = load(nut([big, small, meal('2027-01-09', '16:00')])), q = a.nuQual('2027-01-09');
    expect(q).toMatchObject({ n: 2, of: 3 });
    expect(q.marks.find((x: any) => x.k === 'vegetables').n).toBe(1);
    expect(a.qDay(q)).toContain('Marge de progrès : légumes');
    expect(a.nuQual('2027-01-08')).toBeNull();
  });
  it('counts a plant once, whatever its accent or plural', () => {
    const m = (day: string, plants: string[]) => ({ ...meal(day, '13:00'), items: [{ ...it_(), plants }] });
    const ms = [m('2027-01-08', ['Tomates', 'Épinards', 'pois chiches']), m('2027-01-09', ['tomate', 'épinard', 'pois chiche', 'ail'])], a = load(nut(ms));
    expect(a.nuPlants(['2027-01-08', '2027-01-09'])).toHaveLength(4);
    expect(plantsOf(ms as any)).toHaveLength(4);
  });
  it('names the marker that is most often missing, and when', () => {
    const ms = ['04', '05', '06'].flatMap((d) => [{ ...meal(`2027-01-${d}`, '13:00'), quality: mk({ vegetables: 1, fats: 3 }) }, { ...meal(`2027-01-${d}`, '20:00'), quality: mk({ vegetables: 3, fats: 3 }) }]);
    const a = load(nut(ms));
    expect(a.qWeak(['2027-01-04', '2027-01-05', '2027-01-06'])).toEqual({ t: 'Légumes à compléter, surtout le midi', x: '3 repas sur 6 cette semaine-là.' });
    expect(a.qWeak(['2027-01-04'])).toBeNull();
  });
  it('builds a demo where every meal is rated', () => {
    const a = load(nut([])); a.nuDemo();
    expect(a.NUT.meals.every((m: any) => m.quality && Object.keys(m.quality.marks).length >= 2)).toBe(true);
  });
  it('logs a rating with the meal, and rates an older meal without touching its foods', async () => {
    const tool = async (name: string, a: any) => { const r: any = await handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: a } }); const t = r.result.content[0].text; return r.result.isError ? t : JSON.parse(t); };
    const food = { name: 'Riz', grams: 150, kcal: 195, protein_g: 4, carbs_g: 42, fat_g: 0, fiber_g: 1 }, date = '2026-11-03';
    const bare = await tool('save_meal', { date, time: '12:00', name: 'Riz', items: [food] });
    expect(bare.quality_missing).toBeTruthy();
    const before = (await tool('get_day', { date })).meals[0];
    expect(before.quality).toBeNull();
    const r = await tool('rate_meal', { id: bare.saved.id, quality: wire({ carbs: 1, vegetables: 1 }), foods: [{ name: 'riz', comment: 'Peu de fibres', plants: [] }] });
    expect(r.overall).toBe('to improve');
    const after = (await tool('get_day', { date })).meals[0];
    expect(after.totals).toEqual(before.totals);
    expect(after.quality).toMatchObject({ overall: 'to improve', carbs: 1 });
    expect(await tool('rate_meal', { id: bare.saved.id, quality: wire({ carbs: 1 }), foods: [{ name: 'Poulet' }] })).toContain('Unknown food');
    expect(await tool('rate_meal', { id: 'x', quality: wire({ carbs: 1 }) })).toContain('Unknown meal');
    const full = await tool('save_meal', { date, time: '20:00', name: 'Saumon', items: [{ ...food, name: 'Lentilles', plants: ['lentille'] }], quality: wire(LUNCH) });
    expect(full.quality).toBe('very good');
    const w = await tool('get_week', { week_start: date });
    expect(w.different_plants).toEqual({ count: 1, list: ['lentille'] });
  });
  it('refuses a bad rating without losing the reason', () => {
    const r = cleanMeal({ name: 'x', items: [{ name: 'a', grams: 1, kcal: 1, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 }], quality: wire({ carbs: 9 }) });
    expect(r).toMatchObject({ ok: false }); expect((r as any).error).toContain('quality.carbs');
  });
});
