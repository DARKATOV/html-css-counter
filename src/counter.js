/**
 * Pure counter logic: every action returns a new value or state, so it can
 * be tested without a browser.
 */

/** Applies a step, never going below zero unless negatives are allowed. */
export function step(value, delta, { allowNegative = false } = {}) {
  const next = value + delta
  return allowNegative ? next : Math.max(0, next)
}
