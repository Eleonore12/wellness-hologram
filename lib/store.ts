import { Redis } from '@upstash/redis';
import type { DailyRecord, ManualDay, OuraTokens } from './types';
import type { LabPanel, LabPlan } from './labs';
import { emptySport, type SportData } from './sport';

/**
 * Stockage clé-valeur. Upstash Redis en production ; en mémoire si KV_REST_API_URL /
 * KV_REST_API_TOKEN sont absentes (développement, rien n'est conservé).
 */
interface KV {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSec?: number): Promise<void>;
}

const memory = new Map<string, unknown>();
const memoryKV: KV = {
  async get<T>(key: string) { return memory.has(key) ? (memory.get(key) as T) : null; },
  async set(key, value, ttlSec) {
    memory.set(key, value);
    if (ttlSec) setTimeout(() => { if (memory.get(key) === value) memory.delete(key); }, ttlSec * 1000).unref?.();
  },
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
