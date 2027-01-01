/**
 * Séances de sport notées à la main. Le texte écrit par l'utilisatrice est la référence : l'app le relit
 * pour en tirer exercices, séries et muscles, ce qui permet d'améliorer la lecture sans toucher aux données.
 */
export interface SportSession { id: string; day: string; time: string; min: number; type: string; zones: string[]; text: string }
export interface SportData {
  sessions: SportSession[];
  /** Labels ajoutés à la main : types et zones. */
  types: string[];
  zones: string[];
  /** Muscles indiqués à la main pour un exercice : 2 principal, 1 secondaire. */
  mus: Record<string, Record<string, number>>;
}
export const emptySport = (): SportData => ({ sessions: [], types: [], zones: [], mus: {} });

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
const ID = /^[a-z0-9]{4,24}$/;
const MUSCLES = ['abs', 'obl', 'hip', 'pec', 'dela', 'delr', 'bic', 'tri', 'avb', 'quad', 'add', 'isch', 'fes', 'fem', 'mol', 'dor', 'tra', 'lom'];
const label = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= 30 && !/[<>]/.test(v);
const labels = (v: unknown, max: number): v is string[] => Array.isArray(v) && v.length <= max && v.every(label);

type Res<T> = { ok: true; value: T } | { ok: false; error: string };

export function cleanSession(s: any, today: string): Res<SportSession> {
  if (!s || typeof s !== 'object') return { ok: false, error: 'Séance invalide.' };
  if (typeof s.id !== 'string' || !ID.test(s.id)) return { ok: false, error: 'Identifiant invalide.' };
  if (typeof s.day !== 'string' || !DAY.test(s.day) || Number.isNaN(Date.parse(s.day)) || s.day > today) return { ok: false, error: 'Date invalide.' };
  if (typeof s.time !== 'string' || !HM.test(s.time)) return { ok: false, error: 'Heure invalide.' };
  if (typeof s.min !== 'number' || !Number.isFinite(s.min) || s.min < 1 || s.min > 600) return { ok: false, error: 'Durée invalide.' };
  if (!label(s.type)) return { ok: false, error: 'Label invalide.' };
  if (!labels(s.zones, 6)) return { ok: false, error: 'Zones invalides.' };
  if (typeof s.text !== 'string' || s.text.length > 4000) return { ok: false, error: 'Texte trop long (4 000 caractères au maximum).' };
  return { ok: true, value: { id: s.id, day: s.day, time: s.time, min: Math.round(s.min), type: s.type.trim(), zones: [...new Set((s.zones as string[]).map((z) => z.trim()))], text: s.text } };
}

/** Applique un envoi de l'app : une séance (ajout ou remplacement), des labels, des muscles. Rien n'est modifié si une partie est invalide. */
export function applySportPatch(cur: SportData, body: any, today: string): Res<SportData> {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Envoi invalide.' };
  const next: SportData = { ...emptySport(), ...cur };
  if (body.session !== undefined) {
    const r = cleanSession(body.session, today);
    if (!r.ok) return r;
    next.sessions = [...next.sessions.filter((x) => x.id !== r.value.id), r.value]
      .sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time)).slice(-1500);
  }
  for (const k of ['types', 'zones'] as const) if (body[k] !== undefined) {
    if (!labels(body[k], 40)) return { ok: false, error: 'Labels invalides.' };
    next[k] = [...new Set((body[k] as string[]).map((x) => x.trim()))];
  }
  if (body.mus !== undefined) {
    if (!body.mus || typeof body.mus !== 'object' || Array.isArray(body.mus)) return { ok: false, error: 'Muscles invalides.' };
    const mus = { ...next.mus };
    for (const [n, m] of Object.entries(body.mus as Record<string, any>)) {
      if (!/^[a-z0-9 ]{1,80}$/.test(n) || !m || typeof m !== 'object' || !Object.entries(m).every(([k, v]) => MUSCLES.includes(k) && (v === 1 || v === 2))) return { ok: false, error: 'Muscles invalides.' };
      mus[n] = m;
    }
    if (Object.keys(mus).length > 500) return { ok: false, error: 'Trop d’exercices enregistrés.' };
    next.mus = mus;
  }
  return { ok: true, value: next };
}
