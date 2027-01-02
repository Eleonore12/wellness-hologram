import { NextResponse } from 'next/server';
import { CLIENT, REDIRECTS, SCOPE } from '@/lib/oauth';

/** Enregistrement du client. Rien n'est stocké : un seul client existe, et ses adresses de retour sont fixées dans le code. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const uris: unknown = b?.redirect_uris;
  if (!Array.isArray(uris) || !uris.length || !uris.every((u) => REDIRECTS.includes(u))) return NextResponse.json({ error: 'invalid_redirect_uri', error_description: 'Only Claude can connect to this app.' }, { status: 400 });
  return NextResponse.json({ client_id: CLIENT, client_id_issued_at: Math.floor(Date.now() / 1000), client_name: 'Claude', redirect_uris: uris, grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none', scope: SCOPE }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
}
