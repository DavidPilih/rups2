import type { Metadata, Viewport } from 'next';
import '@meridiani/components/style.css';
import './globals.css';
import { gameText } from './gameText';
import { themeInitScript } from './themeScript';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Na telefonu se vsebina ne skrije za zarezo zaslona
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: gameText.metadata.title,
  description: gameText.metadata.description,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // data-theme nastavi skripta pred izrisom, zato se lahko razlikuje od strežniškega HTML
    <html lang="sl" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#4568d4" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
