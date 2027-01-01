import { NextResponse } from 'next/server';
import { cleanPanel, cleanPlan, upsertPanel } from '@/lib/labs';
import { isSignedIn } from '@/lib/session';
import { getLabs, setLabPlan, setLabs } from '@/lib/store';

const today = () => new Date(Date.now() + 14 * 3600 * 1000).toISOString().slice(0, 10);

/** Enregistre un bilan sanguin (ajout, ou remplacement du bilan de la même date). */
export async function POST(req: Request) {
  if (!(await isSignedIn())) return NextResponse.json({ error: 'Non connecté.' }, { status: 401 });
  const body = await req.json().catch(() => null);
  // Suivi des habitudes : un plan, ou null pour l'arrêter.
  if (body && 'plan' in body) {
    const q = body.plan === null ? { ok: true as const, value: null } : cleanPlan(body.plan);
    if (!q.ok) return NextResponse.json({ error: q.error }, { status: 400 });
    await setLabPlan(q.value);
    return NextResponse.json({ ok: true, plan: q.value });
  }
  const r = cleanPanel(body?.panel, today());
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
  const labs = upsertPanel(await getLabs(), r.value);
  await setLabs(labs);
  return NextResponse.json({ ok: true, labs });
}

/** Supprime le bilan d'une date. */
export async function DELETE(req: Request) {
  if (!(await isSignedIn())) return NextResponse.json({ error: 'Non connecté.' }, { status: 401 });
  const date = new URL(req.url).searchParams.get('date') ?? '';
  const labs = (await getLabs()).filter((p) => p.date !== date);
  await setLabs(labs);
  return NextResponse.json({ ok: true, labs });
}
