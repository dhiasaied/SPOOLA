import * as THREE from 'three';
import { Dye } from '../core/dyes';
import { POINTS, Pose, pose } from './formations';
import { clamp, lerp } from './math';
import { ribbonMaterial, RibbonMaterial } from './ribbon-material';
import { printText, Print } from './ribbon-text';

const SEGMENTS = 256, RING = 8, THICK = 0.045;
/** Cross-section: across the front, then back across the reverse. The outer columns round the edge. */
const ACROSS = [-1, -0.93, 0.93, 1, 1, 0.93, -0.93, -1], FACE = [1, 1, 1, 1, -1, -1, -1, -1];

const indices = (() => {
  const out = new Uint16Array(SEGMENTS * RING * 6);
  for (let j = 0, w = 0; j < SEGMENTS; j++)
    for (let k = 0; k < RING; k++) {
      const a = j * RING + k, b = j * RING + ((k + 1) % RING), c = a + RING, d = b + RING;
      out[w++] = a; out[w++] = c; out[w++] = b; out[w++] = b; out[w++] = c; out[w++] = d;
    }
  return out;
})();

export interface Hand { x: number; y: number; vx: number; vy: number; grab: number; point: number; z: number }

/**
 * One ribbon. It follows a rest pose through a chain of springs, so it can be
 * brushed, grabbed and released, then sweeps a flat band along the result.
 */
export class Strand {
  readonly rest = pose();
  readonly from = pose();
  readonly geometry = new THREE.BufferGeometry();
  readonly material: RibbonMaterial;
  readonly pos = new Float32Array(POINTS * 3);
  /** How far the text has travelled. */
  slide = 0;
  lift = 0;
  dim = 0;
  glow = 0;
  visible = true;
  text = '';

  private readonly off = new Float32Array(POINTS * 3);
  private readonly vel = new Float32Array(POINTS * 3);
  private readonly mid = new Float32Array((SEGMENTS + 1) * 3);
  private readonly aPos = new THREE.BufferAttribute(new Float32Array((SEGMENTS + 1) * RING * 3), 3).setUsage(THREE.DynamicDrawUsage);
  private readonly aNor = new THREE.BufferAttribute(new Float32Array((SEGMENTS + 1) * RING * 3), 3).setUsage(THREE.DynamicDrawUsage);
  private readonly aUv = new THREE.BufferAttribute(new Float32Array((SEGMENTS + 1) * RING * 2), 2).setUsage(THREE.DynamicDrawUsage);
  private print: Print | null = null;
  private next: string | null = null;
  private readonly dye = new THREE.Color();
  private readonly ink = new THREE.Color();

  constructor(readonly index: number, private readonly sharp: number) {
    this.geometry.setAttribute('position', this.aPos);
    this.geometry.setAttribute('normal', this.aNor);
    this.geometry.setAttribute('uv', this.aUv);
    this.geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    this.material = ribbonMaterial();
  }

  /** `live` replaces the text at once; otherwise the ink fades out and in. */
  write(text: string, dye: Dye, live = false): void {
    this.dye.set(dye.color); this.ink.set(dye.ink);
    if (text === this.text) return;
    this.text = text;
    if (live || !this.print) this.reprint(text); else this.next = text;
  }

  private reprint(text: string): void {
    this.print?.texture.dispose();
    this.print = printText(text, this.sharp);
    this.material.map = this.print.texture;
    this.next = null;
  }

