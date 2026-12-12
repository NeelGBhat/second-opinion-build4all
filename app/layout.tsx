import type { Metadata, Viewport } from 'next';
import { Public_Sans } from 'next/font/google';
import { WorksheetProvider } from '@/lib/ui/store';
import { SiteHeader, SiteFooter } from '@/components/chrome';
import { MotionProvider } from '@/components/motion-provider';
import './globals.css';

// Self-hosted at build time by next/font: no request leaves the site at runtime (CSP font-src 'self').
// One family for words and numbers. Public Sans (U.S. Web Design System) is plain and institutional, with
// open forms at small sizes and true tabular lining figures, so money columns align without a monospace.
const sans = Public_Sans({ variable: '--font-public', subsets: ['latin', 'latin-ext'] });

export const metadata: Metadata = {
  title: 'Second Opinion: check a hospital bill line by line',
  description: 'Check an itemized outpatient hospital bill against dated public references, fix anything read wrong, and draft questions for the billing office. The sample bills are synthetic, and nothing you enter is sent.',
};
export const viewport: Viewport = { themeColor: '#ffffff', viewportFit: 'cover' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${sans.variable} antialiased`}>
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
