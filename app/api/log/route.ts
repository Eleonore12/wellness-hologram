import { NextResponse } from 'next/server';
import { applyPatch } from '@/lib/manual';
import { isSignedIn } from '@/lib/session';
import { getManual, setManual } from '@/lib/store';

/** Enregistre ce que l'utilisatrice coche ou saisit pour une journée (checklist, cafés, sauna…). */
export async function POST(req: Request) {
  if (!(await isSignedIn())) return NextResponse.json({ error: 'Non connecté.' }, { status: 401 });
  const body = await req.json().catch(() => null);
  const day = String(body?.day ?? '');
  const all = await getManual();
  const r = applyPatch(day, all[day] ?? {}, body?.patch);
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
  all[day] = r.value;
  await setManual(all);
  return NextResponse.json({ ok: true, day: r.value });
}
