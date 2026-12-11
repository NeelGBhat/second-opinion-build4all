import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono, Instrument_Serif } from 'next/font/google';
import { WorksheetProvider } from '@/lib/ui/store';
import { SiteHeader, SiteFooter } from '@/components/chrome';
import { MotionProvider } from '@/components/motion-provider';
import './globals.css';

// Self-hosted at build time by next/font: no request leaves the site at runtime (CSP font-src 'self').
const geist = Geist({ variable: '--font-geist', subsets: ['latin', 'latin-ext'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin', 'latin-ext'] });
const instrument = Instrument_Serif({ variable: '--font-instrument', subsets: ['latin', 'latin-ext'], weight: '400', style: ['normal', 'italic'] });

export const metadata: Metadata = {
  title: 'Second Opinion — understand every line of a hospital bill',
  description: 'Read an itemized outpatient hospital bill, correct it, check it against dated public references, and draft questions for the billing office. Synthetic examples; nothing is sent.',
};
export const viewport: Viewport = { themeColor: '#f8f7f4', viewportFit: 'cover' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${instrument.variable} antialiased`}>
      <body className="min-h-dvh">
        <MotionProvider>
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
