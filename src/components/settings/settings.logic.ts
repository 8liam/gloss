import { ACTION_IDS, type ActionId } from '../../lib/contracts';

/**
 * Bind `action` to `code`. If another action already uses that code, the two
 * swap, so no key is ever bound twice. Pure.
 */
export function rebind<T extends Record<ActionId, string>>(binds: T, action: ActionId, code: string): Record<ActionId, string> {
  const next: Record<ActionId, string> = { ...binds };
  const previous = next[action];
  for (const key of ACTION_IDS) {
    if (key !== action && next[key] === code) next[key] = previous;
  }
  next[action] = code;
  return next;
}

/** Format a locked physics value for display. */
export function formatLockedValue(value: unknown): string {
  if (typeof value === 'boolean') return value ? 'On' : 'Off';
  if (typeof value === 'number') return Number.isInteger(value) ? String(value) : value.toFixed(2);
  return String(value);
}
