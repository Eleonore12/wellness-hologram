import type { DailyRecord, OuraTokens, TagEvent, Workout } from '../types';
import { workoutKind } from './kinds';
import { statsFromSeries, type HrSample } from './hr';

const AUTH_URL = 'https://cloud.ouraring.com/oauth/authorize';
const TOKEN_URL = 'https://api.ouraring.com/oauth/token';
const API = 'https://api.ouraring.com/v2/usercollection/';
// heart_health donne la VO2 max et l'âge cardiovasculaire.
export const OURA_SCOPES = 'email personal daily heartrate workout tag session heart_health';

const env = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`Variable ${k} manquante (voir .env.example).`);
  return v;
};

export const ouraConfigured = () => Boolean(process.env.OURA_CLIENT_ID && process.env.OURA_CLIENT_SECRET && process.env.OURA_REDIRECT_URI);

export const authorizeUrl = (state: string) => {
  const u = new URL(AUTH_URL);
  u.searchParams.set('response_type', 'code');
  u.searchParams.set('client_id', env('OURA_CLIENT_ID'));
  u.searchParams.set('redirect_uri', env('OURA_REDIRECT_URI'));
  u.searchParams.set('scope', OURA_SCOPES);
  u.searchParams.set('state', state);
  return u.toString();
};

async function tokenRequest(body: Record<string, string>): Promise<OuraTokens> {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ ...body, client_id: env('OURA_CLIENT_ID'), client_secret: env('OURA_CLIENT_SECRET') }),
  });
  if (!res.ok) throw new Error(`Oura a refusé la demande de jeton (${res.status}).`);
  const j = await res.json();
  return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (Number(j.expires_in) || 3600) * 1000, scope: typeof j.scope === 'string' ? j.scope : undefined };
}

export const exchangeCode = (code: string) => tokenRequest({ grant_type: 'authorization_code', code, redirect_uri: env('OURA_REDIRECT_URI') });
export const refreshTokens = async (t: OuraTokens) => { const n = await tokenRequest({ grant_type: 'refresh_token', refresh_token: t.refresh_token }); return { ...n, scope: n.scope ?? t.scope }; };

/** Renvoie des jetons valides, rafraîchis si besoin, et indique s'ils ont changé. */
export async function freshTokens(t: OuraTokens): Promise<{ tokens: OuraTokens; changed: boolean }> {
  if (t.expires_at - Date.now() > 5 * 60 * 1000) return { tokens: t, changed: false };
  return { tokens: await refreshTokens(t), changed: true };
}

async function collection(token: string, name: string, start: string, end: string): Promise<any[]> {
  const out: any[] = [];
  let next: string | null = null;
  do {
    const u = new URL(API + name);
    u.searchParams.set('start_date', start);
    u.searchParams.set('end_date', end);
    if (next) u.searchParams.set('next_token', next);
    const res = await fetch(u, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 120);
      throw new Error(`Oura ${name} : erreur ${res.status}${detail ? ` (${detail})` : ''}`);
    }
    const j = await res.json();
    out.push(...(j.data ?? []));
    next = j.next_token ?? null;
  } while (next);
  return out;
}

export interface OuraRaw {
  dailyActivity: any[];
  dailyReadiness: any[];
  sleep: any[];
  workouts: any[];
  tags: any[];
  vo2: any[];
  cardioAge: any[];
}

