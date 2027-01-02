import { NextResponse } from 'next/server';
import { origin, SCOPE } from '@/lib/oauth';

export const dynamic = 'force-dynamic';
export const GET = (req: Request) => {
  const o = origin(req);
  return NextResponse.json({
    issuer: o, authorization_endpoint: `${o}/oauth/authorize`, token_endpoint: `${o}/api/oauth/token`, registration_endpoint: `${o}/api/oauth/register`,
    response_types_supported: ['code'], grant_types_supported: ['authorization_code', 'refresh_token'], code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'], scopes_supported: [SCOPE], authorization_response_iss_parameter_supported: true,
  });
};
