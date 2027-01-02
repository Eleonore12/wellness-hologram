import { NextResponse } from 'next/server';
import { origin, resourceUrl, SCOPE } from '@/lib/oauth';

export const dynamic = 'force-dynamic';
export const GET = (req: Request) => NextResponse.json({ resource: resourceUrl(req), authorization_servers: [origin(req)], scopes_supported: [SCOPE], bearer_methods_supported: ['header'], resource_name: 'Holo' });
