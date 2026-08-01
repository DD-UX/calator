/**
 * The gallery's index arithmetic, in one place.
 *
 * The wrap-around used to be written twice — once in the arrow-button handlers and once,
 * character for character, in the keyboard listener. Two copies of the same modulo is one
 * copy waiting to disagree with the other, and the version a visitor hit depended on
 * whether they had reached for the mouse or the keyboard.
 */

/**
 * Move `step` places through `total` items, wrapping at both ends.
 *
 * `%` alone is not enough: JavaScript's remainder keeps the sign of the dividend, so
 * `-1 % 5` is `-1` and stepping back from the first image would index nothing. Adding
 * `total` before the second modulo is what turns a remainder into a rotation.
 */
export function stepIndex(current: number, step: number, total: number): number {
  if (total <= 0) return 0;

  return (((current + step) % total) + total) % total;
}

/**
 * The images either side of the current one.
 *
 * A carousel's next frame is requested at the exact moment somebody wants to see it, which
 * is the worst possible moment to start downloading it — the screen goes empty and the
 * arrow feels broken. Fetching the neighbours in advance means the common case (one step
 * either way) is already in the browser's cache when the click lands.
 *
 * Deduplicated, because a two-image gallery has the same picture on both sides and a
 * one-image gallery is its own neighbour — neither is worth requesting twice.
 */
export function neighbourImages(images: readonly string[], index: number): string[] {
  if (images.length < 2) return [];

  const around = [
    images[stepIndex(index, 1, images.length)],
    images[stepIndex(index, -1, images.length)],
  ].filter((image): image is string => Boolean(image) && image !== images[index]);

  return [...new Set(around)];
}
