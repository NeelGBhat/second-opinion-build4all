import type { Metadata, Viewport } from 'next';
import { Archivo, Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next, Shantell_Sans } from 'next/font/google';
import { Theme } from '@astryxdesign/core/theme';
import { WorksheetProvider } from '@/lib/ui/store';
import { SiteHeader, SiteFooter } from '@/components/chrome';
import { themes } from '@/astryx-themes';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import './globals.css';

// Self-hosted at build time by next/font: no request leaves the site at runtime (CSP font-src 'self').
const archivo = Archivo({ variable: '--font-archivo', subsets: ['latin', 'latin-ext'], axes: ['wdth'] });
const atkinson = Atkinson_Hyperlegible_Next({ variable: '--font-atkinson', subsets: ['latin', 'latin-ext'] });
const atkinsonMono = Atkinson_Hyperlegible_Mono({ variable: '--font-atkinson-mono', subsets: ['latin', 'latin-ext'] });
const shantell = Shantell_Sans({ variable: '--font-shantell', subsets: ['latin', 'latin-ext'], axes: ['INFM', 'BNCE'], display: 'swap' });

export const metadata: Metadata = {
  title: 'Second Opinion — check a hospital bill line by line',
  description: 'Read an itemized outpatient hospital bill, correct it, check it against dated public references, and draft questions for the billing office. Synthetic examples; nothing is sent.',
};
export const viewport: Viewport = { themeColor: '#e4e6e3' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${archivo.variable} ${atkinson.variable} ${atkinsonMono.variable} ${shantell.variable} antialiased`}>
      <body className="min-h-dvh">
        <Theme theme={themes.bill} mode="light">
          <WorksheetProvider>
            <div className="min-h-dvh flex flex-col">
              <SiteHeader />
              <main id="main" tabIndex={-1} className="flex-1 w-full mx-auto max-w-[84rem] px-3 sm:px-6 pb-16 pt-4 sm:pt-8 focus:outline-none">{children}</main>
              <SiteFooter />
            </div>
          </WorksheetProvider>
        </Theme>
      </body>
    </html>
  );
}
