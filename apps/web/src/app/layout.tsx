import type { Metadata } from 'next';
import type { PropsWithChildren } from 'react';
import { Fraunces } from 'next/font/google';

import './globals.css';

/**
 * `latin-ext` is not optional: the brand mark is "Călător", and `ă` (U+0103)
 * lives in Latin Extended-A. Dropping the subset would silently render a
 * fallback glyph for the one word the product is named after.
 */
const fraunces = Fraunces({
  subsets: ['latin', 'latin-ext'],
  axes: ['opsz'],
  display: 'swap',
  variable: '--cal-font-display',
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'),
  title: {
    default: 'Călător — boutique stays, classic by day, neon by night',
    template: '%s · Călător',
  },
  description:
    'Discover boutique hotels and unique stays, read what guests say, and book in a few clicks.',
};

export default function RootLayout({ children }: PropsWithChildren) {
  return (
    <html lang="en" data-theme="classic" suppressHydrationWarning>
      <body className={`${fraunces.variable} antialiased`}>{children}</body>
    </html>
  );
}
