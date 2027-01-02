import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    return [
      { source: '/app', destination: '/app/index.html' },
      // Découverte de la connexion par Claude (RFC 9728 et 8414).
      { source: '/.well-known/oauth-protected-resource', destination: '/api/oauth/resource' },
      { source: '/.well-known/oauth-protected-resource/api/mcp', destination: '/api/oauth/resource' },
      { source: '/.well-known/oauth-authorization-server', destination: '/api/oauth/metadata' },
    ];
  },
  async headers() {
    return [{ source: '/app/:path*', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'X-Robots-Tag', value: 'noindex' }] },
      { source: '/oauth/:path*', headers: [{ key: 'X-Frame-Options', value: 'DENY' }, { key: 'Referrer-Policy', value: 'no-referrer' }, { key: 'Cache-Control', value: 'no-store' }] }];
  },
};

export default nextConfig;
