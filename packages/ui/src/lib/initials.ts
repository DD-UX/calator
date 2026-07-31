/**
 * Derive initials from a name: first letter of the first word + first letter
 * of the last word, uppercased.
 *
 * Single-word names return one letter. Empty/whitespace-only names return an
 * empty string (the caller must handle this gracefully — rendering a fallback
 * icon or styling the empty avatar).
 *
 * Examples:
 * - "Maya Santos" → "MS"
 * - "Maya" → "M"
 * - "  " → ""
 * - "" → ""
 */
export function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '';

  const words = trimmed.split(/\s+/);

  if (words.length === 1) {
    const first = words[0];
    return first && first[0] ? first[0].toUpperCase() : '';
  }

  const firstWord = words[0];
  const lastWord = words[words.length - 1];
  const firstLetter = firstWord?.[0];
  const lastLetter = lastWord?.[0];

  if (!firstLetter || !lastLetter) return '';

  return (firstLetter + lastLetter).toUpperCase();
}
