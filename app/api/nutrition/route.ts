import { NextResponse } from 'next/server';
import { cleanMeal, MEAL_ID } from '@/lib/meals';
import { cleanTargets } from '@/lib/nutrition';
import { isSignedIn } from '@/lib/session';
import * as store from '@/lib/store';
import { nutritionState } from '@/lib/sync';

export const dynamic = 'force-dynamic';
const no = () => NextResponse.json({ error: 'Non connecté.' }, { status: 401 });
const json = (b: object) => NextResponse.json(b, { headers: { 'Cache-Control': 'no-store' } });

/** Repas, conseils, bilans et objectifs. Avec ?month=AAAA-MM : les repas et conseils d'un mois plus ancien. */
export async function GET(req: Request) {
  if (!(await isSignedIn())) return no();
  const m = new URL(req.url).searchParams.get('month');
  if (m === null) return json(await nutritionState());
  if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(m)) return NextResponse.json({ error: 'Mois invalide.' }, { status: 400 });
  const [meals, notes] = await Promise.all([store.getMealsMonth(`${m}-01`), store.getNotesMonth(`${m}-01`)]);
  return json({ month: m, meals, notes });
}

/** L'app garde la qualité écrite par Claude quand elle corrige ou reprend un repas. */
const fromApp = (q: any) => (q ? { ...Object.fromEntries(Object.entries(q.marks ?? {}).map(([k, v]: [string, any]) => [k, { level: v?.n, why: v?.why }])), summary: q.text, next_time: q.next } : undefined);

/** Depuis l'app : corriger ou remanger un repas ({ meal }), ou changer les objectifs ({ targets }). */
export async function POST(req: Request) {
  if (!(await isSignedIn())) return no();
  const b = await req.json().catch(() => null);
  if (b?.targets) {
    const r = cleanTargets(b.targets);
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
    await store.setTargets(r.value);
    return json({ ok: true, targets: r.value });
  }
  const m = b?.meal;
  if (!m || (m.id !== undefined && (typeof m.id !== 'string' || !MEAL_ID.test(m.id)))) return NextResponse.json({ error: 'Repas invalide.' }, { status: 400 });
  const old = m.id ? (await store.getMealsMonth(`${m.id.slice(0, 4)}-${m.id.slice(4, 6)}-01`)).find((x) => x.id === m.id) : undefined;
  if (m.id && !old) return NextResponse.json({ error: 'Ce repas n’existe plus.' }, { status: 404 });
  const r = cleanMeal({ date: old?.day ?? m.day, time: m.time, name: m.name, note: m.note, items: Array.isArray(m.items) ? m.items.map((i: any) => ({ name: i?.name, grams: i?.g, kcal: i?.kcal, protein_g: i?.prot, carbs_g: i?.carbs, fat_g: i?.fat, fiber_g: i?.fib, comment: i?.why, plants: i?.plants })) : [], quality: fromApp(m.quality) });
  if (!r.ok) return NextResponse.json({ error: 'Repas invalide.' }, { status: 400 });
  const meal = old ? { ...r.value, id: old.id } : r.value;
  await store.putMeal(meal);
  return json({ ok: true, meal });
}

export async function DELETE(req: Request) {
  if (!(await isSignedIn())) return no();
  const id = new URL(req.url).searchParams.get('id') ?? '';
  if (!MEAL_ID.test(id)) return NextResponse.json({ error: 'Repas invalide.' }, { status: 400 });
  await store.dropMeal(id);
  return json({ ok: true });
}
