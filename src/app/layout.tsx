import type { Metadata, Viewport } from 'next';
import { loadWorks } from '@/shared/content';
import './globals.css';

const content = loadWorks();
const title = `${content.title} | ${content.subtitle}`;
const description = `A walkable museum of ${content.title}: ${content.subtitle.toLowerCase()}. Walk the room, open a board, and view it in full on Pinterest.`;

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
