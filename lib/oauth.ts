import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import * as store from './store';

/**
 * Connexion de Claude à l'app : OAuth 2.1 (code + PKCE), pour une seule utilisatrice et un seul client.
 * Seules les adresses de retour de Claude sont acceptées. Les jetons sont aléatoires et gardés hachés.
 */
export const CLIENT = 'claude';
export const REDIRECTS = ['https://claude.ai/api/mcp/auth_callback', 'https://claude.com/api/mcp/auth_callback'];
export const SCOPE = 'nutrition';
const CODE_TTL = 120, ACCESS_TTL = 3600, REFRESH_TTL = 90 * 86400, GRACE = 60;

const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const token = () => randomBytes(32).toString('base64url');
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

export const origin = (req: Request) => {
  const h = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? new URL(req.url).host;
  const proto = (req.headers.get('x-forwarded-proto') ?? new URL(req.url).protocol.replace(':', '')).split(',')[0];
  return `${proto}://${h}`;
};
export const resourceUrl = (req: Request) => `${origin(req)}/api/mcp`;

export interface AuthParams { client_id: string; redirect_uri: string; code_challenge: string; state: string; resource: string }

/** Vérifie une demande d'autorisation. Aucune redirection n'est faite vers une adresse non reconnue. */
export function checkAuthorize(q: Record<string, unknown>): { ok: true; value: AuthParams } | { ok: false; error: string } {
  const s = (k: string) => (typeof q[k] === 'string' ? (q[k] as string) : '');
  if (s('client_id') !== CLIENT) return { ok: false, error: 'client_id' };
  if (!REDIRECTS.includes(s('redirect_uri'))) return { ok: false, error: 'redirect_uri' };
  if (s('response_type') !== 'code') return { ok: false, error: 'response_type' };
  if (s('code_challenge_method') !== 'S256' || !/^[A-Za-z0-9_-]{43}$/.test(s('code_challenge'))) return { ok: false, error: 'code_challenge' };
  if (s('state').length > 2000 || s('resource').length > 300) return { ok: false, error: 'state' };
  return { ok: true, value: { client_id: CLIENT, redirect_uri: s('redirect_uri'), code_challenge: s('code_challenge'), state: s('state'), resource: s('resource') } };
}

export async function issueCode(p: AuthParams) {
  const code = token();
  await store.setSecret(`code:${hash(code)}`, { challenge: p.code_challenge, redirect: p.redirect_uri }, CODE_TTL);
  return code;
}

async function issueTokens() {
  const gen = await store.getClaudeGen();
  const access = token(), refresh = token();
  await store.setSecret(`access:${hash(access)}`, { gen }, ACCESS_TTL);
  await store.setSecret(`refresh:${hash(refresh)}`, { gen }, REFRESH_TTL);
  return { access_token: access, token_type: 'Bearer', expires_in: ACCESS_TTL, refresh_token: refresh, scope: SCOPE };
}

export async function exchangeCode(f: URLSearchParams) {
  const code = f.get('code') ?? '', verifier = f.get('code_verifier') ?? '';
  // Lecture et suppression en une fois : un code ne sert qu'une fois.
  const rec = code ? await store.takeSecret<{ challenge: string; redirect: string }>(`code:${hash(code)}`) : null;
  if (!rec || f.get('client_id') !== CLIENT || f.get('redirect_uri') !== rec.redirect) return null;
  if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) return null;
  if (!same(createHash('sha256').update(verifier).digest('base64url'), rec.challenge)) return null;
  await store.setClaudeStatus({ connectedAt: new Date().toISOString() });
  return issueTokens();
}

export async function refreshTokens(f: URLSearchParams) {
  const t = f.get('refresh_token') ?? '';
  const k = `refresh:${hash(t)}`;
  const rec = t ? await store.getSecret<{ gen: number; used?: boolean }>(k) : null;
  if (!rec || rec.gen !== (await store.getClaudeGen())) return null;
  // Rotation : l'ancien jeton reste valable une minute, au cas où la réponse se perdrait en route.
  if (!rec.used) await store.setSecret(k, { ...rec, used: true }, GRACE);
  return issueTokens();
}

export async function checkBearer(req: Request) {
  const m = /^Bearer ([A-Za-z0-9_-]{20,100})$/i.exec(req.headers.get('authorization') ?? '');
  if (!m) return false;
  const rec = await store.getSecret<{ gen: number }>(`access:${hash(m[1])}`);
  return Boolean(rec) && rec!.gen === (await store.getClaudeGen());
}
