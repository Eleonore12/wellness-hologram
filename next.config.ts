import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    return [{ source: '/app', destination: '/app/index.html' }];
  },
  async headers() {
    return [{ source: '/app/:path*', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'X-Robots-Tag', value: 'noindex' }] }];
  },
};

export default nextConfig;
