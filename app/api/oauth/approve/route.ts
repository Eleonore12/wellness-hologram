import { NextResponse } from 'next/server';
import { afterFail, clientId, LOCK_MS, lockedFor } from '@/lib/login-limit';
import { checkAuthorize, issueCode, origin } from '@/lib/oauth';
import { checkPassword } from '@/lib/session';
import { getLoginRecord, setLoginRecord } from '@/lib/store';

/** Le code d'accès est redemandé à chaque connexion de Claude, avec la même limite d'essais que l'entrée de l'app. */
export async function POST(req: Request) {
  const form = await req.formData();
  const q = Object.fromEntries([...form.entries()].filter(([k, v]) => k !== 'password' && typeof v === 'string')) as Record<string, string>;
  const p = checkAuthorize(q);
  if (!p.ok) return NextResponse.json({ error: 'invalid_request', error_description: p.error }, { status: 400 });
  const back = (extra: Record<string, string>) => NextResponse.redirect(`${origin(req)}/oauth/authorize?${new URLSearchParams({ ...p.value, response_type: 'code', code_challenge_method: 'S256', ...extra })}`, 303);

  const now = Date.now(), id = clientId(req.headers);
  const rec = await getLoginRecord(id);
  const wait = lockedFor(rec, now);
  if (wait) return back({ error: 'locked', m: String(Math.ceil(wait / 60_000)) });
  if (!checkPassword(String(form.get('password') ?? ''))) {
    const { rec: next, left } = afterFail(rec, now);
    await setLoginRecord(id, next, Math.ceil(LOCK_MS / 1000) + 60);
    return back(left ? { error: '1', left: String(left) } : { error: 'locked', m: String(Math.ceil(LOCK_MS / 60_000)) });
  }
  if (rec) await setLoginRecord(id, null, 1);
  const to = new URL(p.value.redirect_uri);
  to.searchParams.set('code', await issueCode(p.value));
  if (p.value.state) to.searchParams.set('state', p.value.state);
  to.searchParams.set('iss', origin(req));
  return NextResponse.redirect(to, 303);
}
