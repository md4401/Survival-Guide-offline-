import { describe, it, expect } from 'vitest';
import { premiumUnlocked } from '../src/lib/access';
import type { License } from '../src/interfaces/license';

const lic = (exp: number): License => ({ sub: 'x', plan: 'premium', issued: 0, expires: exp, graceDays: 30, devices: 1, sig: '' });
describe('premium gate', () => {
  it('Developer mode unlocks Premium features for testing', () => expect(premiumUnlocked({ dev: true }, null)).toBe(true));
  it('everything is free for everyone', () => {
    expect(premiumUnlocked({ dev: false }, null)).toBe(true);
    expect(premiumUnlocked({ dev: false }, lic(9e9), 1000)).toBe(true);
  });
});
