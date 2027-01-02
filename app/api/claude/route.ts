import { NextResponse } from 'next/server';
import { isSignedIn } from '@/lib/session';
import { bumpClaudeGen, setClaudeStatus } from '@/lib/store';

/** Déconnecte Claude : tous ses jetons cessent de marcher tout de suite. Les repas restent. */
export async function DELETE() {
  if (!(await isSignedIn())) return NextResponse.json({ error: 'Non connecté.' }, { status: 401 });
  await bumpClaudeGen();
  await setClaudeStatus(null);
  return NextResponse.json({ ok: true });
}
