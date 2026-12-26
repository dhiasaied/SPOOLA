import { clamp, hash, lerp, ramp, smooth, TAU } from './math';

/** Control points per ribbon. */
export const POINTS = 64;
/** Ribbons in the scene. Ribbon 0 is the lead: it carries the visitor's own words. */
export const STRANDS = 12;

export interface Rect { x0: number; x1: number; y0: number; y1: number }

/** What a formation needs to know. Lengths are world units; the screen is 2W by 2H. */
export interface Ctx {
  t: number; W: number; H: number;
  /** The part of the screen that the page leaves free for the ribbons. */
  area: Rect;
  /** Progress through the current chapter, 0 to 1. */
  p: number;
  /** How many ribbons carry something to read. */
  live: number;
  /** Index of the chosen spool on the shelf. */
  pick: number;
}

/** The rest shape of one ribbon: a path, the direction its face looks, and how it is dressed. */
export interface Pose {
  p: Float32Array; n: Float32Array;
  width: number;
  /** Speed of the text along the ribbon. */
  flow: number;
  /** 0 is black tape with white ink, 1 is the owner's dye. */
  tint: number;
  /** Where the text starts, in ribbon widths, when it should hold still to be read. NaN lets it flow. */
  anchor: number;
  /** Length that can be seen, in ribbon widths. Longer texts show their end. 0 always shows the start. */
  room: number;
}
export const pose = (): Pose => ({ p: new Float32Array(POINTS * 3), n: new Float32Array(POINTS * 3), width: 1, flow: 0, tint: 0, anchor: NaN, room: 0 });

export type FormationId = 'drape' | 'line' | 'spool' | 'braid' | 'weave' | 'rack' | 'wall' | 'spoola' | 'draft';
export type Formation = (out: Pose, strand: number, c: Ctx) => void;

const set = (o: Pose, i: number, x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
  const k = i * 3, l = Math.hypot(nx, ny, nz) || 1;
  o.p[k] = x; o.p[k + 1] = y; o.p[k + 2] = z;
  o.n[k] = nx / l; o.n[k + 1] = ny / l; o.n[k + 2] = nz / l;
};
const dress = (o: Pose, width: number, flow: number, tint: number) => { o.width = width; o.flow = flow; o.tint = tint; o.anchor = NaN; o.room = 0; };
const Q = (i: number) => i / (POINTS - 1);

/** Turns a point around the vertical axis, then around the horizontal one. */
export function turn(v: [number, number, number], rx: number, ry: number): [number, number, number] {
  const x = v[0] * Math.cos(ry) + v[2] * Math.sin(ry), z = v[2] * Math.cos(ry) - v[0] * Math.sin(ry);
  return [x, v[1] * Math.cos(rx) - z * Math.sin(rx), v[1] * Math.sin(rx) + z * Math.cos(rx)];
}

interface Coil { x0: number; x1: number; y: number; rx: number; ry: number; loops: number; z: number; phase: number; sway: number }

/** A tape that travels sideways while it curls: the loops hang and cross over themselves. */
function coil(o: Pose, c: Coil, t: number): void {
  for (let i = 0; i < POINTS; i++) {
    const q = Q(i), a = q * TAU * c.loops + c.phase, s = Math.sin(t * 0.5 + q * 5 + c.phase) * c.sway;
    set(o, i,
      lerp(c.x0, c.x1, q) - Math.sin(a) * c.rx + s * 0.5,
      c.y - Math.cos(a) * c.ry + s,
      c.z + Math.sin(a) * 0.42 + s * 0.6,
      Math.sin(a + 0.6) * 0.42, Math.cos(a * 0.5 + t * 0.35 + c.phase) * 0.3, 1);
  }
}

/** Parks a ribbon above the screen, ready to drop back in. */
function away(o: Pose, k: number, c: Ctx): void {
  const x = lerp(-0.9, 0.9, hash(k + 3)) * c.W;
  coil(o, { x0: x - 3, x1: x + 3, y: c.H * 2 + 2 + hash(k) * 2, rx: 1.4, ry: 1.2, loops: 1.5, z: -hash(k + 9) * 2, phase: k, sway: 0 }, 0);
  dress(o, 0.9, 0.2, 0);
}

