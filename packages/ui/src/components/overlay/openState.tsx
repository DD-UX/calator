'use client';

import type { PropsWithChildren } from 'react';
import { createContext, useContext, useState } from 'react';

/**
 * Shared open-state plumbing for the Radix overlays that animate with Motion
 * (Dialog, Sheet).
 *
 * WHY THIS EXISTS — the bug it prevents:
 *
 * `AnimatePresence` animates a child OUT when that child stops being rendered.
 * It has no other trigger. Radix's `forceMount` does the opposite: it keeps the
 * portal mounted forever so that CSS can animate `data-state="closed"`. Wiring
 * the two together naively —
 *
 *     <AnimatePresence>
 *       <Portal forceMount>…</Portal>   // ← always present, never "exits"
 *     </AnimatePresence>
 *
 * — produces a component that compiles, type-checks, passes every test written
 * against `defaultOpen`, and is still broken: the exit animation can never run,
 * and a closed modal leaves its content AND its `fixed inset-0 z-50` overlay in
 * the document, swallowing every click on the page behind it.
 *
 * The correct shape is `forceMount` on the Radix parts (so Radix stops owning
 * mount timing) with the whole subtree gated on `open` inside `AnimatePresence`
 * (so Motion owns it instead). That requires the CONTENT to know `open` — and
 * Radix deliberately does not publish its root context. So the root tracks open
 * itself and republishes it here.
 *
 * The consequence is that our root always renders Radix's root as CONTROLLED,
 * even when the caller used `defaultOpen`. That is the point: one value, read by
 * both Radix and Motion, can't drift.
 */

export interface OverlayOpenProps {
  /** Controlled open state. When provided, the caller owns the value. */
  open?: boolean;
  /** Initial open state for the uncontrolled case. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const OverlayOpenContext = createContext(false);

/**
 * Read the open state published by the nearest overlay root.
 *
 * Defaults to `false` with no provider: a content part rendered outside its root
 * is a mistake, and rendering nothing is the safe reading of it — the loud
 * alternative would be a modal that appears with no way to dismiss it.
 */
export function useOverlayOpen(): boolean {
  return useContext(OverlayOpenContext);
}

export interface OverlayOpenState {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Resolve controlled/uncontrolled open state into the single value both Radix
 * and `AnimatePresence` read.
 */
export function useOverlayOpenState({
  open,
  defaultOpen = false,
  onOpenChange,
}: OverlayOpenProps): OverlayOpenState {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const isControlled = open !== undefined;

  function handleOpenChange(next: boolean) {
    if (!isControlled) {
      setUncontrolledOpen(next);
    }
    onOpenChange?.(next);
  }

  return { open: isControlled ? open : uncontrolledOpen, onOpenChange: handleOpenChange };
}

export interface OverlayOpenProviderProps extends PropsWithChildren {
  open: boolean;
}

export function OverlayOpenProvider({ open, children }: OverlayOpenProviderProps) {
  return <OverlayOpenContext value={open}>{children}</OverlayOpenContext>;
}