export async function fetchOura(token: string, start: string, end: string, diag: string[] = []): Promise<OuraRaw> {
  const opt = (p: Promise<any[]>) => p.catch((e) => { diag.push(String((e as Error).message)); return [] as any[]; });
  const heartOpt = (p: Promise<any[]>) => p.catch((e) => {
    const m = String((e as Error).message);
    diag.push(/erreur (401|403)/.test(m) ? 'VO2 max et âge cardio : autorisation Heart Health manquante. Coche Heart Health dans ton application Oura (developer.ouraring.com), puis Reconnecter Oura.' : m);
    return [] as any[];
  });
  const yearAgo = () => new Date(Date.now() - 365 * 86400000).toISOString().slice(0, 10);
  // Vérifie d'abord que le jeton est accepté : une erreur claire vaut mieux que des listes vides.
  const me = await fetch(API + 'personal_info', { headers: { Authorization: `Bearer ${token}` } });
  if (!me.ok) throw new Error(`Oura refuse l'accès (${me.status}). Reconnecte Oura et vérifie ton abonnement.`);
  const info = await me.json().catch(() => ({}));
  diag.push(`compte ${info?.email ?? '(e-mail non partagé)'}`);
  const [dailyActivity, dailyReadiness, sleep, workouts, tags, vo2, cardioAge] = await Promise.all([
    collection(token, 'daily_activity', start, end),
    opt(collection(token, 'daily_readiness', start, end)),
    collection(token, 'sleep', start, end),
    opt(collection(token, 'workout', start, end)),
    opt(collection(token, 'enhanced_tag', start, end)),
    // VO2 max et âge cardiovasculaire changent rarement : on remonte un an, quelle que soit la fenêtre de synchro.
    heartOpt(collection(token, 'vO2_max', yearAgo(), end)),
    heartOpt(collection(token, 'daily_cardiovascular_age', yearAgo(), end)),
  ]);
  // Fréquence cardiaque pendant chaque séance des 30 derniers jours (une requête par séance, 4 à la fois).
  const since = Date.now() - 30 * 86400000;
  const recent = workouts.filter((w) => Date.parse(w.start_datetime) >= since).slice(-40);
  for (let i = 0; i < recent.length; i += 4) {
    await Promise.all(recent.slice(i, i + 4).map(async (w) => {
      try { w._hr = await heartrate(token, w.start_datetime, w.end_datetime); } catch (e) { diag.push(`FC séance : ${(e as Error).message}`); }
    }));
  }
  return { dailyActivity, dailyReadiness, sleep, workouts, tags, vo2, cardioAge };
}

/** Échantillons de fréquence cardiaque Oura entre deux horodatages ISO. */
export async function heartrate(token: string, startIso: string, endIso: string): Promise<HrSample[]> {
  const out: HrSample[] = [];
  let next: string | null = null;
  do {
    const u = new URL(API + 'heartrate');
    const fmt = (ms: number) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
    u.searchParams.set('start_datetime', fmt(Date.parse(startIso) - 60_000));
    u.searchParams.set('end_datetime', fmt(Date.parse(endIso) + 60_000));
    if (next) u.searchParams.set('next_token', next);
    const res = await fetch(u, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`heartrate ${res.status}`);
    const j = await res.json();
    for (const x of j.data ?? []) out.push({ t: Date.parse(x.timestamp), bpm: Number(x.bpm) });
    next = j.next_token ?? null;
  } while (next);
  return out;
}

/** Plus haute FC vue pendant les séances Oura (pour calibrer la FC max). */
export const ouraPeakHr = (raw: OuraRaw) => Math.max(0, ...raw.workouts.flatMap((w) => (w._hr ?? []).map((x: HrSample) => x.bpm)).filter((b: number) => b < 230));

/** Heure locale HH:MM d'un horodatage ISO qui porte son décalage (format Oura). */
export const localTime = (iso: string | undefined) => (iso && iso.length >= 16 ? iso.slice(11, 16) : undefined);

/** Plus longue suite de tranches « inactif » (classe 2) dans la chaîne de 5 min d'Oura, en minutes. */
export function longestInactive(class5: string | undefined): number | undefined {
  if (!class5) return undefined;
  let best = 0, run = 0;
  for (const c of class5) { run = c === '2' ? run + 1 : 0; if (run > best) best = run; }
  return best * 5;
}

/** Nom saisi à la main dans l'app Oura, envoyé à part du type d'activité. */
const workoutName = (w: any): string | undefined => (typeof w.label === 'string' && w.label.trim() ? w.label.trim().slice(0, 60) : undefined);

/** Séances seules, pour relire les noms donnés avant que l'app ne les garde. */
export const fetchWorkouts = (token: string, start: string, end: string): Promise<any[]> => collection(token, 'workout', start, end);

/** Ajoute aux journées déjà stockées les noms manquants, sans toucher au reste (fréquence cardiaque comprise). */
export function addNames(days: DailyRecord[], workouts: any[]): DailyRecord[] {
  const names = new Map(workouts.filter(workoutName).map((w) => [`${w.day} ${localTime(w.start_datetime)}`, w]));
  return days.map((d) => (d.workouts ?? []).some((w) => w.source === 'oura' && !w.name && names.has(`${d.day} ${w.time}`))
    ? { ...d, workouts: d.workouts.map((w) => {
      const o = w.source === 'oura' && !w.name ? names.get(`${d.day} ${w.time}`) : undefined;
      return o ? { ...w, name: workoutName(o), kind: /^other$/i.test(w.label) ? workoutKind(workoutName(o)!) : w.kind } : w;
    }) } : d);
}