/** Welcome: loops of tape hang from the top edge, and the lead runs along the bottom. */
const drape: Formation = (o, k, c) => {
  const { W, H, t } = c, s = clamp(W / 8, 0.62, 1.1), n = (loops: number) => Math.max(1.25, (loops * W) / 8);
  if (k === 0) {
    const y = -H * 0.7, at = 0.7, r = 1.15 * s, span = W * 1.35 + 1;
    for (let i = 0; i < POINTS; i++) {
      const q = Q(i), a = TAU * smooth((q - at + 0.13) / 0.26), w = Math.sin(q * 5.2 + t * 0.55) * 0.32;
      set(o, i, lerp(-span, span, q) + Math.sin(a) * r, y + w + (1 - Math.cos(a)) * r * 0.95, 1 + Math.sin(a) * 0.5 + Math.sin(q * 7 - t * 0.4) * 0.3,
        Math.sin(a) * 0.3, Math.sin(q * 9 + t * 0.6) * 0.42, 1);
    }
    return dress(o, 1.12 * s, 0.55, 1);
  }
  const rows: Record<number, () => Coil> = {
    1: () => ({ x0: -W * 1.35, x1: W * 1.3, y: H * 0.98, rx: 1.95 * s, ry: 1.45 * s, loops: n(3), z: 0.5, phase: 0.5, sway: 0.07 }),
    2: () => ({ x0: W * 1.4, x1: -W * 1.35, y: H * 1.06, rx: 2.1 * s, ry: 1.7 * s, loops: n(3), z: -1.2, phase: 2.2, sway: 0.1 }),
    3: () => ({ x0: W * 0.56, x1: W * 0.98, y: H * 0.86, rx: 1.75 * s, ry: H * (W < 3 ? 0.46 : 0.6), loops: 1, z: 1.1, phase: Math.PI, sway: 0.1 }),
    4: () => ({ x0: -W * 1.08, x1: -W * 0.62, y: H * 0.9, rx: 1.6 * s, ry: H * 0.5, loops: 1, z: 1, phase: Math.PI, sway: 0.09 }),
    5: () => ({ x0: W * 1.3, x1: W * 0.8, y: H * 1.08, rx: 1.9 * s, ry: H * 0.52, loops: 1, z: -0.3, phase: Math.PI, sway: 0.1 }),
    6: () => ({ x0: -W * 0.24, x1: -W * 0.6, y: H * 1.14, rx: 1.6 * s, ry: H * 0.46, loops: 1, z: -0.4, phase: Math.PI, sway: 0.09 }),
    7: () => ({ x0: W * 0.04, x1: W * 0.42, y: H * 1.16, rx: 1.6 * s, ry: H * 0.44, loops: 1, z: 0.8, phase: Math.PI, sway: 0.08 }),
  };
  const row = rows[k];
  if (!row || (W < 4 && k > 5)) return away(o, k, c);
  coil(o, row(), t);
  dress(o, (k === 2 ? 0.84 : 0.92) * s, k % 2 ? 0.32 : -0.26, 0);
};

/** One post: a single wide ribbon crosses the screen and rolls over once. */
const line: Formation = (o, k, c) => {
  if (k) return away(o, k, c);
  const { W, t, area } = c, y = (area.y0 + area.y1) / 2, s = clamp(W / 8, 0.6, 1.1), span = W * 1.3 + 2;
  for (let i = 0; i < POINTS; i++) {
    const q = Q(i), over = TAU * ramp(q, 0.56 + (0.5 - c.p) * 0.35, 0.76 + (0.5 - c.p) * 0.35), a = Math.sin(q * 6 + t * 0.7) * 0.35 + over;
    set(o, i, lerp(-span, span, q), y + Math.sin(q * 5.5 - t * 0.5 + 1) * 0.8 * s, Math.cos(q * 6 - t * 0.45) * 1.1 + 0.6, 0, Math.sin(a), Math.cos(a));
  }
  dress(o, 2.05 * s, 0.9, 1);
};

