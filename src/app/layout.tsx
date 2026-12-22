import type { Metadata, Viewport } from 'next';
import './globals.css';

const title = 'Hania Tarek | Selected catalogs';
const description =
  'A walkable museum of fashion catalogs by designer Hania Tarek. Walk the room, open a catalog, and view it in full on Pinterest.';

export const metadata: Metadata = {
  title,
  description,
  robots: { index: false, follow: false },
  openGraph: { title, description, type: 'website' },
  twitter: { card: 'summary', title, description },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#dddcd8' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
