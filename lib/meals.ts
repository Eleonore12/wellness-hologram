import { randomBytes } from 'node:crypto';

/** Repas notés par Claude via le connecteur (lib/mcp.ts). Les totaux sont toujours recalculés ici à partir des aliments. */
export interface MealItem { name: string; g: number; kcal: number; prot: number; carbs: number; fat: number; fib: number }
export interface Meal { id: string; day: string; time: string; name: string; items: MealItem[]; note?: string; at: string }
export type Totals = Omit<MealItem, 'name' | 'g'>;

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
    items.push({ name: i.name.trim(), g: Math.round(i.grams), kcal: Math.round(i.kcal), prot: r1(i.protein_g), carbs: r1(i.carbs_g), fat: r1(i.fat_g), fib: r1(i.fiber_g) });
  }
  if (b.note !== undefined && b.note !== null && (typeof b.note !== 'string' || b.note.length > 600)) return { ok: false, error: 'note is too long (600 characters max).' };
  const note = typeof b.note === 'string' && b.note.trim() ? b.note.trim() : undefined;
  return { ok: true, value: { id: `${day.replaceAll('-', '')}-${randomBytes(6).toString('hex')}`, day, time, name: b.name.trim(), items, ...(note ? { note } : {}), at: now.toISOString() } };
}

/** Signale une estimation incohérente : les calories doivent suivre les macros (4/4/9/2 kcal par gramme). */
export function kcalGap(t: Totals): number | null {
  const est = 4 * t.prot + 4 * t.carbs + 9 * t.fat + 2 * t.fib;
  return t.kcal > 80 && Math.abs(est - t.kcal) / t.kcal > 0.25 ? Math.round(est) : null;
}
