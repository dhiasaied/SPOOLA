import { describe, expect, it } from 'vitest';
import { Ctx, FormationId, FORMATIONS, POINTS, pose, rackSlots, spoolFrame, STRANDS, turn } from '../src/app/strands/formations';

const SCREENS = { desktop: { W: 8, area: { x0: 1.5, x1: 8, y0: -5, y1: 5 } }, phone: { W: 2.3, area: { x0: -2.3, x1: 2.3, y0: 1.8, y1: 5 } } };
const ctx = (screen: keyof typeof SCREENS, over: Partial<Ctx> = {}): Ctx => ({ t: 3, H: 5, p: 0.5, live: 5, pick: 2, ...SCREENS[screen], ...over });

describe.each(Object.keys(FORMATIONS) as FormationId[])('formation %s', (id) => {
  it.each(['desktop', 'phone'] as const)('is finite, continuous and has unit normals on %s', (screen) => {
    for (const p of [0, 0.5, 1]) for (let k = 0; k < STRANDS; k++) {
      const o = pose();
      FORMATIONS[id](o, k, ctx(screen, { p }));
      expect(o.width).toBeGreaterThan(0);
      expect([...o.p, ...o.n].every(Number.isFinite)).toBe(true);
      for (let i = 0; i < POINTS; i++) {
        expect(Math.hypot(o.n[i * 3], o.n[i * 3 + 1], o.n[i * 3 + 2])).toBeCloseTo(1, 4);
        if (i) expect(Math.hypot(o.p[i * 3] - o.p[i * 3 - 3], o.p[i * 3 + 1] - o.p[i * 3 - 2], o.p[i * 3 + 2] - o.p[i * 3 - 1])).toBeLessThan(2.5);
      }
    }
  });
});

describe('shapes', () => {
  it('weaves over and under, alternating, without cutting through', () => {
    const c = ctx('desktop', { p: 1, t: 0 }), ribbon = (k: number) => { const o = pose(); FORMATIONS.weave(o, k, c); return o; };
    // Height of ribbon b above ribbon a where they cross, measured along the cloth's normal.
    const above = (a: ReturnType<typeof pose>, b: ReturnType<typeof pose>) => {
      let best = 9, h = 0;
      for (let i = 0; i < POINTS; i++) for (let j = 0; j < POINTS; j++) {
        const d = [0, 1, 2].map((x) => b.p[j * 3 + x] - a.p[i * 3 + x]), up = d.reduce((s, v, x) => s + v * a.n[i * 3 + x], 0), flat = Math.hypot(...d) ** 2 - up ** 2;
        if (flat < best) { best = flat; h = up; }
      }
      return h;
    };
    for (let row = 0; row < 6; row++) for (let col = 0; col < 6; col++) {
      const a = ribbon(row * 2), h = above(a, ribbon(col * 2 + 1));
      expect(Math.abs(h)).toBeGreaterThan(0.045 * a.width); // Thicker than the tape.
      expect(Math.sign(h)).toBe((row + col) % 2 ? 1 : -1);
    }
  });
  it('shows one ribbon per reply and parks the others above the screen', () => {
    for (let k = 0; k < STRANDS; k++) {
      const o = pose(); FORMATIONS.spoola(o, k, ctx('desktop'));
      const low = Math.min(...Array.from({ length: POINTS }, (_, i) => o.p[i * 3 + 1]));
      if (k < 5) expect(low).toBeLessThan(5); else expect(low).toBeGreaterThan(5);
    }
  });
  it('fills the spool with progress, inside its flanges', () => {
    expect(spoolFrame(ctx('desktop', { p: 0 })).r).toBeLessThan(spoolFrame(ctx('desktop', { p: 1 })).r);
    expect(spoolFrame(ctx('desktop', { p: 1 })).r).toBeLessThan(2.08);
  });
  it('keeps the shelf inside the free area', () => {
    for (const screen of ['desktop', 'phone'] as const) for (const s of rackSlots(ctx(screen))) {
      const a = SCREENS[screen].area;
      expect(s.x).toBeGreaterThan(a.x0); expect(s.x).toBeLessThan(a.x1); expect(s.y).toBeGreaterThan(a.y0); expect(s.y).toBeLessThan(a.y1);
    }
  });
  it('turns points without changing their length', () => { expect(Math.hypot(...turn([1, 2, 3], 0.4, -0.5))).toBeCloseTo(Math.hypot(1, 2, 3)); });
});
