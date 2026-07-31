import type { Metadata } from 'next';
import type { PropsWithChildren } from 'react';
import { Fraunces } from 'next/font/google';

import { Toaster } from '@calator/ui/components/Toast';

import { ThemeProvider } from '~/features/common/context/Theme.context.tsx';
import { getCurrentTheme } from '~/server/theme.helpers.ts';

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

/**
 * Async because the theme is resolved from the request's cookie, which is what lets
 * `data-theme` be correct in the very first byte of HTML. No pre-paint script, nothing
 * to suppress a hydration warning for, and the palette survives JavaScript being off.
 */
export default async function RootLayout({ children }: PropsWithChildren) {
  const theme = await getCurrentTheme();

  return (
    <html lang="en" data-theme={theme}>
      <body className={`${fraunces.variable} antialiased`}>
        <ThemeProvider initialTheme={theme}>
          {children}
          {/*
           * Mounted once, at the root, outside the page tree — a toast fired during a
           * navigation must outlive the screen that fired it, which it cannot do if the
           * region unmounts with the route.
           */}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
