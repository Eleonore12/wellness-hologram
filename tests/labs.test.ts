import { describe, expect, it } from 'vitest';
import { cleanPanel, flag, upsertPanel } from '../lib/labs';

describe('blood panels', () => {
  const ok = { date: '2026-12-18', lab: ' Labo X ', r: { hdl: { v: 0.48, lo: 0.5 }, alat: { v: 18, hi: 35 }, tsh: { v: 2.1, lo: 0.4, hi: 4 } } };
  it('keeps values and the lab bounds as typed', () => {
    const r = cleanPanel(ok, '2026-12-25');
    expect(r.ok && r.value).toEqual({ date: '2026-12-18', lab: 'Labo X', r: { hdl: { v: 0.48, lo: 0.5 }, alat: { v: 18, hi: 35 }, tsh: { v: 2.1, lo: 0.4, hi: 4 } } });
  });
  it('refuses a future date, an empty panel, a bad value and inverted bounds', () => {
    expect(cleanPanel({ ...ok, date: '2027-01-01' }, '2026-12-25').ok).toBe(false);
    expect(cleanPanel({ date: '2026-12-18', r: {} }, '2026-12-25').ok).toBe(false);
    expect(cleanPanel({ date: '2026-12-18', r: { hdl: { v: 'x' } } }, '2026-12-25').ok).toBe(false);
    expect(cleanPanel({ date: '2026-12-18', r: { tsh: { v: 2, lo: 4, hi: 0.4 } } }, '2026-12-25').ok).toBe(false);
  });
  it('flags against the bounds, bounds included', () => {
    expect(flag({ v: 0.48, lo: 0.5 })).toBe('low');
    expect(flag({ v: 0.5, lo: 0.5 })).toBe('ok');
    expect(flag({ v: 36, hi: 35 })).toBe('high');
    expect(flag({ v: 12 })).toBe('ok');
  });
  it('replaces the panel of the same date and keeps them in order', () => {
    const a = { date: '2026-06-10', r: { tsh: { v: 2 } } }, b = { date: '2026-12-18', r: { tsh: { v: 2.1 } } }, b2 = { date: '2026-12-18', r: { tsh: { v: 2.3 } } };
    expect(upsertPanel([b, a], b2).map((p) => [p.date, p.r.tsh.v])).toEqual([['2026-06-10', 2], ['2026-12-18', 2.3]]);
  });
});