  update(dt: number, hand: Hand, reach: { W: number; H: number }): void {
    this.spring(dt, hand);
    const r = this.rest, u = this.material.ribbon;
    // Ribbons parked outside the screen are neither shaped nor drawn.
    let minX = 1e9, maxX = -1e9, minY = 1e9;
    for (let i = 0; i < POINTS * 3; i += 3) { const x = this.pos[i], y = this.pos[i + 1]; if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; }
    this.visible = minY < reach.H + 2 && maxX > -reach.W - 3 && minX < reach.W + 3;
    if (Number.isNaN(r.anchor)) this.slide += r.flow * dt;
    else if (this.glow > 0.5) this.slide -= r.flow * dt; // Under the pointer, a long reply runs past so all of it can be read.
    else {
      const length = this.print?.ratio ?? 1, goal = r.room && length > r.room ? r.anchor + r.room - length + 0.3 : r.anchor;
      // The text repeats, so the nearest copy is close enough.
      const gap = r.room ? goal - this.slide : ((((goal - this.slide) % length) + length * 1.5) % length) - length / 2;
      this.slide += gap * (1 - Math.exp(-dt * 8));
    }
    u.uTint.value = r.tint + (1 - r.tint) * this.glow;
    u.uDye.value.lerp(this.dye, 1 - Math.exp(-dt * 7)); u.uDyeInk.value.lerp(this.ink, 1 - Math.exp(-dt * 7));
    u.uDim.value = this.dim;
    if (this.next !== null) { u.uPrint.value -= dt * 6; if (u.uPrint.value <= 0) { u.uPrint.value = 0; this.reprint(this.next); } }
    else u.uPrint.value = Math.min(1, u.uPrint.value + dt * 4);
    if (this.visible) this.sweep();
  }

  /** A puff of air: every point gets a push. */
  gust(x: number, y: number, z = 0): void {
    for (let i = 0; i < POINTS; i++) { const k = Math.sin((i / POINTS) * 9 + this.index) * 0.5 + 0.7; this.vel[i * 3] += x * k; this.vel[i * 3 + 1] += y * k; this.vel[i * 3 + 2] += z * k; }
  }

