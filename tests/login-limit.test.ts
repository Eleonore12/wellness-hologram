import { describe, expect, it } from 'vitest';
import { afterFail, clientId, LOCK_MS, lockedFor, WINDOW_MS } from '../lib/login-limit';

describe('login limit', () => {
  it('locks after 3 wrong codes', () => {
    let r = afterFail(null, 0); expect(r.left).toBe(2);
    r = afterFail(r.rec, 1000); expect(r.left).toBe(1);
    r = afterFail(r.rec, 2000); expect(r.left).toBe(0);
    expect(lockedFor(r.rec, 2000)).toBe(LOCK_MS);
    expect(lockedFor(r.rec, 2000 + LOCK_MS)).toBe(0);
  });
  it('forgets old failures after the window', () => {
    const a = afterFail(null, 0), b = afterFail(a.rec, 1);
    expect(afterFail(b.rec, WINDOW_MS + 5).left).toBe(2);
  });
  it('starts fresh after a lock expires', () => {
    let r = afterFail(null, 0); r = afterFail(r.rec, 1); r = afterFail(r.rec, 2);
    expect(afterFail(r.rec, 2 + LOCK_MS + 1).left).toBe(2);
  });
  it('hashes the first forwarded IP', () => {
    const h = new Headers({ 'x-forwarded-for': '1.2.3.4, 10.0.0.1' });
    expect(clientId(h)).toBe(clientId(new Headers({ 'x-forwarded-for': '1.2.3.4' })));
    expect(clientId(h)).not.toContain('1.2.3.4');
  });
});
