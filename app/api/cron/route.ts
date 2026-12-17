import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { sync } from '@/lib/sync';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

/** Synchro du matin, appelée par le cron Vercel avec « Authorization: Bearer CRON_SECRET ». */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const got = Buffer.from(req.headers.get('authorization') ?? '');
  const want = Buffer.from(`Bearer ${secret ?? ''}`);
  if (!secret || secret.length < 16 || got.length !== want.length || !timingSafeEqual(got, want)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }
  const r = await sync();
  return NextResponse.json({ ok: r.ok, days: r.days });
}
