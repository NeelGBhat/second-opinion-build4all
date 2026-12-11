import type { Metadata, Viewport } from 'next';
import { Public_Sans, Source_Serif_4 } from 'next/font/google';
import { WorksheetProvider } from '@/lib/ui/store';
import { SiteHeader, SiteFooter } from '@/components/chrome';
import './globals.css';

const sans = Public_Sans({ variable: '--font-public-sans', subsets: ['latin', 'latin-ext'] });
const serif = Source_Serif_4({ variable: '--font-source-serif', subsets: ['latin', 'latin-ext'] });

export const metadata: Metadata = {
  title: 'Second Opinion — check a hospital bill line by line',
  description: 'Read an itemized outpatient hospital bill, correct it, check it against dated public references, and draft questions for the billing office. Synthetic examples; nothing is sent.',
};
export const viewport: Viewport = { themeColor: '#f5f6f4' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} antialiased`}>
      <body className="min-h-dvh flex flex-col">
        <WorksheetProvider>
          <SiteHeader />
          <main id="main" tabIndex={-1} className="flex-1 w-full mx-auto max-w-[88rem] px-4 sm:px-6 pb-16 pt-6 focus:outline-none">{children}</main>
          <SiteFooter />
        </WorksheetProvider>
      </body>
    </html>
  );
}
