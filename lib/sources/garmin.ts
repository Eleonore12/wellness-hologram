import type { DailyRecord, Workout } from '../types';
import { workoutKind } from './kinds';

/**
 * API personnelle Garmin Connect (ouverte le 21 oct. 2026) : la clé créée dans Garmin Connect
 * s'échange contre un jeton de 24 h, sans jeton de rafraîchissement. On garde le jeton en cache
 * pour n'appeler le service de jetons qu'une fois par jour, puis on lit la liste des activités.
 */
const BASE = 'https://personal.connectapi.garmin.com';
const TOKEN_PATH = '/personalapitoken-service/personal-api/personal-api-key/token';
const ACTIVITIES_PATH = '/activitylist-service/activities/search/activities';

export const garminConfigured = () => Boolean(process.env.GARMIN_API_KEY);

export interface GarminToken { token: string; exp: number }

export class GarminError extends Error {
  constructor(message: string, readonly status?: number) { super(message); }
}

/** Message clair selon le code renvoyé par Garmin. */
export function garminMessage(step: 'jeton' | 'activités', status: number): string {
  if (status === 401 || status === 403)
    return step === 'jeton'
      ? `Garmin refuse la clé (${status}) : elle a expiré, a été supprimée ou est mal copiée. Crée-en une nouvelle et remplace GARMIN_API_KEY.`
      : `Garmin refuse le jeton (${status}).`;
  if (status === 404) return step === 'jeton'
    ? 'Garmin ne reconnaît pas la clé (404) : vérifie qu’elle est active dans Garmin Connect et copiée sans espace.'
    : 'Service d’activités Garmin introuvable (404).';
  if (status === 429) return 'Garmin limite les appels (429) : nouvel essai à la prochaine synchro.';
  if (status >= 500) return `Le service Garmin est en erreur (${status}). Ce n’est pas ta clé : nouvel essai à la prochaine synchro.`;
  return `Garmin ${step} : erreur ${status}.`;
}

/** Date d'expiration lue dans le JWT, sinon 23 h. */
export function tokenExpiry(token: string, now = Date.now()): number {
  try {
    const p = JSON.parse(Buffer.from(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString());
    if (typeof p.exp === 'number') return p.exp * 1000;
  } catch { /* jeton opaque */ }
  return now + 23 * 3600_000;
}

/** La réponse est un JWT brut ou un objet JSON selon les versions. */
export function parseTokenResponse(text: string): string {
  const t = text.trim();
  if (t.startsWith('{')) {
    const j = JSON.parse(t);
    const v = j.access_token ?? j.accessToken ?? j.token;
    if (v) return String(v);
    throw new GarminError('Réponse de jeton Garmin inattendue.');
  }
  if (t.startsWith('"')) return JSON.parse(t);
  if (t) return t;
  throw new GarminError('Réponse de jeton Garmin vide.');
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

export async function requestGarminToken(apiKey: string): Promise<GarminToken> {
  let last: GarminError | null = null;
  for (const wait of [0, 1500, 4000]) {
    if (wait) await sleep(wait);
    let res: Response;
    try {
      res = await fetch(BASE + TOKEN_PATH, { method: 'POST', headers: { Authorization: `ApiKey ${apiKey.trim()}`, Accept: '*/*' }, cache: 'no-store' });
    } catch {
      last = new GarminError('Garmin injoignable (réseau).');
      continue;
    }
    if (res.ok) {
      const token = parseTokenResponse(await res.text());
      return { token, exp: tokenExpiry(token) };
    }
    last = new GarminError(garminMessage('jeton', res.status), res.status);
    if (res.status < 500 && res.status !== 429) break; // inutile de réessayer une clé refusée
  }
  throw last!;
}

export async function fetchGarminActivities(token: string, startDate: string, endDate: string): Promise<any[]> {
  const out: any[] = [];
  for (let start = 0; start < 1000; start += 100) {
    const u = new URL(BASE + ACTIVITIES_PATH);
    u.searchParams.set('start', String(start));
    u.searchParams.set('limit', '100');
    u.searchParams.set('startDate', startDate);
    u.searchParams.set('endDate', endDate);
    const res = await fetch(u, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, cache: 'no-store' });
    if (!res.ok) throw new GarminError(garminMessage('activités', res.status), res.status);
    const j = await res.json();
    const page: any[] = Array.isArray(j) ? j : (j.activities ?? j.activityList ?? []);
    out.push(...page);
    if (page.length < 100) break;
  }
  return out;
}

/** « 2026-12-10 18:30:00 » ou ISO → [jour, HH:MM] en heure locale de l'activité. */
const localParts = (a: any): [string, string] | null => {
  const s = String(a.startTimeLocal ?? '');
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(s)) return [s.slice(0, 10), s.slice(11, 16)];
  const g = a.startTimeGMT ?? (a.startTimeInSeconds ? new Date(a.startTimeInSeconds * 1000).toISOString() : null);
  if (!g) return null;
  const iso = String(g).replace(' ', 'T');
  return [iso.slice(0, 10), iso.slice(11, 16)];
};

