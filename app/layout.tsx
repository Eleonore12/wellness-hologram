import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Wellness Hologram',
  description: 'L’impact quotidien de tes actions santé, sur un corps hologramme.',
  appleWebApp: { capable: true, title: 'Hologram', statusBarStyle: 'black-translucent' },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#03080e', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body style={{ margin: 0, background: '#03080e', color: '#e7f3fb', fontFamily: 'system-ui, sans-serif' }}>{children}</body>
    </html>
  );
}
