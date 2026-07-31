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

const APP_TITLE = 'Călător — boutique stays, classic by day, neon by night';
const APP_DESCRIPTION =
  'Discover boutique hotels and unique stays, read what guests say, and book in a few clicks.';

/**
 * `metadataBase` is what turns every relative asset path below into the absolute URL a
 * crawler needs — without it Next resolves `opengraph-image.jpg` against nothing and
 * warns at build time. It reads `NEXT_PUBLIC_APP_URL` so a preview deploy advertises
 * its own origin, and falls back to localhost so a clone with no env file still builds.
 *
 * The `openGraph` block repeats the title and description rather than inheriting them,
 * because Next only inherits the string forms — a `title` object with a `template` is
 * not something the OG serializer can flatten, so the default would silently be the
 * template itself. Stating them is the cheaper truth.
 *
 * There is no `images` key: `opengraph-image.jpg` sits beside this file and Next's file
 * convention wires it up, including the `width`/`height`/`type` tags that a hand-written
 * entry usually gets wrong, plus the alt text from `opengraph-image.alt.txt`.
 */
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'),
  title: {
    default: APP_TITLE,
    template: '%s · Călător',
  },
  description: APP_DESCRIPTION,
  applicationName: 'Călător',
  openGraph: {
    type: 'website',
    siteName: 'Călător',
    title: APP_TITLE,
    description: APP_DESCRIPTION,
    locale: 'en_IE',
  },
  twitter: {
    // `summary_large_image`, not `summary`: the preview is a 1200×630 split of both
    // themes, and the small card would crop it to a square thumbnail — throwing away
    // the one thing the image is there to say.
    card: 'summary_large_image',
    title: APP_TITLE,
    description: APP_DESCRIPTION,
  },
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
