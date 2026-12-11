import type { Metadata, Viewport } from 'next';
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next, Besley } from 'next/font/google';
import { WorksheetProvider } from '@/lib/ui/store';
import { SiteHeader, SiteFooter } from '@/components/chrome';
import { MotionProvider } from '@/components/motion-provider';
import { PointerFX } from '@/components/fx';
import './globals.css';

// Self-hosted at build time by next/font: no request leaves the site at runtime (CSP font-src 'self').
// Atkinson Hyperlegible was drawn by the Braille Institute for low-vision readers: the people squinting at a
// bill at the kitchen table. Besley, a Clarendon, carries the headlines with the weight of an old printed form.
const sans = Atkinson_Hyperlegible_Next({ variable: '--font-atkinson', subsets: ['latin', 'latin-ext'] });
const mono = Atkinson_Hyperlegible_Mono({ variable: '--font-atkinson-mono', subsets: ['latin', 'latin-ext'] });
const display = Besley({ variable: '--font-besley', subsets: ['latin', 'latin-ext'], style: ['normal', 'italic'] });

export const metadata: Metadata = {
  title: 'Second Opinion: check a hospital bill line by line',
  description: 'Check an itemized outpatient hospital bill against dated public references, fix anything read wrong, and draft questions for the billing office. The sample bills are synthetic, and nothing you enter is sent.',
};
export const viewport: Viewport = { themeColor: '#f8f7f4', viewportFit: 'cover' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${display.variable} antialiased`}>
      <body className="min-h-dvh">
        <MotionProvider>
          <PointerFX />
          <WorksheetProvider>
            <div className="min-h-dvh flex flex-col">
              <SiteHeader />
              <main id="main" tabIndex={-1} className="flex-1 w-full focus:outline-none">{children}</main>
              <SiteFooter />
            </div>
          </WorksheetProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