export function ouraWorkout(w: any, hrMax = 186): Workout {
  const minutes = Math.max(0, Math.round((Date.parse(w.end_datetime) - Date.parse(w.start_datetime)) / 60000)) || 0;
  const label = String(w.activity ?? 'activity');
  const name = workoutName(w);
  const out: Workout = { source: 'oura', kind: workoutKind(name && /^other$/i.test(label) ? name : label), label, ...(name ? { name } : {}), time: localTime(w.start_datetime) ?? '12:00', minutes };
  if (typeof w.intensity === 'string') out.intensity = w.intensity;
  if (typeof w.calories === 'number') out.kcal = Math.round(w.calories);
  const st = w._hr ? statsFromSeries(w._hr, Date.parse(w.start_datetime), Date.parse(w.end_datetime), hrMax) : undefined;
  if (st) Object.assign(out, st, { hrSrc: 'oura' as const });
  return out;
}

const TAGS: [TagEvent['kind'], RegExp][] = [
  ['coffee', /caffeine|coffee|caf[eé]/i],
  ['alcohol', /alcohol|alcool|wine|vin\b|beer|bi[eè]re/i],
  ['sauna', /sauna/i],
  ['cold', /cold|ice|froid|glace|plunge/i],
];

/** Transforme les collections Oura en journées. */
export function normalizeOura(raw: OuraRaw, hrMax = 186): DailyRecord[] {
  const days = new Map<string, DailyRecord>();
  const at = (day: string) => {
    if (!days.has(day)) days.set(day, { day, workouts: [], tags: [] });
    return days.get(day)!;
  };
  for (const a of raw.dailyActivity) {
    const d = at(a.day);
    if (a.steps != null) d.steps = a.steps;
    if (a.sedentary_time != null) d.sedentaryMin = Math.round(a.sedentary_time / 60);
    if (a.inactivity_alerts != null) d.inactivityAlerts = a.inactivity_alerts;
    const s = longestInactive(a.class_5_min);
    if (s != null) d.sitMaxMin = s;
  }
  for (const r of raw.dailyReadiness) {
    const d = at(r.day);
    if (r.score != null) d.readiness = r.score;
    if (r.temperature_deviation != null) d.tempDev = Math.round(r.temperature_deviation * 100) / 100;
  }
  const longest = new Map<string, any>();
  for (const s of raw.sleep) {
    if (s.type && !['long_sleep', 'sleep'].includes(s.type)) continue;
    const cur = longest.get(s.day);
    if (!cur || (s.total_sleep_duration ?? 0) > (cur.total_sleep_duration ?? 0)) longest.set(s.day, s);
  }
  for (const [day, s] of longest) {
    const d = at(day);
    if (s.total_sleep_duration != null) d.sleepMin = Math.round(s.total_sleep_duration / 60);
    if (s.deep_sleep_duration != null) d.deepMin = Math.round(s.deep_sleep_duration / 60);
    const bt = localTime(s.bedtime_start);
    if (bt) d.bedtime = bt;
    if (s.average_hrv != null) d.hrvMs = Math.round(s.average_hrv);
    if (s.lowest_heart_rate != null) d.restingHr = s.lowest_heart_rate;
    if (s.average_breath != null) d.respRate = Math.round(s.average_breath * 10) / 10;
    if (d.tempDev == null && s.readiness?.temperature_deviation != null) d.tempDev = Math.round(s.readiness.temperature_deviation * 100) / 100;
  }
  for (const w of raw.workouts) at(w.day).workouts.push(ouraWorkout(w, hrMax));
  for (const t of raw.tags) {
    const label = `${t.tag_type_code ?? ''} ${t.custom_name ?? ''}`;
    const hit = TAGS.find(([, re]) => re.test(label));
    const day = t.start_day ?? String(t.start_time ?? '').slice(0, 10);
    if (hit && day) at(day).tags.push({ kind: hit[0], time: localTime(t.start_time) ?? '12:00' });
  }
  // Seulement sur les jours déjà présents : une mesure ancienne ne doit pas créer une journée vide qui écraserait l'historique.
  for (const v of raw.vo2) if (v.vo2_max != null && days.has(v.day)) days.get(v.day)!.vo2max = v.vo2_max;
  for (const c of raw.cardioAge) if (c.vascular_age != null && days.has(c.day)) days.get(c.day)!.vascularAge = c.vascular_age;
  return [...days.values()].sort((a, b) => a.day.localeCompare(b.day));
}

/** Historique VO2 max et âge cardiovasculaire, tous jours confondus. */
export const heartHistory = (raw: OuraRaw) => ({
  vo2: raw.vo2.filter((v) => v.vo2_max != null).map((v) => ({ day: String(v.day), v: Number(v.vo2_max) })),
  cva: raw.cardioAge.filter((c) => c.vascular_age != null).map((c) => ({ day: String(c.day), v: Number(c.vascular_age) })),
});
