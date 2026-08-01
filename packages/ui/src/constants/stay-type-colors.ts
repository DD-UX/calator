/**
 * Stay-type color coding — decorative classification only, never interactive.
 *
 * This map keys by plain strings rather than importing `@calator/schemas/constants`
 * because `packages/ui` is domain-agnostic (AGENTS.md: no domain imports). The app
 * maps the domain enum onto these keys at the call site.
 *
 * Each type gets a foreground/background pair, both themes, validated at WCAG AA.
 * These classes reference the `--cal-type-*` tokens defined in `theme.css`.
 */
export const STAY_TYPE_COLOR = {
  hotel: 'bg-type-hotel-soft text-type-hotel border border-type-hotel/20',
  apartment: 'bg-type-apartment-soft text-type-apartment border border-type-apartment/20',
  cabin: 'bg-type-cabin-soft text-type-cabin border border-type-cabin/20',
  unique: 'bg-type-unique-soft text-type-unique border border-type-unique/20',
} as const;

export type StayTypeColorKeyType = keyof typeof STAY_TYPE_COLOR;
