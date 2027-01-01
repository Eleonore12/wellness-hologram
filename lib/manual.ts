import type { ManualDay } from './types';

const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const num = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;

export const PRODUCTS = ['d3k2', 'vitc', 'crea', 'omega', 'bresil', 'mct', 'qualia', 'mag', 'mela', 'elec', 'shake'];

/** Valide un correctif envoyé par l'app et renvoie la journée fusionnée, ou une erreur lisible. */
export function applyPatch(day: string, cur: ManualDay, patch: any): { ok: true; value: ManualDay } | { ok: false; error: string } {
  if (!DAY.test(day)) return { ok: false, error: 'Date invalide.' };
  if (!patch || typeof patch !== 'object') return { ok: false, error: 'Correctif invalide.' };
  const next: ManualDay = { ...cur };
  if (patch.checks !== undefined) {
    if (typeof patch.checks !== 'object' || patch.checks === null) return { ok: false, error: 'checks invalide.' };
    for (const [k, v] of Object.entries(patch.checks)) if (!PRODUCTS.includes(k) || !num(v, 0, 50)) return { ok: false, error: `Produit ${k} invalide.` };
    next.checks = patch.checks;
  }
  if (patch.times !== undefined) {
    if (typeof patch.times !== 'object' || patch.times === null) return { ok: false, error: 'times invalide.' };
    for (const [k, v] of Object.entries(patch.times)) if (!PRODUCTS.includes(k) || typeof v !== 'string' || !HM.test(v)) return { ok: false, error: `Heure ${k} invalide.` };
    next.times = patch.times;
  }
  if (patch.coffees !== undefined) {
    if (!Array.isArray(patch.coffees) || patch.coffees.length > 12 || !patch.coffees.every((t: unknown) => typeof t === 'string' && HM.test(t))) return { ok: false, error: 'Cafés invalides.' };
    next.coffees = [...patch.coffees].sort();
  }
  if (patch.sauna !== undefined) {
    const s = patch.sauna;
    if (s !== null && !(num(s?.n, 1, 8) && num(s?.min, 1, 60) && num(s?.temp, 40, 120) && HM.test(String(s?.time)))) return { ok: false, error: 'Sauna invalide.' };
    next.sauna = s;
  }
  if (patch.cold !== undefined) {
    const c = patch.cold;
    if (c !== null && !(num(c?.min, 0.5, 30) && num(c?.temp, -5, 25) && HM.test(String(c?.time)))) return { ok: false, error: 'Bain froid invalide.' };
    next.cold = c;
  }
  if (patch.alcohol !== undefined) { if (!num(patch.alcohol, 0, 20)) return { ok: false, error: 'Alcool invalide.' }; next.alcohol = patch.alcohol; }
  if (patch.prot !== undefined) { if (patch.prot !== null && !num(patch.prot, 0, 400)) return { ok: false, error: 'Protéines invalides.' }; next.prot = patch.prot; }
  if (patch.food !== undefined) {
    const f = patch.food;
    if (f !== null) {
      if (!(num(f?.kcal, 0, 8000) && ['prot', 'carbs', 'fat', 'fib'].every((k) => num(f?.[k], 0, 800)))) return { ok: false, error: 'Assiette invalide.' };
      next.food = { kcal: Math.round(f.kcal), prot: Math.round(f.prot * 10) / 10, carbs: Math.round(f.carbs * 10) / 10, fat: Math.round(f.fat * 10) / 10, fib: Math.round(f.fib * 10) / 10, src: f.src === 'capture' ? 'capture' : 'manuel', at: typeof f.at === 'string' && !Number.isNaN(Date.parse(f.at)) ? f.at : new Date().toISOString() };
    } else next.food = null;
  }
  if (patch.off !== undefined) {
    const o = patch.off;
    if (!o || typeof o !== 'object' || Array.isArray(o) || !Object.entries(o).every(([k, v]) => ['sauna', 'cold', 'coffees', 'alcohol'].includes(k) && typeof v === 'boolean')) return { ok: false, error: 'Retrait invalide.' };
    next.off = { ...cur.off, ...o };
  }
  if (patch.goals !== undefined) {
    const g = patch.goals;
    if (!g || typeof g !== 'object' || Array.isArray(g) || !Object.entries(g).every(([k, v]) => ['light', 'walk', 'read'].includes(k) && typeof v === 'boolean')) return { ok: false, error: 'Objectifs invalides.' };
    next.goals = { ...cur.goals, ...g };
  }
  return { ok: true, value: next };
}
