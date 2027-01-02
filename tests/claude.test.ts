import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { cleanMeal, kcalGap, localNow, mealTotals } from '../lib/meals';
import { handle } from '../lib/mcp';
import { checkAuthorize, checkBearer, exchangeCode, issueCode, refreshTokens, REDIRECTS } from '../lib/oauth';
import { bumpClaudeGen, getMeals, setManual } from '../lib/store';

const food = (o = {}) => ({ name: 'Saumon', grams: 130, kcal: 270, protein_g: 26, carbs_g: 0, fat_g: 17, fiber_g: 0, ...o });
const rpc = async (name: string, args: object) => { const r: any = await handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }); const t = r.result.content[0].text; return r.result.isError ? { error: t } : JSON.parse(t); };
const V = 'v'.repeat(50), CH = createHash('sha256').update(V).digest('base64url');
const P = { client_id: 'claude', redirect_uri: REDIRECTS[0], code_challenge: CH, state: 's', resource: '' };
const ask = (o = {}) => new URLSearchParams({ client_id: 'claude', redirect_uri: REDIRECTS[0], code_verifier: V, ...o });
const bearer = (t: string) => checkBearer(new Request('https://x.test/api/mcp', { headers: { authorization: `Bearer ${t}` } }));

describe('meals', () => {
  it('adds up totals from the foods', () => {
    const r = cleanMeal({ name: 'Dîner', items: [food(), food({ name: 'Lentilles', grams: 200, kcal: 230, protein_g: 18, carbs_g: 34, fat_g: 1, fiber_g: 16 })] });
    expect(r.ok && mealTotals(r.value)).toEqual({ kcal: 500, prot: 44, carbs: 34, fat: 18, fib: 16 });
  });
  it('uses the local day just after midnight in Paris', () => expect(localNow(new Date('2027-01-02T23:30:00Z'))).toEqual({ day: '2027-01-03', time: '00:30' }));
  it('refuses future days, unreal dates and bad numbers', () => {
    for (const b of [{ date: '2999-01-01' }, { date: '2026-02-31' }, { time: '25:00' }, { items: [] }, { items: [food({ kcal: -1 })] }, { items: [food({ protein_g: '26' })] }, { name: ' ' }]) expect(cleanMeal({ name: 'x', items: [food()], ...b }).ok).toBe(false);
  });
  it('flags calories that do not follow the macros', () => {
    expect(kcalGap({ kcal: 270, prot: 26, carbs: 0, fat: 17, fib: 0 })).toBeNull();
    expect(kcalGap({ kcal: 900, prot: 26, carbs: 0, fat: 17, fib: 0 })).toBe(257);
  });
});

describe('tools', () => {
  it('saves, corrects without duplicating, moves to another month and deletes', async () => {
    const a = await rpc('save_meal', { date: '2026-11-30', time: '20:15', name: 'Dîner', items: [food()] });
    expect(a.left.protein_g).toBe(80);
    const b = await rpc('save_meal', { id: a.saved.id, name: 'Dîner', items: [food({ grams: 100, kcal: 208, protein_g: 20, fat_g: 13 })] });
    expect(b.saved).toMatchObject({ id: a.saved.id, date: '2026-11-30', time: '20:15' });
    expect(await getMeals('2026-11-30')).toHaveLength(1);
    const c = await rpc('save_meal', { id: a.saved.id, date: '2026-12-01', name: 'Dîner', items: [food()] });
    expect(await getMeals('2026-11-30')).toHaveLength(0);
    expect(await getMeals('2026-12-01')).toHaveLength(1);
    expect(await rpc('delete_meal', { id: c.saved.id })).toEqual({ deleted: c.saved.id });
    expect((await rpc('delete_meal', { id: c.saved.id })).error).toBeTruthy();
  });
  it('counts a ticked shake once', async () => {
    await setManual({ '2026-12-05': { checks: { shake: 1 } } });
    expect((await rpc('get_day', { date: '2026-12-05' })).totals).toMatchObject({ kcal: 171, protein_g: 22 });
  });
  it('answers notifications, unknown methods and unknown tools properly', async () => {
    expect(await handle({ jsonrpc: '2.0', method: 'notifications/initialized' })).toBeNull();
    expect(await handle({ jsonrpc: '2.0', id: 1, method: 'x' })).toMatchObject({ error: { code: -32601 } });
    expect(await handle([])).toMatchObject({ error: { code: -32600 } });
  });
});

describe('sign-in', () => {
  const q = { client_id: 'claude', redirect_uri: REDIRECTS[0], response_type: 'code', code_challenge: CH, code_challenge_method: 'S256', state: 's' };
  it('only returns to Claude, with PKCE', () => {
    expect(checkAuthorize(q).ok).toBe(true);
    for (const o of [{ redirect_uri: 'https://evil.test/cb' }, { redirect_uri: REDIRECTS[0] + '/x' }, { code_challenge_method: 'plain' }, { code_challenge: '' }, { client_id: 'other' }]) expect(checkAuthorize({ ...q, ...o }).ok).toBe(false);
  });
  it('accepts a code once, with the right verifier', async () => {
    const c = await issueCode(P);
    const t = await exchangeCode(ask({ code: c }));
    expect(t && (await bearer(t.access_token))).toBe(true);
    expect(await exchangeCode(ask({ code: c }))).toBeNull();
    expect(await exchangeCode(ask({ code: await issueCode(P), code_verifier: 'w'.repeat(50) }))).toBeNull();
    expect(await bearer('a'.repeat(43))).toBe(false);
  });
  it('renews tokens, and disconnecting cuts everything at once', async () => {
    const t = (await exchangeCode(ask({ code: await issueCode(P) })))!;
    const n = (await refreshTokens(new URLSearchParams({ refresh_token: t.refresh_token })))!;
    expect(n.refresh_token).not.toBe(t.refresh_token);
    expect(await bearer(n.access_token)).toBe(true);
    await bumpClaudeGen();
    expect(await bearer(n.access_token)).toBe(false);
    expect(await refreshTokens(new URLSearchParams({ refresh_token: n.refresh_token }))).toBeNull();
  });
});
