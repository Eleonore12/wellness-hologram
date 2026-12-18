import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Identifiant du déploiement : l'app le compare au retour au premier plan pour se recharger après une mise à jour. */
export function GET() {
  const v = process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || 'dev';
  return NextResponse.json({ v }, { headers: { 'Cache-Control': 'no-store' } });
}
