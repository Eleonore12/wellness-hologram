import { Redis } from '@upstash/redis';
import type { DailyRecord, ManualDay, OuraTokens } from './types';
import type { LabPanel, LabPlan } from './labs';
import type { Meal } from './meals';
import type { CoachNote, Targets, WeekReview } from './nutrition';
import { emptySport, type SportData } from './sport';

/**
 * Stockage clé-valeur. Upstash Redis en production ; en mémoire si KV_REST_API_URL /
 * KV_REST_API_TOKEN sont absentes (développement, rien n'est conservé).
 */
interface KV {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSec?: number): Promise<void>;
  /** Lit puis supprime, en une seule opération. */
  take<T>(key: string): Promise<T | null>;
  incr(key: string): Promise<number>;
  hset(key: string, field: string, value: unknown): Promise<void>;
  hall<T>(key: string): Promise<Record<string, T>>;
  hdel(key: string, field: string): Promise<boolean>;
}

const memory = new Map<string, unknown>();
const memoryKV: KV = {
  async get<T>(key: string) { return memory.has(key) ? (memory.get(key) as T) : null; },
  async set(key, value, ttlSec) {
    memory.set(key, value);
    if (ttlSec) setTimeout(() => { if (memory.get(key) === value) memory.delete(key); }, Math.min(ttlSec * 1000, 2 ** 31 - 1)).unref?.();
  },
  async take<T>(key: string) { const v = memory.has(key) ? (memory.get(key) as T) : null; memory.delete(key); return v; },
  async incr(key) { const n = Number(memory.get(key) ?? 0) + 1; memory.set(key, n); return n; },
  async hset(key, field, value) { memory.set(key, { ...((memory.get(key) as object) ?? {}), [field]: value }); },
  async hall<T>(key: string) { return { ...((memory.get(key) as Record<string, T>) ?? {}) }; },
  async hdel(key, field) { const h = { ...((memory.get(key) as Record<string, unknown>) ?? {}) }; const had = field in h; delete h[field]; memory.set(key, h); return had; },
};

let kv: KV | null = null;
export const hasPersistentStore = () => Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);

const store = (): KV => {
  if (kv) return kv;
  if (hasPersistentStore()) {
    const redis = new Redis({ url: process.env.KV_REST_API_URL!, token: process.env.KV_REST_API_TOKEN! });
    kv = {
      async get<T>(key: string) { return (await redis.get<T>(key)) ?? null; },
      async set(key, value, ttlSec) { if (ttlSec) await redis.set(key, value, { ex: ttlSec }); else await redis.set(key, value); },
      async take<T>(key: string) { return (await redis.getdel<T>(key)) ?? null; },
      async incr(key) { return redis.incr(key); },
      async hset(key, field, value) { await redis.hset(key, { [field]: value }); },
      async hall<T>(key: string) { return ((await redis.hgetall(key)) as Record<string, T> | null) ?? {}; },
      async hdel(key, field) { return (await redis.hdel(key, field)) > 0; },
    };
  } else kv = memoryKV;
  return kv;
};

const K = {
  oura: 'holo:oura:tokens',
  ouraState: 'holo:oura:state',
  days: 'holo:days',
  manual: 'holo:manual',
  lastSync: 'holo:lastSync',
  syncLog: 'holo:syncLog',
  garminToken: 'holo:garmin:token',
  garminStatus: 'holo:garmin:status',
  hrMax: 'holo:hrMax',
  heart: 'holo:heart',
  labs: 'holo:labs',
  labPlan: 'holo:labPlan',
  sport: 'holo:sport',
  names: 'holo:ouraNames',
};

export const getOuraTokens = () => store().get<OuraTokens>(K.oura);
export const setOuraTokens = (t: OuraTokens) => store().set(K.oura, t);
export const getOuraState = () => store().get<string>(K.ouraState);
export const setOuraState = (s: string) => store().set(K.ouraState, s);

export const getDays = async () => (await store().get<DailyRecord[]>(K.days)) ?? [];
export const setDays = (d: DailyRecord[]) => store().set(K.days, d);

export const getManual = async () => (await store().get<Record<string, ManualDay>>(K.manual)) ?? {};
export const setManual = (m: Record<string, ManualDay>) => store().set(K.manual, m);

export const getLastSync = () => store().get<string>(K.lastSync);
export const setLastSync = (iso: string) => store().set(K.lastSync, iso);
export const getSyncLog = async () => (await store().get<string[]>(K.syncLog)) ?? [];
export const setSyncLog = (l: string[]) => store().set(K.syncLog, l.slice(-20));