  private spring(dt: number, hand: Hand): void {
    const { off, vel, pos } = this, r = this.rest.p, steps = 2, h = dt / steps, held = hand.grab === this.index;
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < POINTS; i++) for (let a = 0; a < 3; a++) {
        const k = i * 3 + a, before = i ? off[k - 3] : 0, after = i < POINTS - 1 ? off[k + 3] : 0;
        vel[k] += (-30 * off[k] + 420 * (before + after - 2 * off[k])) * h;
        vel[k] *= 1 - Math.min(0.9, 4.2 * h);
      }
      for (let k = 0; k < POINTS * 3; k++) off[k] = clamp(off[k] + vel[k] * h, -9, 9);
    }
    const speed = Math.hypot(hand.vx, hand.vy), grip = hand.point * 3, dx0 = hand.x - r[grip], dy0 = hand.y - r[grip + 1];
    for (let i = 0; i < POINTS; i++) {
      const k = i * 3;
      if (held) {
        const d = i - hand.point, g = Math.exp((-d * d) / 60);
        if (g > 0.02) {
          // The neighbours move by the same amount, so the tape bends instead of bunching up.
          off[k] = lerp(off[k], dx0 * g, g * 0.5); off[k + 1] = lerp(off[k + 1], dy0 * g, g * 0.5); off[k + 2] = lerp(off[k + 2], 1.2 * g, g * 0.12);
          vel[k] *= 1 - g; vel[k + 1] *= 1 - g; vel[k + 2] *= 1 - g;
        }
      } else if (speed > 0.4 && hand.grab < 0) {
        const dx = r[k] + off[k] - hand.x, dy = r[k + 1] + off[k + 1] - hand.y, d2 = dx * dx + dy * dy;
        if (d2 < 3) { const g = Math.exp(-d2 * 1.8) * dt * 9; vel[k] += clamp(hand.vx, -22, 22) * g; vel[k + 1] += clamp(hand.vy, -22, 22) * g; vel[k + 2] -= Math.min(speed, 16) * g * 0.6; }
      }
      pos[k] = r[k] + off[k]; pos[k + 1] = r[k + 1] + off[k + 1]; pos[k + 2] = r[k + 2] + off[k + 2] + this.lift;
    }
  }

  private sweep(): void {
    const { pos, mid } = this, nor = this.rest.n, P = this.aPos.array as Float32Array, N = this.aNor.array as Float32Array, U = this.aUv.array as Float32Array;
    for (let j = 0; j <= SEGMENTS; j++) {
      const f = (j / SEGMENTS) * (POINTS - 1), i = Math.min(POINTS - 2, Math.floor(f)), t = f - i, t2 = t * t, t3 = t2 * t;
      const a = Math.max(0, i - 1) * 3, b = i * 3, c = (i + 1) * 3, d = Math.min(POINTS - 1, i + 2) * 3;
      for (let x = 0; x < 3; x++)
        mid[j * 3 + x] = 0.5 * (2 * pos[b + x] + (pos[c + x] - pos[a + x]) * t + (2 * pos[a + x] - 5 * pos[b + x] + 4 * pos[c + x] - pos[d + x]) * t2 + (3 * pos[b + x] - pos[a + x] - 3 * pos[c + x] + pos[d + x]) * t3);
    }
    const w = this.rest.width, half = w / 2, print = this.print, tile = (print?.ratio ?? 4) * w;
    this.material.ribs(tile / w);
    let s = 0, lx = 0, ly = 0, lz = 1;
    for (let j = 0; j <= SEGMENTS; j++) {
      const k = j * 3, a = Math.max(0, j - 1) * 3, b = Math.min(SEGMENTS, j + 1) * 3;
      let tx = mid[b] - mid[a], ty = mid[b + 1] - mid[a + 1], tz = mid[b + 2] - mid[a + 2], l = Math.hypot(tx, ty, tz) || 1;
      tx /= l; ty /= l; tz /= l;
      if (j) s += Math.hypot(mid[k] - mid[k - 3], mid[k + 1] - mid[k - 2], mid[k + 2] - mid[k - 1]);
      const f = (j / SEGMENTS) * (POINTS - 1), i = Math.min(POINTS - 2, Math.floor(f)), t = f - i;
      let nx = lerp(nor[i * 3], nor[i * 3 + 3], t), ny = lerp(nor[i * 3 + 1], nor[i * 3 + 4], t), nz = lerp(nor[i * 3 + 2], nor[i * 3 + 5], t);
      let e = nx * tx + ny * ty + nz * tz;
      nx -= e * tx; ny -= e * ty; nz -= e * tz; l = Math.hypot(nx, ny, nz);
      // Where the wanted direction runs along the ribbon, keep the previous one instead.
      if (l < 0.12) { e = lx * tx + ly * ty + lz * tz; nx = lx - e * tx; ny = ly - e * ty; nz = lz - e * tz; l = Math.hypot(nx, ny, nz) || 1; }
      nx /= l; ny /= l; nz /= l; lx = nx; ly = ny; lz = nz;
      const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx, u = (s - this.slide * w) / tile;
      for (let r = 0; r < RING; r++) {
        const v = (j * RING + r) * 3, q = (j * RING + r) * 2, c = ACROSS[r], face = FACE[r], edge = Math.abs(c) === 1, y = c * half, z = face * THICK * w * (edge ? 0.3 : 0.5);
        P[v] = mid[k] + bx * y + nx * z; P[v + 1] = mid[k + 1] + by * y + ny * z; P[v + 2] = mid[k + 2] + bz * y + nz * z;
        const m = edge ? 0.8 * c : 0.1 * Math.sign(c), o = (edge ? 0.6 : 0.995) * face;
        N[v] = bx * m + nx * o; N[v + 1] = by * m + ny * o; N[v + 2] = bz * m + nz * o;
        U[q] = u * face; U[q + 1] = (c + 1) / 2;
      }
    }
    this.aPos.needsUpdate = this.aNor.needsUpdate = this.aUv.needsUpdate = true;
  }

  dispose(): void { this.geometry.dispose(); this.material.dispose(); this.print?.texture.dispose(); }
}
