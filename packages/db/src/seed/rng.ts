/**
 * A seeded PRNG, so the seed produces byte-identical data on every run.
 *
 * mulberry32 — 32-bit state, one multiply-xor round. It is not cryptographic and does
 * not need to be; it needs to be *reproducible*, and its whole definition is visible
 * here, which is more than can be said for a dependency whose word lists change
 * between minor versions.
 *
 * See `docs/decisions.md` — "Deviation logged: no faker in the seed".
 */
export function createRng(seed: number) {
  let state = seed >>> 0;

  function next(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Integer in `[min, max]`, both inclusive. */
  function int(min: number, max: number): number {
    return min + Math.floor(next() * (max - min + 1));
  }

  /**
   * One element of a non-empty array. Takes `readonly [T, ...T[]]` so "what if it's
   * empty" is answered by the type system rather than by a runtime check nobody
   * remembers to write.
   */
  function pick<T>(items: readonly [T, ...T[]]): T {
    return items[int(0, items.length - 1)] as T;
  }

  /** `count` distinct elements, order preserved. Fewer if the source is smaller. */
  function sample<T>(items: readonly T[], count: number): T[] {
    const pool = [...items];
    const taken: T[] = [];
    const wanted = Math.min(count, pool.length);

    for (let i = 0; i < wanted; i += 1) {
      const [removed] = pool.splice(int(0, pool.length - 1), 1);
      if (removed !== undefined) taken.push(removed);
    }

    return taken;
  }

  /** True with probability `p`. */
  function chance(p: number): boolean {
    return next() < p;
  }

  return { next, int, pick, sample, chance };
}

export type RngType = ReturnType<typeof createRng>;
