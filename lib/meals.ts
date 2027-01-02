import { randomBytes } from 'node:crypto';

/** Repas notés par Claude via le connecteur (lib/mcp.ts). Les totaux sont toujours recalculés ici à partir des aliments. */
export interface Totals { kcal: number; prot: number; carbs: number; fat: number; fib: number }
/** `why` : ce que l'aliment apporte, en quelques mots. `plants` : les végétaux qu'il contient, pour compter la variété. */
export interface MealItem extends Totals { name: string; g: number; why?: string; plants?: string[] }
/** Les cinq repères de qualité, de 1 (à améliorer) à 3 (excellent). Un repère absent ne s'applique pas à ce repas. */
export const MARKS = ['fats', 'protein', 'carbs', 'processing', 'vegetables'] as const;
export type Mark = (typeof MARKS)[number];
export interface Quality { marks: Partial<Record<Mark, { n: 1 | 2 | 3; why: string }>>; text: string; next?: { title: string; text?: string } }
export interface Meal { id: string; day: string; time: string; name: string; items: MealItem[]; note?: string; quality?: Quality; at: string }

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
export const MEAL_ID = /^\d{8}-[a-f0-9]{12}$/;
const r1 = (n: number) => Math.round(n * 10) / 10;
const KEYS = ['kcal', 'prot', 'carbs', 'fat', 'fib'] as const;
type Res<T> = { ok: true; value: T } | { ok: false; error: string };

export const realDay = (d: unknown): d is string => typeof d === 'string' && DAY.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;

