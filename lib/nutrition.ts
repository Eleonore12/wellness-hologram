import { localNow, realDay, type Totals } from './meals';
import type { DailyRecord } from './types';
import type { SportSession } from './sport';

/** Objectifs du jour, conseils du coach et bilans de la semaine. Les textes sont écrits par Claude, les chiffres sont calculés ici. */
export interface Targets extends Totals { adjust: boolean }
export interface Option { name: string; prot: number; fib: number; kcal: number; why?: string }
export interface CoachNote { day: string; headline: string; text?: string; options: Option[]; tomorrow?: { title: string; text?: string }; at: string }
export interface WeekReview { week: string; headline: string; noticed: { title: string; text?: string }[]; last?: string; trial?: { title: string; text?: string }; at: string }

type Res<T> = { ok: true; value: T } | { ok: false; error: string };
const num = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const txt = (v: unknown, max: number): v is string => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max;
const opt = (v: unknown, max: number): boolean => v === undefined || v === null || v === '' || txt(v, max);
const t = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
const pair = (v: any, a: number, b: number): v is { title: string; text?: string } => v && typeof v === 'object' && txt(v.title, a) && opt(v.text, b);
const keep = (v: any) => ({ title: v.title.trim(), ...(t(v.text) ? { text: t(v.text)! } : {}) });

/** Bornes larges : elles évitent les fautes de frappe et les objectifs dangereusement bas. */
export function cleanTargets(b: any): Res<Targets> {
  const R: [keyof Totals, number, number, string][] = [['kcal', 1400, 4000, 'Calories : entre 1 400 et 4 000.'], ['prot', 40, 250, 'Protéines : entre 40 et 250 g.'], ['carbs', 50, 600, 'Glucides : entre 50 et 600 g.'], ['fat', 30, 200, 'Lipides : entre 30 et 200 g.'], ['fib', 10, 80, 'Fibres : entre 10 et 80 g.']];
  for (const [k, lo, hi, m] of R) if (!num(b?.[k], lo, hi)) return { ok: false, error: m };
  if (typeof b.adjust !== 'boolean') return { ok: false, error: 'Réglage des jours de sport invalide.' };
  return { ok: true, value: { kcal: Math.round(b.kcal), prot: Math.round(b.prot), carbs: Math.round(b.carbs), fat: Math.round(b.fat), fib: Math.round(b.fib), adjust: b.adjust } };
}

const CARDIO = ['course', 'cardio', 'hiit'], HAND = ['run', 'cardio', 'hyrox', 'hiit'];
/** Course, cardio ou longue séance : 30 g de glucides de plus (même règle que nutrition.js). */
export function dayTargets(t: Targets, day: DailyRecord | undefined, sport: SportSession[]): Totals {
  const long = (day?.workouts ?? []).some((w) => w.kind !== 'other' && w.minutes >= 15 && (CARDIO.includes(w.kind) || w.minutes >= 60)) || sport.some((s) => s.min >= 15 && (HAND.includes(s.type) || s.min >= 60));
  const { adjust, ...base } = t;
  return adjust && long ? { ...base, carbs: base.carbs + 30, kcal: base.kcal + 120 } : base;
}

export function cleanNote(b: any, now = new Date()): Res<CoachNote> {
  const day = b?.date ?? localNow(now).day;
  if (!realDay(day) || day > localNow(now).day) return { ok: false, error: 'date must be today or a past day, YYYY-MM-DD.' };
  if (!txt(b?.headline, 140)) return { ok: false, error: 'headline is required (140 characters max).' };
  if (!opt(b.text, 500)) return { ok: false, error: 'text is too long (500 characters max).' };
  const o = b.options ?? [];
  if (!Array.isArray(o) || o.length > 3) return { ok: false, error: 'options: 3 at most.' };
  for (const x of o) if (!txt(x?.name, 90) || !num(x.protein_g, 0, 200) || !num(x.fiber_g, 0, 100) || !num(x.kcal, 0, 3000) || !opt(x.why, 200)) return { ok: false, error: 'each option needs name, protein_g, fiber_g and kcal (why: 200 characters max).' };
  if (b.tomorrow != null && !pair(b.tomorrow, 90, 300)) return { ok: false, error: 'tomorrow needs a title (90 characters max) and a short text (300 max).' };
  return { ok: true, value: { day, headline: b.headline.trim(), ...(t(b.text) ? { text: t(b.text)! } : {}), options: o.map((x: any) => ({ name: x.name.trim(), prot: Math.round(x.protein_g), fib: Math.round(x.fiber_g), kcal: Math.round(x.kcal), ...(t(x.why) ? { why: t(x.why)! } : {}) })), ...(b.tomorrow != null ? { tomorrow: keep(b.tomorrow) } : {}), at: now.toISOString() } };
}

export const monday = (day: string) => { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
export const addDays = (day: string, n: number) => { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

export function cleanReview(b: any, now = new Date()): Res<WeekReview> {
  const day = b?.week_start ?? localNow(now).day;
  if (!realDay(day) || day > localNow(now).day) return { ok: false, error: 'week_start must be a past or current Monday, YYYY-MM-DD.' };
  if (!txt(b?.headline, 140)) return { ok: false, error: 'headline is required (140 characters max).' };
  const n = b.noticed ?? [];
  if (!Array.isArray(n) || n.length > 4 || !n.every((x: any) => pair(x, 90, 400))) return { ok: false, error: 'noticed: 4 at most, each with a title (90 characters max) and a text (400 max).' };
  if (!opt(b.last_trial_result, 300)) return { ok: false, error: 'last_trial_result is too long (300 characters max).' };
  if (b.trial != null && !pair(b.trial, 90, 400)) return { ok: false, error: 'trial needs a title (90 characters max) and a text (400 max).' };
  return { ok: true, value: { week: monday(day), headline: b.headline.trim(), noticed: n.map(keep), ...(t(b.last_trial_result) ? { last: t(b.last_trial_result)! } : {}), ...(b.trial != null ? { trial: keep(b.trial) } : {}), at: now.toISOString() } };
}
