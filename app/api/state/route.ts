import { NextResponse } from 'next/server';
import { isSignedIn } from '@/lib/session';
import { loadState } from '@/lib/sync';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isSignedIn())) return NextResponse.json({ error: 'Non connecté.' }, { status: 401 });
  return NextResponse.json(await loadState(), { headers: { 'Cache-Control': 'no-store' } });
}
