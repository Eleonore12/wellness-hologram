import { NextResponse } from 'next/server';
import { handle } from '@/lib/mcp';
import { checkBearer, origin } from '@/lib/oauth';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;
const MAX = 200_000;

/** Point d'entrée du connecteur Claude. Sans jeton valable, la réponse 401 indique où se connecter. */
export async function POST(req: Request) {
  if (!(await checkBearer(req))) return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: { 'WWW-Authenticate': `Bearer resource_metadata="${origin(req)}/.well-known/oauth-protected-resource/api/mcp", scope="nutrition"`, 'Cache-Control': 'no-store' } });
  const raw = await req.text();
  let body: unknown;
  try { if (raw.length > MAX) throw 0; body = JSON.parse(raw); } catch { return NextResponse.json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, { status: 400 }); }
  const res = await handle(body);
  return res ? NextResponse.json(res, { headers: { 'Cache-Control': 'no-store' } }) : new Response(null, { status: 202 });
}
const no = () => new Response(null, { status: 405, headers: { Allow: 'POST' } });
export const GET = no;
export const DELETE = no;
