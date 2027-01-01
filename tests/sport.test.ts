import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { applySportPatch, emptySport } from '../lib/sport';

function load(days: any[] = [], sport: any = null, now = '2027-01-01T18:00:00') {
  const fixed = new Date(now).getTime();
  class D extends Date { constructor(...a: any[]) { if (a.length) super(...(a as [any])); else super(fixed); } static now() { return fixed; } }
  const el = { addEventListener() {}, innerHTML: '', style: {}, classList: { add() {}, remove() {}, toggle() {} } };
  const ctx: any = vm.createContext({ Date: D, console, localStorage: { getItem: () => null, setItem() {} }, document: { addEventListener() {}, getElementById: () => el, documentElement: { lang: 'fr' }, querySelector: () => null }, setInterval() {}, navigator: {}, location: {}, window: {}, matchMedia: () => ({ matches: false }) });
  const src = ['core.js', 'goals.js', 'sport.js'].map((f) => readFileSync(`public/app/${f}`, 'utf8')).join('\n');
  vm.runInContext(src + '\n;globalThis.API={load:s=>{MODE="live";loadLive(s);state.cur=TK},parseSport,musOf,guessLabel,exKey,exMus,nextTarget,lastSame,nextAdvice,dayEntries,dayAll,gWeek,spLabel,zoneGap,day:k=>DAYS[k]};', ctx);
  ctx.API.load({ days, manual: {}, sources: {}, sport });
  return ctx.API;
}
const J = (x: any) => JSON.parse(JSON.stringify(x));
const API = load();
const sets = (t: string) => J(API.parseSport(t)).ex.map((e: any) => [e.n, ...e.sets.map(({ li, raw, ...s }: any) => s)]);

const HERS = `Échauffement 5min stairs master
Crunch debout à la poulie haute
3x10 à 15.9.kg

Abdo relevé complet sur un banc légèrement incliné 
1 x 10 à vide
1x 10 à 10kg
2x10 à 20kg

Chaise romaine
2 x 10 levées de genoux avec un poids de 3kg
2x10 levés de jambes tendues
3x5 levées de genoux gauche droite et milieu (chacun)

double crunch à la poulie, allongée au sol
1x6.8kg`;

describe('reading a workout written like a notebook', () => {
  it('reads a real session in full and asks only for the missing reps', () => {
    const p = J(API.parseSport(HERS));
    expect(p.warm).toEqual({ min: 5, n: 'stairs master' });
    expect(sets(HERS)).toEqual([
      ['Crunch debout à la poulie haute', { s: 3, r: 10, kg: 15.9 }],
      ['Abdo relevé complet sur un banc légèrement incliné', { s: 1, r: 10, kg: 0 }, { s: 1, r: 10, kg: 10 }, { s: 2, r: 10, kg: 20 }],
      ['Chaise romaine', { s: 2, r: 10, kg: 3, note: 'levées de genoux' }, { s: 2, r: 10, note: 'levés de jambes tendues' }, { s: 3, r: 5, each: 3, pos: 1, note: 'levées de genoux gauche droite et milieu' }],
      ['Double crunch à la poulie, allongée au sol', { s: 1, kg: 6.8, ask: 'r' }],
    ]);
    const m = J(API.musOf({ text: HERS, type: 'strength', zones: ['abs'] }));
    expect(m.sets).toBe(15);
    expect(m.lv).toEqual({ abs: 2, obl: 1, hip: 2 });
    expect(m.n).toEqual({ abs: 15, obl: 10, hip: 12 });
    expect(J(API.guessLabel(API.parseSport(HERS), null))).toEqual({ type: 'strength', zones: ['abs'] });
  });
  it('accepts other ways of writing sets', () => {
    expect(sets('Hip thrust : 4x8 à 60kg, 2x6 à 80kg')).toEqual([['Hip thrust', { s: 4, r: 8, kg: 60 }, { s: 2, r: 6, kg: 80 }]]);
    expect(sets('- Fentes bulgares 3x10 par jambe à 12,5 kg')).toEqual([['Fentes bulgares', { s: 3, r: 10, each: 2, per: 'leg', kg: 12.5 }]]);
    expect(sets('4 séries de 12 squat à 40kg\n3 x 10 leg curl 25kg')).toEqual([['Squat', { s: 4, r: 12, kg: 40 }], ['Leg curl', { s: 3, r: 10, kg: 25 }]]);
    expect(sets('Gainage\n3x45s')).toEqual([['Gainage', { s: 3, sec: 45 }]]);
    expect(sets('Squat\n3x10 @ 50\n12 reps à 30kg')).toEqual([['Squat', { s: 3, r: 10, kg: 50 }, { s: 1, r: 12, kg: 30 }]]);
    expect(sets('1. Développé couché\n3x8-10 20kg')).toEqual([['Développé couché', { s: 3, r: 8, kg: 20 }]]);
  });
  it('reads runs, distances and Hyrox stations', () => {
    expect(sets('Footing 5 km en 28min')).toEqual([['Footing', { s: 1, m: 5000, min: 28 }]]);
    expect(sets('Vélo\n20 min zone 2')).toEqual([['Vélo', { s: 1, min: 20, note: 'zone 2' }]]);
    expect(sets('8x400m fractionné')).toEqual([['Fractionné', { s: 8, m: 400 }]]);
    const h = '1000m ski erg\n50m sled push\n100 wall balls';
    expect(sets(h)).toEqual([['Ski erg', { s: 1, m: 1000 }], ['Sled push', { s: 1, m: 50 }], ['Wall balls', { s: 1, r: 100 }]]);
    expect(API.guessLabel(API.parseSport(h), null).type).toBe('hyrox');
    expect(API.guessLabel(API.parseSport('Footing 5 km en 28min'), null).type).toBe('run');
  });
  it('keeps comments as notes, never as exercises, and flags unknown exercises', () => {
    const p = J(API.parseSport('Super séance, très motivée\nMachine bizarre\n3x10 à 20kg\nRepos 90s'));
    expect(p.notes).toEqual(['Repos 90s', 'Super séance, très motivée']);
    expect(p.ex.map((e: any) => e.n)).toEqual(['Machine bizarre']);
    expect(API.exMus(p.ex[0])).toBe(null);
  });
  it('recognises the main lifts', () => {
    const m = (n: string) => Object.entries(J(API.exMus({ n, sets: [] }) ?? {})).filter(([, v]) => v === 2).map(([k]) => k).sort();
    expect(m('Soulevé de terre roumain')).toEqual(['fes', 'isch']);
    expect(m('Tirage vertical prise large')).toEqual(['dor']);
    expect(m('Rowing haltère')).toEqual(['dor', 'tra']);
    expect(m('Développé militaire')).toEqual(['dela']);
    expect(m('Développé couché')).toEqual(['pec']);
    expect(m('Dumbbell press')).toEqual(['pec']);
    expect(m('Leg press')).toEqual(['quad']);
    expect(m('Shoulder press')).toEqual(['dela']);
    expect(m('Élévations latérales')).toEqual(['dela']);
    expect(m('Kickback à la poulie')).toEqual(['fes']);
    expect(m('Leg curl allongé')).toEqual(['isch']);
    expect(m('Curl biceps')).toEqual(['bic']);
    expect(m('Abductions machine')).toEqual(['fem']);
  });
  it('treats the same exercise written differently as one', () => {
    expect(API.exKey('Crunch debout à la poulie haute')).toBe(API.exKey('crunch poulie haute'));
    expect(API.exKey('Fente bulgare')).toBe(API.exKey('Fentes bulgares'));
  });
});

