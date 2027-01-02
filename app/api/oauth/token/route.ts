import { NextResponse } from 'next/server';
import { exchangeCode, refreshTokens } from '@/lib/oauth';

const headers = { 'Cache-Control': 'no-store' };
export async function POST(req: Request) {
  const f = new URLSearchParams(await req.text());
  const g = f.get('grant_type');
  if (g !== 'authorization_code' && g !== 'refresh_token') return NextResponse.json({ error: 'unsupported_grant_type' }, { status: 400, headers });
  const t = g === 'refresh_token' ? await refreshTokens(f) : await exchangeCode(f);
  return t ? NextResponse.json(t, { headers }) : NextResponse.json({ error: 'invalid_grant' }, { status: 400, headers });
}
