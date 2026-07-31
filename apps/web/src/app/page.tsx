/**
 * Placeholder shell. The real welcome gate (brand mark, Maya's avatar,
 * "Continue as Maya Santos") replaces this once the UI kit lands.
 */
export default function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-8 text-center">
      <h1 lang="ro" className="font-[family-name:var(--cal-font-display)] text-5xl">
        Călător
      </h1>
      <p className="text-sm tracking-wide uppercase opacity-70">Classic by day, neon by night.</p>
    </main>
  );
}