describe('sessions and detected activities', () => {
  const w = (label: string, kind: string, minutes: number, time = '11:20') => ({ label, kind, minutes, time, source: 'oura', avgHr: 118 });
  const S = (o: any) => ({ id: 's1', day: '2027-01-01', time: '11:25', min: 50, type: 'strength', zones: ['abs'], text: 'Crunch\n3x10', ...o });
  const day = (d: string, workouts: any[]) => ({ day: d, tags: [], workouts });
  const sp = (...sessions: any[]) => ({ sessions, types: [], zones: [], mus: {} });
  it('merges with the detected workout instead of counting twice', () => {
    const a = load([day('2027-01-01', [w('strengthTraining', 'muscu', 52)])], sp(S({})));
    expect(a.gWeek('2026-12-28').sport).toBe(1);
    expect(a.day('2027-01-01').sessions.length).toBe(1);
    expect(a.dayEntries('2027-01-01').length).toBe(1);
    expect(a.dayEntries('2027-01-01')[0].act.avgHr).toBe(118);
  });
  it('counts a workout nothing detected, and one the watch only called "other"', () => {
    expect(load([day('2027-01-01', [])], sp(S({}))).gWeek('2026-12-28').sport).toBe(1);
    const o = load([day('2027-01-01', [{ ...w('other', 'other', 40), source: 'garmin' }])], sp(S({})));
    expect([o.gWeek('2026-12-28').sport, o.day('2027-01-01').sessions[0].type]).toEqual([1, 'muscu']);
    expect(load([day('2027-01-01', [])], sp(S({ min: 10 }))).gWeek('2026-12-28').sport).toBe(0);
  });
  it('keeps two different sessions of the same day apart, and leaves walks and saunas out', () => {
    const a = load([day('2027-01-01', [w('running', 'course', 30, '18:00'), w('walking', 'other', 40, '11:20'), w('sauna', 'other', 45, '19:00')])], sp(S({})));
    expect(a.gWeek('2026-12-28').sport).toBe(2);
    expect(a.dayEntries('2027-01-01').map((e: any) => !!e.s)).toEqual([true, false]);
  });
  it('never offers Hyrox stations as strength exercises', () => {
    const a = load([day('2027-01-01', [])], sp(S({}), S({ id: 'hx', day: '2026-12-28', type: 'hyrox', zones: [], text: '100 wall balls\n50m sled push' }), S({ id: 'st', day: '2026-12-21', zones: ['glutes'], text: 'Hip thrust\n4x8 60kg' })));
    const names = J(a.nextAdvice()).force.ex.map((e: any) => e.n);
    expect(names[0]).toBe('Hip thrust');
    expect(names.join(' ')).not.toMatch(/wall|sled/i);
  });
  it('takes an Oura "Other" as a sauna: its own goal, never a workout', () => {
    for (const name of [undefined, 'Sauna', 'Sauna et bain froid']) {
      const a = load([day('2027-01-01', [{ ...w('other', 'other', 75, '18:10'), name, maxHr: 131 }, w('strengthTraining', 'muscu', 52)])], sp());
      const g = a.gWeek('2026-12-28'), d = J(a.day('2027-01-01'));
      expect([g.sport, g.sauna, d.sauna.min, d.saunaHr.max]).toEqual([1, 1, 75, 131]);
      expect(a.dayEntries('2027-01-01').map((e: any) => e.act.label)).toEqual(['strengthTraining']);
      expect(J(a.dayAll('2027-01-01')).map((e: any) => [e.heat ?? 'sport', e.min])).toEqual([['sport', 52], [name === 'Sauna et bain froid' ? 'both' : 'sauna', 75]]);
      expect(d.cold).toEqual(name === 'Sauna et bain froid' ? { min: 2, temp: 10, time: '19:25', est: 1 } : null);
    }
  });
  it('still shows an "Other" renamed to a real sport, and a cold plunge on its own is not a sauna', () => {
    const a = load([day('2027-01-01', [{ ...w('other', 'muscu', 45), name: 'Pilates' }, { ...w('other', 'other', 4, '18:00'), name: 'Bain froid' }])], sp());
    expect([a.gWeek('2026-12-28').sport, a.gWeek('2026-12-28').sauna]).toEqual([1, 0]);
    expect(a.dayEntries('2027-01-01').map((e: any) => e.act.label)).toEqual(['Pilates']);
    expect(J(a.day('2027-01-01').cold)).toEqual({ min: 4, temp: 10, time: '18:00' });
  });
  it('compares with the last time and raises reps before weight', () => {
    const a = load([], sp(S({ id: 'old', day: '2026-12-15', text: 'Crunch poulie haute\n3x10 à 13.6kg' }), S({ text: 'Crunch debout à la poulie haute\n3x10 à 15.9kg' })));
    expect(a.lastSame({ n: 'Crunch debout à la poulie haute' }, '2027-01-01 11:25').top.kg).toBe(13.6);
    expect(J(a.nextTarget({ s: 3, r: 10, kg: 15.9 }))).toEqual({ s: 3, r: 12, kg: 15.9 });
    expect(J(a.nextTarget({ s: 3, r: 12, kg: 15.9 }))).toEqual({ s: 3, r: 10, kg: 17, up: 1 });
    expect(a.nextTarget({ s: 4, r: 12, kg: 60 }).kg).toBe(62.5);
  });
  it('advises the next strength day without repeating muscles worked less than 48 h before', () => {
    const a = load([day('2027-01-01', [])], sp(S({})));
    const n = J(a.nextAdvice());
    expect([n.first.day, n.force.day, n.force.zones]).toEqual(['2027-01-02', '2027-01-04', ['glutes', 'legs']]);
    const b = load([day('2027-01-06', [])], sp(S({ day: '2027-01-06', time: '12:00' })), '2027-01-06T18:00:00');
    const f = J(b.nextAdvice()).first;
    expect([f.day, f.zones, f.skip]).toEqual(['2027-01-07', ['upper'], ['abs']]);
  });
});

