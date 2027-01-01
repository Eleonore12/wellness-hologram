import { NextResponse } from 'next/server';
import { isSignedIn } from '@/lib/session';
import { applySportPatch } from '@/lib/sport';
import { getSport, setSport } from '@/lib/store';

const today = () => new Date(Date.now() + 14 * 3600 * 1000).toISOString().slice(0, 10);

/** Enregistre une séance de sport (ajout ou modification), un label ou les muscles d'un exercice. */
export async function POST(req: Request) {
  if (!(await isSignedIn())) return NextResponse.json({ error: 'Non connecté.' }, { status: 401 });
  const body = await req.json().catch(() => null);
  const r = applySportPatch(await getSport(), body, today());
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
  await setSport(r.value);
  return NextResponse.json({ ok: true, sport: r.value });
}

/** Supprime une séance. */
export async function DELETE(req: Request) {
  if (!(await isSignedIn())) return NextResponse.json({ error: 'Non connecté.' }, { status: 401 });
  const id = new URL(req.url).searchParams.get('id') ?? '';
  const cur = await getSport();
  const sport = { ...cur, sessions: cur.sessions.filter((s) => s.id !== id) };
  await setSport(sport);
  return NextResponse.json({ ok: true, sport });
}
