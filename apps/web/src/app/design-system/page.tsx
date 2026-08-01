import type { Metadata } from 'next';

/**
 * The design system, reachable by URL and by nothing else.
 *
 * WHY A ROUTE WRAPS A STATIC FOLDER THAT COULD ALMOST SERVE ITSELF. The build drops
 * Storybook at `public/storybook/`, and Next serves files out of `public/` verbatim —
 * but only files. It does no directory-index resolution, so `/storybook` is a 404 while
 * `/storybook/index.html` is a 200. Handing someone a URL with `index.html` in it is
 * handing them the implementation; this route owns a clean one and keeps the file layout
 * an internal detail.
 *
 * It also buys the things a bare static path cannot have: a typed entry in `typedRoutes`,
 * a title that joins the app's `%s · Călător` template, and the `noindex` below.
 *
 * DELIBERATELY OUTSIDE THE `(app)` GROUP. That layout supplies the header, the theme
 * toggle and the favourites count — chrome that would sit above a tool with its own
 * toolbar, its own theme switcher, and its own opinion about the full viewport.
 *
 * NOT LINKED FROM ANYWHERE IN THE APP, by request. `noindex` keeps crawlers off it too,
 * which is the honest reading of "hidden" — unlisted, not secured. Anyone who knows the
 * path can open it, and that is the intent: it is a portfolio surface for a reviewer, not
 * a private one. Nothing here reads data or accepts input, so there is nothing to guard.
 */
export const metadata: Metadata = {
  title: 'Design system',
  description: 'The Călător design system — tokens, primitives and motion, in both themes.',
  robots: { index: false, follow: false },
};

/**
 * `h-dvh`, not `h-screen`: on mobile Safari `100vh` is the viewport with the browser
 * chrome retracted, so the last centimetre of Storybook's own UI would sit permanently
 * under the address bar.
 */
export default function DesignSystemPage() {
  return (
    <iframe
      src="/storybook/index.html"
      title="Călător design system (Storybook)"
      className="h-dvh w-full border-0"
    />
  );
}