describe('saving a session', () => {
  const ok = { id: 'abcd1234', day: '2027-01-01', time: '11:20', min: 52, type: 'strength', zones: ['abs'], text: 'Crunch\n3x10' };
  const post = (b: any, cur = emptySport()) => applySportPatch(cur, b, '2027-01-02');
  it('adds, then replaces the same session', () => {
    const a = post({ session: ok }); if (!a.ok) throw new Error(a.error);
    const b = post({ session: { ...ok, min: 60 } }, a.value); if (!b.ok) throw new Error(b.error);
    expect([b.value.sessions.length, b.value.sessions[0].min]).toEqual([1, 60]);
  });
  it('refuses bad input without changing anything', () => {
    for (const x of [{ day: '2027-02-01' }, { time: '25:00' }, { min: 0 }, { type: '' }, { zones: 'abs' }, { text: 'x'.repeat(4001) }, { id: '../x' }, { type: '<b>' }]) expect(post({ session: { ...ok, ...x } }).ok).toBe(false);
    expect(post({ mus: { crunch: { nope: 2 } } }).ok).toBe(false);
    expect(post({ types: ['x'.repeat(31)] }).ok).toBe(false);
  });
  it('remembers custom labels and muscles', () => {
    const a = post({ types: ['Pilates'], mus: { 'bizarre machine': { fes: 2 } } });
    expect(a.ok && [a.value.types, a.value.mus]).toEqual([['Pilates'], { 'bizarre machine': { fes: 2 } }]);
  });
});
