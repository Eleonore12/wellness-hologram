import { NextResponse } from 'next/server';
import { garminKept, pullGarmin, typeCounts } from '@/lib/garmin';
import { isSignedIn } from '@/lib/session';
import { mergeSources } from '@/lib/sources/merge';
import { garminConfigured } from '@/lib/sources/garmin';
import * as store from '@/lib/store';

export const maxDuration = 30;

/** Vérifie la clé Garmin et lit 30 jours d'activités, sans rien écrire dans les journées. */
export async function POST() {
  if (!(await isSignedIn())) return NextResponse.json({ error: 'Non connecté.' }, { status: 401 });
  if (!garminConfigured()) return NextResponse.json({ ok: false, error: 'GARMIN_API_KEY n’est pas définie dans Vercel.' });
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const at = new Date().toISOString();
  try {
    const { acts, days } = await pullGarmin(iso(new Date(Date.now() - 30 * 86400000)), iso(new Date(Date.now() + 86400000)));
    const existing = await store.getDays();
    const oura = existing.filter(d => days.some(g => g.day === d.day)).map(d => ({ ...d, workouts: (d.workouts ?? []).filter(w => w.source === 'oura') }));
    const added = garminKept(mergeSources(oura, days));
    const types = typeCounts(days);
    await store.setGarminStatus({ ok: true, at, activities: acts.length, added, types });
    return NextResponse.json({ ok: true, activities: acts.length, added, types });
  } catch (e) {
    const error = (e as Error).message;
    await store.setGarminStatus({ ok: false, at, error });
    return NextResponse.json({ ok: false, error });
  }
}
