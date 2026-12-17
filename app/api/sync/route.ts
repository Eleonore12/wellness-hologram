import { NextResponse } from 'next/server';
import { isSignedIn } from '@/lib/session';
import { loadState, sync } from '@/lib/sync';

export const maxDuration = 60;

export async function POST() {
  if (!(await isSignedIn())) return NextResponse.json({ error: 'Non connecté.' }, { status: 401 });
  const result = await sync();
  return NextResponse.json({ ...result, state: await loadState() });
}