/** Where the big spool stands and how full it is. The 3D model reads the same numbers. */
export function spoolFrame(c: Ctx) {
  const { area } = c, w = area.x1 - area.x0, h = area.y1 - area.y0, s = clamp(Math.min(w, h) / 5.4, 0.42, 1.25);
  return { x: (area.x0 + area.x1) / 2, y: (area.y0 + area.y1) / 2, z: 0, scale: s, rx: 0.4, ry: -0.86, r: lerp(1, 1.86, smooth(c.p)) };
}

/** Kept posts: the lead winds on to the spool. */
const spool: Formation = (o, k, c) => {
  if (k) return away(o, k, c);
  const f = spoolFrame(c), wrap = 34, turns = 1.35;
  for (let i = 0; i < POINTS; i++) {
    let v: [number, number, number], n: [number, number, number];
    if (i <= wrap) {
      const q = i / wrap, a = Math.PI / 2 + (1 - q) * TAU * turns, r = f.r + lerp(-0.12, 0.035, Math.min(1, q * 1.6));
      v = [Math.cos(a) * r, Math.sin(a) * r, 0]; n = [Math.cos(a), Math.sin(a), 0];
    } else {
      const q = (i - wrap) / (POINTS - 1 - wrap), d = q * 9.5, lift = smooth(q * 1.5);
      v = [d, f.r + 0.035 + Math.sin(q * 5 + c.t * 0.8) * 0.5 * lift + q * q * 2.4, Math.sin(q * 4 - c.t * 0.6) * 0.5 * lift];
      n = [0, 1, lift * (1.1 + Math.sin(q * 6 + c.t * 0.5) * 0.4)];
    }
    const a = turn(v, f.rx, f.ry), b = turn(n, f.rx, f.ry);
    set(o, i, f.x + a[0] * f.scale, f.y + a[1] * f.scale, f.z + a[2] * f.scale, b[0], b[1], b[2]);
  }
  dress(o, 1.12 * f.scale, -0.9, 1);
};

/** Replies: three ribbons plait together, and the plait tightens on scroll. */
const braid: Formation = (o, k, c) => {
  if (k > 2) return away(o, k, c);
  const { area, H, t } = c, h = area.y1 - area.y0, w = area.x1 - area.x0, x = (area.x0 + area.x1) / 2;
  // Where the free area is a band across the screen, the plait lies down.
  const lying = h < H * 1.5, s = lying ? clamp(h / 5.6, 0.42, 1) : clamp(w / 6, 0.5, 1.15), end = lying ? c.W * 1.35 + 1 : H * 1.35;
  const tight = smooth(c.p * 1.3), wide = lerp(2.1, 1.12, tight) * s, pitch = lerp(1.1, 1.75, tight), sway = Math.sin(t * 0.3) * 0.35 + 0.25;
  for (let i = 0; i < POINTS; i++) {
    const y = lerp(end, -end, Q(i)), a = (y / s) * pitch * 0.72 + (k * TAU) / 3 + t * 0.12;
    const px = Math.sin(a) * wide, pz = Math.sin(a * 2) * 0.55 * s, bow = Math.sin(y * 0.35 + t * 0.4) * 0.3;
    if (lying) { set(o, i, -y, (area.y0 + area.y1) / 2 + bow * 0.5 + px, pz, 0, Math.cos(a) * 0.25, 1); continue; }
    set(o, i, x + bow + px * Math.cos(sway) + pz * Math.sin(sway), y, pz * Math.cos(sway) - px * Math.sin(sway), Math.sin(sway) + Math.cos(a) * 0.25, 0, Math.cos(sway));
  }
  dress(o, lerp(1.25, 1.42, tight) * s, 0.35, 1);
};

/** A wave with flat tops, so that a band is fully above or below its neighbour where they cross. */
const plain = (a: number) => Math.tanh(3 * Math.cos(a)) / Math.tanh(3);

