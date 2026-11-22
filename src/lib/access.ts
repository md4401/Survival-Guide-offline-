import type { License } from '../interfaces/license';

/** Everything in the app is free (DECISIONS #78): this always returns true. Kept as a single switch in case a paid tier is ever reintroduced; vital features never depend on it. */
export function premiumUnlocked(_o: { dev: boolean }, _lic: License | null, _nowSec = Date.now() / 1000): boolean {
  return true;
}