export interface GarminStatus { ok: boolean; at: string; activities?: number; added?: number; error?: string; types?: Record<string, number> }
export const getGarminToken = () => store().get<{ token: string; exp: number }>(K.garminToken);
export const setGarminToken = (t: { token: string; exp: number } | null) => store().set(K.garminToken, t);
export const getGarminStatus = () => store().get<GarminStatus>(K.garminStatus);
export const setGarminStatus = (s: GarminStatus) => store().set(K.garminStatus, s);

export interface LoginRecord { fails: number; windowStart: number; lockedUntil: number }
export const getLoginRecord = (id: string) => store().get<LoginRecord>(`holo:login:${id}`);
export const setLoginRecord = (id: string, r: LoginRecord | null, ttlSec: number) => store().set(`holo:login:${id}`, r, ttlSec);
export const getHrMax = () => store().get<number>(K.hrMax);
export const setHrMax = (v: number) => store().set(K.hrMax, v);
export interface HeartHistory { vo2: { day: string; v: number }[]; cva: { day: string; v: number }[] }
export const getHeart = async () => (await store().get<HeartHistory>(K.heart)) ?? { vo2: [], cva: [] };
export const setHeart = (h: HeartHistory) => store().set(K.heart, h);

export const getLabs = async () => (await store().get<LabPanel[]>(K.labs)) ?? [];
export const setLabs = (l: LabPanel[]) => store().set(K.labs, l);
export const getLabPlan = () => store().get<LabPlan | null>(K.labPlan);
export const setLabPlan = (p: LabPlan | null) => store().set(K.labPlan, p);

/** Les anciens noms d'activités Oura ont-ils déjà été relus ? */
export const getNamesDone = async () => Boolean(await store().get<boolean>(K.names));
export const setNamesDone = () => store().set(K.names, true);

export const getSport = async (): Promise<SportData> => ({ ...emptySport(), ...((await store().get<SportData>(K.sport)) ?? {}) });
export const setSport = (s: SportData) => store().set(K.sport, s);

/* ---------- Claude : jetons du connecteur et repas ---------- */
export const setSecret = (id: string, v: unknown, ttlSec: number) => store().set(`holo:claude:${id}`, v, ttlSec);
export const getSecret = <T>(id: string) => store().get<T>(`holo:claude:${id}`);
export const takeSecret = <T>(id: string) => store().take<T>(`holo:claude:${id}`);
/** Génération des jetons : l'augmenter déconnecte Claude immédiatement. */
export const getClaudeGen = async () => Number((await store().get<number>('holo:claude:gen')) ?? 0);
export const bumpClaudeGen = () => store().incr('holo:claude:gen');
export interface ClaudeStatus { connectedAt: string }
export const getClaudeStatus = () => store().get<ClaudeStatus>('holo:claude:status');
export const setClaudeStatus = (s: ClaudeStatus | null) => store().set('holo:claude:status', s);

/** Un champ par repas et un groupe par mois : deux repas envoyés en même temps ne s'écrasent pas. */
const mealKey = (day: string) => `holo:meals:${day.slice(0, 7)}`;
export const getMeals = async (day: string) => Object.values(await store().hall<Meal>(mealKey(day))).filter((m) => m.day === day).sort((a, b) => a.time.localeCompare(b.time));
export const getMealsMonth = async (day: string) => Object.values(await store().hall<Meal>(mealKey(day))).sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
export const putMeal = (m: Meal) => store().hset(mealKey(m.day), m.id, m);
export const dropMeal = (id: string) => store().hdel(mealKey(`${id.slice(0, 4)}-${id.slice(4, 6)}-01`), id);

/* ---------- objectifs et textes du coach ---------- */
export const getTargets = () => store().get<Targets>('holo:nutTargets');
export const setTargets = (t: Targets) => store().set('holo:nutTargets', t);
const noteKey = (day: string) => `holo:coach:${day.slice(0, 7)}`;
export const getNotesMonth = async (day: string) => Object.values(await store().hall<CoachNote>(noteKey(day)));
export const putNote = (n: CoachNote) => store().hset(noteKey(n.day), n.day, n);
export const getReviews = async () => Object.values(await store().hall<WeekReview>('holo:weeks')).sort((a, b) => a.week.localeCompare(b.week));
export const putReview = (r: WeekReview) => store().hset('holo:weeks', r.week, r);
