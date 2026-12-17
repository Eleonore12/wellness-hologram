import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Wellness Hologram',
    short_name: 'Hologram',
    description: 'L’impact quotidien de tes actions santé, sur un corps hologramme.',
    start_url: '/app',
    display: 'standalone',
    background_color: '#03080e',
    theme_color: '#03080e',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