/** Date et heure locales : Claude n'envoie pas toujours l'heure du repas. */
export function localNow(now = new Date(), tz = process.env.APP_TIMEZONE || 'Europe/Paris') {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

export const sum = (items: Totals[]): Totals => {
  const t: Totals = { kcal: 0, prot: 0, carbs: 0, fat: 0, fib: 0 };
  for (const i of items) for (const k of KEYS) t[k] += i[k];
  for (const k of KEYS) t[k] = k === 'kcal' ? Math.round(t[k]) : r1(t[k]);
  return t;
};
export const mealTotals = (m: Meal) => sum(m.items);

const text = (v: unknown, max: number): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const num = (v: unknown, hi: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= hi;

const few = (v: unknown, max: number) => v === undefined || v === null || v === '' || text(v, max);
const trim = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

/** Ce qui décrit un aliment en plus de ses chiffres. */
function cleanExtra(i: any): Res<Pick<MealItem, 'why' | 'plants'>> {
  if (!few(i.comment, 80)) return { ok: false, error: `${i.name}: comment is too long (80 characters max).` };
  const p = i.plants ?? [];
  if (!Array.isArray(p) || p.length > 15 || !p.every((x) => text(x, 40))) return { ok: false, error: `${i.name}: plants must be a list of short names (15 at most).` };
  const why = trim(i.comment), plants = p.map((x: string) => x.trim());
  return { ok: true, value: { ...(why ? { why } : {}), ...(plants.length ? { plants } : {}) } };
}

export function cleanQuality(q: any): Res<Quality> {
  const marks: Quality['marks'] = {};
  for (const k of MARKS) {
    const m = q?.[k];
    if (m === undefined || m === null) continue;
    if (![1, 2, 3].includes(m.level) || !text(m.why, 160)) return { ok: false, error: `quality.${k} needs a level (1, 2 or 3) and a why (160 characters max).` };
    marks[k] = { n: m.level, why: m.why.trim() };
  }
  if (!Object.keys(marks).length) return { ok: false, error: `quality needs at least one of: ${MARKS.join(', ')}.` };
  if (!text(q.summary, 220)) return { ok: false, error: 'quality.summary is required (220 characters max).' };
  if (q.next_time != null && (!text(q.next_time.title, 90) || !few(q.next_time.text, 200))) return { ok: false, error: 'quality.next_time needs a title (90 characters max) and an optional text (200 max).' };
  const tx = trim(q.next_time?.text);
  return { ok: true, value: { marks, text: q.summary.trim(), ...(q.next_time != null ? { next: { title: q.next_time.title.trim(), ...(tx ? { text: tx } : {}) } } : {}) } };
}

/** Ajoute ou remplace la qualité d'un repas déjà noté, sans toucher à ses quantités ni à son heure d'enregistrement. */
export function rateMeal(m: Meal, b: any): Res<Meal> {
  const q = cleanQuality(b?.quality);
  if (!q.ok) return q;
  const f = b.foods ?? [];
  if (!Array.isArray(f)) return { ok: false, error: 'foods must be a list.' };
  const items = m.items.map((i) => ({ ...i }));
  for (const x of f) {
    const i = items.find((y) => text(x?.name, 80) && y.name.toLowerCase() === x.name.trim().toLowerCase());
    if (!i) return { ok: false, error: `Unknown food: ${x?.name}. Use the names as logged: ${m.items.map((y) => y.name).join(', ')}.` };
    const e = cleanExtra(x);
    if (!e.ok) return e;
    delete i.why; delete i.plants;
    Object.assign(i, e.value);
  }
  return { ok: true, value: { ...m, items, quality: q.value } };
}

/** Note d'ensemble, de 1 à 3 : la moyenne des repères (même calcul que nutrition.js). */
export const qualityScore = (q: Quality) => { const n = Object.values(q.marks).map((x) => x!.n as number); return n.reduce((a, b) => a + b, 0) / n.length; };
export const qualityWord = (s: number) => (s >= 2.7 ? 'excellent' : s >= 2.3 ? 'very good' : s >= 1.8 ? 'good' : 'to improve');

const plantKey = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').split(/[\s-]+/).map((w) => (w.length > 3 ? w.replace(/[sx]$/, '') : w)).join(' ').trim();
/** Végétaux différents, sans compter deux fois un pluriel ou un accent. */
export function plantsOf(meals: Meal[]): string[] {
  const by = new Map<string, string>();
  for (const m of meals) for (const i of m.items) for (const p of i.plants ?? []) if (!by.has(plantKey(p))) by.set(plantKey(p), p);
  return [...by.values()];
}

/** Valide un repas envoyé par Claude. `id` : repas existant à corriger. */
export function cleanMeal(b: any, now = new Date()): Res<Meal> {
  const n = localNow(now);
  const day = b?.date ?? n.day;
  if (!realDay(day)) return { ok: false, error: 'date must be YYYY-MM-DD.' };
  if (day > n.day) return { ok: false, error: `date is in the future (today is ${n.day}).` };
  const time = b?.time ?? n.time;
  if (typeof time !== 'string' || !HM.test(time)) return { ok: false, error: 'time must be HH:MM (24 h).' };
  if (!text(b?.name, 80)) return { ok: false, error: 'name is required (80 characters max).' };
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 30) return { ok: false, error: 'items must list 1 to 30 foods.' };
  const items: MealItem[] = [];
  for (const i of b.items) {
    if (!text(i?.name, 80)) return { ok: false, error: 'every item needs a name.' };
    if (!num(i.grams, 3000) || !num(i.kcal, 5000) || !num(i.protein_g, 500) || !num(i.carbs_g, 800) || !num(i.fat_g, 500) || !num(i.fiber_g, 200)) return { ok: false, error: `${i.name.trim()}: grams, kcal, protein_g, carbs_g, fat_g and fiber_g must be positive numbers.` };
    const e = cleanExtra(i);
    if (!e.ok) return e;
    items.push({ name: i.name.trim(), g: Math.round(i.grams), kcal: Math.round(i.kcal), prot: r1(i.protein_g), carbs: r1(i.carbs_g), fat: r1(i.fat_g), fib: r1(i.fiber_g), ...e.value });
  }
  const q = b.quality == null ? null : cleanQuality(b.quality);
  if (q && !q.ok) return q;
  if (b.note !== undefined && b.note !== null && (typeof b.note !== 'string' || b.note.length > 600)) return { ok: false, error: 'note is too long (600 characters max).' };
  const note = typeof b.note === 'string' && b.note.trim() ? b.note.trim() : undefined;
  return { ok: true, value: { id: `${day.replaceAll('-', '')}-${randomBytes(6).toString('hex')}`, day, time, name: b.name.trim(), items, ...(note ? { note } : {}), ...(q ? { quality: q.value } : {}), at: now.toISOString() } };
}

/** Signale une estimation incohérente : les calories doivent suivre les macros (4/4/9/2 kcal par gramme). */
export function kcalGap(t: Totals): number | null {
  const est = 4 * t.prot + 4 * t.carbs + 9 * t.fat + 2 * t.fib;
  return t.kcal > 80 && Math.abs(est - t.kcal) / t.kcal > 0.25 ? Math.round(est) : null;
}
