import type { DailyRecord, Workout } from '../types';
import { workoutKind } from './kinds';

/**
 * API personnelle Garmin Connect : la clé est échangée contre un jeton de 24 h, puis on lit
 * la liste des activités. Les filtres de date doivent être en camelCase (startDate, endDate).
 */
const BASE = 'https://personal.connectapi.garmin.com';
const TOKEN_PATH = '/personalapitoken-service/personal-api/personal-api-key/token';
const ACTIVITIES_PATH = '/activitylist-service/activities/search/activities';

export const garminConfigured = () => Boolean(process.env.GARMIN_API_KEY);

export async function garminToken(apiKey: string): Promise<string> {
  const res = await fetch(BASE + TOKEN_PATH, { method: 'POST', headers: { Authorization: `ApiKey ${apiKey}` } });
  if (!res.ok) throw new Error(`Garmin a refusé la clé (${res.status}). Vérifie qu'elle n'a pas expiré.`);
  const text = await res.text();
  try {
    const j = JSON.parse(text);
    const t = j.access_token ?? j.accessToken ?? j.token;
    if (t) return String(t);
  } catch { /* réponse brute */ }
  if (text && !text.trim().startsWith('{')) return text.trim();
  throw new Error('Réponse de jeton Garmin inattendue.');
}

export async function fetchGarminActivities(token: string, startDate: string, endDate: string): Promise<any[]> {
  const out: any[] = [];
  for (let start = 0; start < 1000; start += 100) {
    const u = new URL(BASE + ACTIVITIES_PATH);
    u.searchParams.set('start', String(start));
    u.searchParams.set('limit', '100');
    u.searchParams.set('startDate', startDate);
    u.searchParams.set('endDate', endDate);
    const res = await fetch(u, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`Garmin activités : erreur ${res.status}.`);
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
  return { day: parts[0], w: { source: 'garmin', kind: workoutKind(label), label, time: parts[1], minutes: Math.round(Number(durSec) / 60) } };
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
