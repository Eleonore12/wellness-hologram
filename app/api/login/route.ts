import { NextResponse } from 'next/server';
import { afterFail, clientId, LOCK_MS, lockedFor } from '@/lib/login-limit';
import { checkPassword, startSession } from '@/lib/session';
import { getLoginRecord, setLoginRecord } from '@/lib/store';

const back = (req: Request, q: string) => NextResponse.redirect(new URL(`/login?${q}`, req.url), 303);

export async function POST(req: Request) {
  const now = Date.now();
  const id = clientId(req.headers);
  const rec = await getLoginRecord(id);
  const wait = lockedFor(rec, now);
  if (wait) return back(req, `error=locked&m=${Math.ceil(wait / 60_000)}`);

  const form = await req.formData();
  if (checkPassword(String(form.get('password') ?? ''))) {
    if (rec) await setLoginRecord(id, null, 1);
    await startSession();
    return NextResponse.redirect(new URL('/app', req.url), 303);
  }
  const { rec: next, left } = afterFail(rec, now);
  await setLoginRecord(id, next, Math.ceil(LOCK_MS / 1000) + 60);
  return back(req, left ? `error=1&left=${left}` : `error=locked&m=${Math.ceil(LOCK_MS / 60_000)}`);
}