export function garminWorkout(a: any): { day: string; w: Workout } | null {
  const parts = localParts(a);
  const durSec = a.duration ?? a.durationInSeconds ?? a.elapsedDuration;
  if (!parts || durSec == null) return null;
  const label = String(a.activityType?.typeKey ?? a.activityType ?? a.activityName ?? 'activity');
  const w: Workout = { source: 'garmin', kind: workoutKind(label), label, time: parts[1], minutes: Math.round(Number(durSec) / 60) };
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
  const avg = n(a.averageHR ?? a.averageHeartRate), max = n(a.maxHR ?? a.maxHeartRate);
  if (avg) { w.avgHr = Math.round(avg); w.hrSrc = 'garmin'; }
  if (max) w.maxHr = Math.round(max);
  const z = [1, 2, 3, 4, 5].map((i) => n(a[`hrTimeInZone_${i}`]));
  if (z.some((v) => v != null)) w.zones = z.map((v) => Math.round(((v ?? 0) / 60) * 10) / 10);
  if (n(a.calories)) w.kcal = Math.round(a.calories);
  if (n(a.aerobicTrainingEffect)) w.te = Math.round(a.aerobicTrainingEffect * 10) / 10;
  if (n(a.anaerobicTrainingEffect)) w.teAn = Math.round(a.anaerobicTrainingEffect * 10) / 10;
  if (n(a.activityTrainingLoad)) w.load = Math.round(a.activityTrainingLoad);
  return { day: parts[0], w };
}

export function normalizeGarmin(activities: any[]): DailyRecord[] {
  const days = new Map<string, DailyRecord>();
  for (const a of activities) {
    const r = garminWorkout(a);
    if (!r) continue;
    if (!days.has(r.day)) days.set(r.day, { day: r.day, workouts: [], tags: [] });
    days.get(r.day)!.workouts.push(r.w);
  }
  return [...days.values()];
}

/** Champs cardio présents dans la réponse Garmin, pour le journal de synchro. */
export function garminFields(acts: any[]): string[] {
  const keys = ['averageHR', 'maxHR', 'hrTimeInZone_1', 'aerobicTrainingEffect', 'anaerobicTrainingEffect', 'activityTrainingLoad', 'calories'];
  return keys.filter((k) => acts.some((a) => a?.[k] != null));
}

/** Jours restants avant l'expiration de la clé (GARMIN_KEY_EXPIRES=AAAA-MM-JJ, facultatif). */
export function keyDaysLeft(now = Date.now()): number | null {
  const v = process.env.GARMIN_KEY_EXPIRES;
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  return Math.ceil((Date.parse(v + 'T23:59:59Z') - now) / 86400_000);
}