/** A community: twelve ribbons cross over and under and become cloth. */
const weave: Formation = (o, k, c) => {
  const { area, t } = c, n = STRANDS / 2, across = k % 2 === 0, row = k >> 1;
  const size = Math.min(area.x1 - area.x0, area.y1 - area.y0) * 0.76, pitch = size / n, cx = (area.x0 + area.x1) / 2, cy = (area.y0 + area.y1) / 2;
  const open = 1 - smooth(c.p * 1.6), reach = size / 2 + pitch * (0.9 + 0.5 * hash(k + 20));
  for (let i = 0; i < POINTS; i++) {
    const d = lerp(-reach, reach, Q(i)), at = (row - (n - 1) / 2) * pitch * (1 + open * 0.35), grid = (across ? d : -d) / pitch + (n - 1) / 2;
    const over = plain(Math.PI * (grid + row)) * 0.075 * (1 + open * 2.2) * (across ? 1 : -1);
    const x = across ? d : at, y = across ? at : -d, wave = Math.sin(x * 0.9 + t * 0.9) * 0.2 + Math.sin(y * 0.8 - t * 0.7) * 0.2;
    const edge = Math.max(0, Math.abs(d) - size / 2) * -0.5;
    const v = turn([x, y, over + wave + edge], -0.52, 0.42), m = turn([-Math.cos(x * 0.9 + t * 0.9) * 0.18, -Math.cos(y * 0.8 - t * 0.7) * 0.16, 1], -0.52, 0.42);
    set(o, i, cx + v[0], cy + v[1], v[2], m[0], m[1], m[2]);
  }
  dress(o, pitch * 0.76, across ? 0.18 : -0.14, 1);
};

/** Places of the six spools on the shelf. Narrow screens get two rows. */
export function rackSlots(c: Ctx): { x: number; y: number; scale: number }[] {
  const { area } = c, w = area.x1 - area.x0, h = area.y1 - area.y0, cols = w > 7 ? 6 : 3, rows = 6 / cols;
  const cell = Math.min(w / cols, (h / rows) * 0.95), scale = Math.min(0.5, (cell / 4.6)), cx = (area.x0 + area.x1) / 2, cy = (area.y0 + area.y1) / 2;
  return Array.from({ length: 6 }, (_, i) => ({ x: cx + ((i % cols) - (cols - 1) / 2) * cell, y: cy + ((rows - 1) / 2 - Math.floor(i / cols)) * cell * 1.02, scale }));
}

/** Choosing a dye: the lead rises from the chosen spool. */
const rack: Formation = (o, k, c) => {
  if (k) return away(o, k, c);
  const f = rackSlots(c)[c.pick], s = f.scale;
  for (let i = 0; i < POINTS; i++) {
    const wrap = 30;
    let v: [number, number, number], n: [number, number, number];
    if (i <= wrap) {
      const q = i / wrap, a = Math.PI / 2 + (1 - q) * TAU * 1.2, r = 1.62 + lerp(-0.12, 0.05, Math.min(1, q * 1.6));
      v = [Math.cos(a) * r, Math.sin(a) * r, 0]; n = [Math.cos(a), Math.sin(a), 0];
    } else {
      const q = (i - wrap) / (POINTS - 1 - wrap), d = (q * (c.W - f.x + 3)) / s / 1.12, rise = smooth(d / 7);
      v = [d, 1.67 + rise * 2 + Math.sin(d * 0.3 + c.t * 0.8) * 0.45 * rise, -0.5 * Math.max(0, d - 2.4)];
      n = [rise * 0.5, 1 - rise * 0.6, rise * 1.1];
    }
    const a = turn(v, 0.36, -0.5), b = turn(n, 0.36, -0.5);
    set(o, i, f.x + a[0] * s, f.y + 0.3 * s + a[1] * s, a[2] * s, b[0], b[1], b[2]);
  }
  dress(o, 1.12 * s, -0.5, 1);
};

