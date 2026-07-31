/**
 * Shared disabled treatment for native and custom controls.
 *
 * Browsers still fire :hover on disabled elements, so every variant's hover must
 * be overridden. A disabled control collapses to muted surface + ink and reacts
 * to nothing — no hover, no press, no motion.
 *
 * Two constants for the two HTML patterns, kept in lockstep by a unit test so a
 * change to one that is not mirrored in the other fails CI.
 */

/**
 * DISABLED_NATIVE — for native controls with the :disabled pseudo-class.
 *
 * Use with: <button>, <input>, <textarea>, <select>, <fieldset>.
 */
export const DISABLED_NATIVE =
  'disabled:bg-surface-sunken disabled:text-ink-muted disabled:cursor-not-allowed disabled:shadow-none disabled:hover:bg-surface-sunken disabled:hover:text-ink-muted disabled:hover:scale-100';

/**
 * DISABLED_CUSTOM — for custom controls with [data-disabled].
 *
 * Use with: radix primitives, custom interactive divs, anything that cannot
 * carry the disabled attribute but needs the same visual treatment.
 */
export const DISABLED_CUSTOM =
  'data-[disabled]:bg-surface-sunken data-[disabled]:text-ink-muted data-[disabled]:cursor-not-allowed data-[disabled]:shadow-none data-[disabled]:hover:bg-surface-sunken data-[disabled]:hover:text-ink-muted data-[disabled]:hover:scale-100';
