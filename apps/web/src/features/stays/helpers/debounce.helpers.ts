/**
 * Creates a debounced function that delays invoking `fn` until after `delay` ms have
 * elapsed since the last time the debounced function was invoked.
 *
 * Returns a function that accepts the same arguments as `fn` and a `cancel()` method to
 * cancel any pending invocation.
 *
 * Why this lives here rather than in a shared util: the repo's "utilities you can write
 * in 5 lines" rule. A debounce is 8 lines here and is only used in one place (text
 * search). If a second use appears, move it then.
 */
export function debounce<TArgs extends unknown[]>(
  fn: (...args: TArgs) => void,
  delay: number,
): {
  (...args: TArgs): void;
  cancel: () => void;
} {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  function debounced(...args: TArgs) {
    if (timeoutId !== null) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  }

  debounced.cancel = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  };

  return debounced;
}