/** The feed: rows of looping tape beside the column, one per visible post. */
const wall: Formation = (o, k, c) => {
  const { area, t } = c, w = area.x1 - area.x0, h = area.y1 - area.y0, rows = clamp(Math.round(h / 1.75), 2, 6);
  if (k === 0 || k > rows) return away(o, k, c);
  const s = clamp(Math.min(w / 5.5, h / rows / 1.7), 0.42, 1), gap = h / rows, odd = k % 2 === 1;
  const x0 = area.x0 - 1.6 * s, x1 = area.x1 + 1.6 * s;
  coil(o, { x0: odd ? x0 : x1, x1: odd ? x1 : x0, y: area.y1 - gap * (k - 0.55), rx: 1.32 * s, ry: 0.9 * s, loops: Math.max(1.5, (w + 3.2 * s) / (3.6 * s)), z: odd ? 0.5 : -0.6, phase: k * 1.9, sway: 0.08 }, t);
  dress(o, 0.84 * s, odd ? 0.3 : -0.3, 0);
};

/** One conversation: the post hangs as a spine, and every reply loops around it. */
const spoola: Formation = (o, k, c) => {
  if (k >= c.live) return away(o, k, c);
  const { area, t, H } = c, w = area.x1 - area.x0, h = area.y1 - area.y0, replies = Math.max(1, c.live - 1);
  const gap = Math.min(1.7, (h - 0.8) / replies), s = clamp(Math.min(w / 5.5, 1), 0.45, 1), x = area.x0 + 1.05 * s, wide = Math.min(0.95 * s, gap * 0.62);
  if (k === 0) {
    for (let i = 0; i < POINTS; i++) {
      const y = lerp(H * 1.4, -H * 1.4, Q(i));
      set(o, i, x + Math.sin(y * 0.6 + t * 0.4) * 0.07, y, Math.cos(y * 0.5 + t * 0.35) * 0.08, Math.sin(y * 0.4 + t * 0.3) * 0.35, 0, 1);
    }
    return dress(o, 0.86 * s, 0.4, 1);
  }
  const y = area.y1 - 0.75 * s - gap * (k - 0.5), r = 0.52 * s, hold = 22, far = Math.max(1.4, w - 1.05 * s - (0.3 + hash(k) * 0.9) * s);
  for (let i = 0; i < POINTS; i++) {
    if (i <= hold) {
      const a = -Math.PI * 1.45 * (1 - i / hold);
      set(o, i, x + Math.sin(a) * r, y + a * 0.05 * s, Math.cos(a) * r, Math.sin(a), 0, Math.cos(a));
    } else {
      const q = (i - hold) / (POINTS - 1 - hold), tail = ramp(q, 0.8, 1), wave = Math.sin(q * 6 + k * 1.7 + t * 0.6) * smooth(q * 2);
      set(o, i, x + far * q - tail * 0.25 * s, y + wave * 0.13 * s - tail * tail * 0.42 * s, r + Math.cos(q * 5 + k + t * 0.5) * 0.28 * smooth(q * 2) - tail * 0.5 * s, tail * 0.7, wave * 0.35, 1);
    }
  }
  dress(o, wide, 0.5, 1);
  o.anchor = (Math.PI * 1.45 * r) / wide - 0.3;
};

/** Writing: the lead comes forward so its text can be read as it is typed. */
const draft: Formation = (o, k, c) => {
  const { area, t } = c;
  if (k) { wall(o, k, c); for (let i = 0; i < POINTS; i++) o.p[i * 3 + 2] -= 2.4; return; }
  const w = area.x1 - area.x0, s = clamp(Math.min(w / 5.5, (area.y1 - area.y0) / 3), 0.4, 1), y = (area.y0 + area.y1) / 2;
  for (let i = 0; i < POINTS; i++) {
    const q = Q(i), x = lerp(area.x0 - 1.4, area.x1 + 1.8, q);
    set(o, i, x, y + Math.sin(q * 6.5 + t * 0.7) * 0.42 * s, 1.7 + Math.cos(q * 6 + t * 0.5) * 0.4, 0, Math.sin(q * 7 + t * 0.6) * 0.38, 1);
  }
  dress(o, 1.2 * s, 0, 1);
  o.anchor = 1.75 / o.width; o.room = (w * 0.98 - 0.4) / o.width;
};

export const FORMATIONS: Record<FormationId, Formation> = { drape, line, spool, braid, weave, rack, wall, spoola, draft };
