/**
 * The typed HTTP client every screen goes through. Filled in Phase 2, alongside the
 * route handlers it calls.
 *
 * This file exists ahead of its contents on purpose: `tsc` fails a project with no
 * inputs at all (`TS18003`), so an empty workspace breaks the gate for everyone. A
 * `.gitkeep` does not satisfy it — TypeScript wants a `.ts` file.
 *
 * The explicit `export {}` makes this a module rather than a global script. Without it
 * the file has no top-level import or export, and TypeScript treats it as legacy global
 * scope, where every declaration is ambient.
 */

export {};
