import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { applyPatch } from '../lib/manual';

const require = createRequire(import.meta.url);
const { pickMacros, kcalFromMacros, plausible, flattenWords } = require('../public/app/foodvisor.js');

const w = (text: string, x0: number, y0: number, x1: number, y1: number) => ({ text, bbox: { x0, y0, x1, y1 } });

describe('Foodvisor screenshot parsing', () => {
  it('takes the big number above each label, not the small goal', () => {
    const words = [
      w('702', 175, 340, 275, 395), w('Eaten', 177, 422, 273, 447), w('Today', 540, 1570, 700, 1620),
      w('35', 195, 765, 245, 805), w('/61', 185, 815, 235, 845), w('Fat', 195, 920, 250, 950),
      w('27', 440, 765, 490, 805), w('1100', 420, 815, 510, 845), w('Protein', 405, 920, 525, 950),
      w('66', 680, 765, 730, 805), w('205g', 660, 815, 750, 845), w('Carbs', 655, 920, 760, 950),
      w('15', 925, 765, 970, 805), w('127g', 905, 815, 985, 845), w('Fiber', 905, 920, 990, 950),
    ];
    expect(pickMacros(words)).toMatchObject({ fat: 35, prot: 27, carbs: 66, fib: 15, kcal: 702, day: 'today' });
  });
  it('reads French labels and yesterday', () => {
    const words = [w('48', 100, 100, 150, 140), w('Protéines', 80, 200, 190, 230), w('Hier', 10, 10, 60, 30)];
    expect(pickMacros(words)).toMatchObject({ prot: 48, day: 'yesterday' });
  });
  it('estimates calories and rejects implausible values', () => {
    expect(kcalFromMacros({ prot: 27, carbs: 66, fat: 35 })).toBe(687);
    expect(plausible('g', 1100)).toBe(false);
    expect(plausible('kcal', 1800)).toBe(true);
  });
  it('flattens Tesseract blocks', () => {
    const blocks = [{ paragraphs: [{ lines: [{ words: [{ text: 'Fat', bbox: { x0: 0, y0: 0, x1: 1, y1: 1 } }] }] }] }];
    expect(flattenWords(blocks)).toHaveLength(1);
  });
});

describe('Food totals validation', () => {
  it('accepts a plate and keeps its timestamp', () => {
    const r = applyPatch('2026-12-18', {}, { food: { kcal: 702.4, prot: 27, carbs: 66, fat: 35, fib: 15, src: 'capture', at: '2026-12-18T17:49:00.000Z' } });
    expect(r.ok && r.value.food).toMatchObject({ kcal: 702, fib: 15, src: 'capture', at: '2026-12-18T17:49:00.000Z' });
  });
  it('rejects bad values and allows clearing', () => {
    expect(applyPatch('2026-12-18', {}, { food: { kcal: 9000, prot: 1, carbs: 1, fat: 1, fib: 1 } }).ok).toBe(false);
    expect(applyPatch('2026-12-18', {}, { food: { kcal: 100, prot: -1, carbs: 1, fat: 1, fib: 1 } }).ok).toBe(false);
    const r = applyPatch('2026-12-18', {}, { food: null });
    expect(r.ok && r.value.food).toBeNull();
  });
});

describe('ring re-read', () => {
  it('keeps the page reading unless the ring adds digits or the page read nothing', async () => {
    const { mergeRead } = await import('../public/app/foodvisor.js');
    expect(mergeRead(19, 119)).toBe(119);
    expect(mergeRead(94, 24)).toBe(94);
    expect(mergeRead(undefined, 276)).toBe(276);
    expect(mergeRead(null, 32)).toBe(32);
    expect(mergeRead(61, NaN)).toBe(61);
  });
  it('finds the number inside the ring above the label', async () => {
    const { ringBox } = await import('../public/app/foodvisor.js');
    const b = ringBox({ x0: 196, y0: 1121, x1: 250, y1: 1146 });
    expect(b.y).toBeLessThan(969); expect(b.y + b.h).toBeGreaterThan(998); expect(b.y + b.h).toBeLessThan(1019);
    expect(b.x).toBeLessThan(196); expect(b.x + b.w).toBeGreaterThan(250);
  });
});
