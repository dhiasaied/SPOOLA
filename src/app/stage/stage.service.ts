import { Injectable, signal } from '@angular/core';
import gsap from 'gsap';
import * as THREE from 'three';
import { Dye, DYES } from '../core/dyes';
import { Ctx, Formation, FormationId, FORMATIONS, POINTS, pose, Pose, rackSlots, Rect, spoolFrame, STRANDS } from '../strands/formations';
import { clamp, lerp, smooth, TAU } from '../strands/math';
import { Spool } from '../strands/spool';
import { Hand, Strand } from '../strands/strand';

export interface Line { text: string; dye: Dye; key?: string }
export interface Box { left: number; top: number; right: number; bottom: number }
export const STORY: readonly FormationId[] = ['drape', 'line', 'spool', 'braid', 'weave', 'rack'];

/** Half the height of the screen at z = 0, in world units. */
const H = 5, FOV = 30, DISTANCE = H / Math.tan((FOV * Math.PI) / 360);
const FULL: Rect = { x0: -8, x1: 8, y0: -5, y1: 5 };

/**
 * Directs the ribbons. A page chooses a formation and says which part of the
 * screen is free; the service blends every ribbon from where it is to where it
 * should be, and handles the pointer.
 */
@Injectable({ providedIn: 'root' })
export class StageService {
  readonly ready = signal(false);
  /** Key of the ribbon under the pointer. */
  readonly hovered = signal<string | null>(null);
  /** Which spool of the shelf is under the pointer. */
  readonly hoveredSpool = signal(-1);
  readonly holding = signal(false);
  readonly cursor = signal<'' | 'grab' | 'grabbing' | 'pointer'>('');

  readonly strands = Array.from({ length: STRANDS }, (_, i) => new Strand(i, i ? 128 : 224));
  readonly spool = new Spool(DYES[0].color);
  readonly rack = DYES.map((d) => new Spool(d.color));

  /** Set by the page that is open. */
  onPick: ((key: string) => void) | null = null;
  onSpool: ((index: number) => void) | null = null;
  /** Key highlighted by the page, for instance the reply under the pointer in the list. */
  focus: string | null = null;
  /** Scroll position of the introduction, in chapters. */
  readonly story = { value: 0 };
  /** Fullness of the spool on a profile, 0 to 1. */
  fill = 0.5;
  pick = 0;
  /** The empty part of the page, registered by the shell. */
  slot: HTMLElement | null = null;
  /** Position of the composer while it is open. */
  draftTop: (() => Box) | null = null;
  still = false;
  paused = false;

  private formation: FormationId = 'drape';
  private telling = false;
  private readonly blend = { k: 1 };
  private readonly weights: Record<FormationId, number> = { drape: 1, line: 0, spool: 0, braid: 0, weave: 0, rack: 0, wall: 0, spoola: 0, draft: 0 };
  private readonly before: Record<FormationId, number> = { ...this.weights };
  private boxes: (() => Box | null)[] = [];
  private box: () => Box | null = () => null;
  private readonly area: Rect = { ...FULL };
  private live = 0;
  private keys: (string | undefined)[] = [];
  private wind = 0;
  private time = 0;
  private spun = 0;
  private readonly a = pose();
  private readonly b = pose();
  private readonly hand: Hand = { x: 99, y: 99, z: 0, vx: 0, vy: 0, grab: -1, point: 0 };
  private readonly pointer = { x: 0, y: 0, inside: false, moved: 0, touch: false };
  private over = -1;
  private readonly tilt = { x: 0, y: 0 };
  private ratio = 0;
  private slow = 0.016;
  private frames = 0;
  private size = { width: 1, height: 1 };
  private readonly v = new THREE.Vector3();

  constructor() {
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.strands.forEach((s) => s.write(' ', DYES[0], true));
  }

  /** Blends to one formation, inside the free part of the screen. */
  go(id: FormationId, box: () => Box | null, duration = 1.5): void {
    this.box = box;
    if (!this.telling && this.formation === id) return;
    this.freeze(duration);
    this.telling = false;
    this.formation = id;
  }

  /** Hands the ribbons to the scroll story: one free box per chapter. */
  tell(boxes: (() => Box | null)[]): void {
    this.boxes = boxes;
    if (this.ready()) this.freeze(1.6);
    this.telling = true;
  }

  /** Free box of the feed pages. On narrow screens the composer leaves the top of the screen free. */
  readonly slotBox = (): Box | null => {
    const sheet = this.draftTop?.();
    if (sheet && window.innerWidth < 1100) return { left: 0, top: 0, right: window.innerWidth, bottom: Math.max(80, sheet.top || window.innerHeight * 0.4) };
    return this.slot?.getBoundingClientRect() ?? null;
  };

  private freeze(duration: number): void {
    for (const s of this.strands) { s.from.p.set(s.rest.p); s.from.n.set(s.rest.n); s.from.width = s.rest.width; s.from.flow = s.rest.flow; s.from.tint = s.rest.tint; s.from.anchor = s.rest.anchor; s.from.room = s.rest.room; }
    Object.assign(this.before, this.weights);
    this.blend.k = 0;
    gsap.to(this.blend, { k: 1, duration: this.still ? 0.01 : duration, ease: 'power2.inOut', overwrite: true });
  }

  /** Prints the ribbons. Line 0 goes on the lead. */
  print(lines: (Line | null)[], live = false): void {
    this.keys = lines.map((l) => l?.key);
    this.live = lines.length;
    lines.forEach((l, i) => { if (l && this.strands[i]) this.strands[i].write(l.text, l.dye, live && i === 0); });
  }
  lead(text: string, dye: Dye, live = true): void { this.strands[0].write(text, dye, live); this.spool.dye(dye.color); }

  /** Air moved by scrolling. */
  breeze(delta: number): void { this.wind = clamp(this.wind + delta * 0.012, -9, 9); }
  gust(): void { if (!this.still) this.strands.forEach((s, i) => s.gust((i % 2 ? 1 : -1) * 5, 3, 9)); }

  move(x: number, y: number, touch: boolean, free: boolean): void {
    this.pointer.moved += Math.abs(x - this.pointer.x) + Math.abs(y - this.pointer.y);
    this.pointer.x = x; this.pointer.y = y; this.pointer.touch = touch;
    this.pointer.inside = free || this.hand.grab >= 0;
  }
  /** Returns true when a ribbon was caught. */
  press(x: number, y: number, touch: boolean): boolean {
    this.move(x, y, touch, true);
    this.pointer.moved = 0;
    this.aim(0.016, true);
    this.find();
    if (this.over < 0) return false;
    this.hand.grab = this.over;
    this.holding.set(true);
    return true;
  }
  release(cancel = false): void {
    const tapped = !cancel && this.pointer.moved < 8, key = this.hand.grab >= 0 ? this.keys[this.hand.grab] : undefined, slot = this.hoveredSpool();
    this.hand.grab = -1;
    this.holding.set(false);
    if (this.pointer.touch) this.pointer.inside = false;
    if (tapped && slot >= 0) this.onSpool?.(slot);
    else if (tapped && key) this.onPick?.(key);
  }
  leave(): void { if (this.hand.grab < 0) this.pointer.inside = false; }

  tick(dt: number, gl: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, size: { width: number; height: number }): boolean {
    if (this.paused || size.width < 2 || size.height < 2) return false;
    this.pace(dt, gl);
    dt = Math.min(dt, 1 / 30);
    this.size = size;
    if (!this.still) this.time += dt;
    const W = (H * size.width) / size.height;
    this.aim(dt);

    // Which formation, or which two, shape the ribbons now.
    const v = this.telling ? clamp(this.story.value, 0, STORY.length - 1) : 0, i = Math.min(STORY.length - 2, Math.floor(v)), k = smooth((v - i - 0.22) / 0.56);
    const first = this.telling ? STORY[i] : this.formation, second = this.telling && k > 0 ? STORY[i + 1] : null;
    const ctx = (box: () => Box | null, p: number): Ctx => ({ t: this.time, W, H, area: this.rect(box(), W), p, live: this.live, pick: this.pick });
    const one = ctx(this.telling ? this.boxes[i] : this.box, this.telling ? clamp(v - i + 0.5, 0, 1) : this.fill), two = second ? ctx(this.boxes[i + 1], clamp(v - i - 0.5, 0, 1)) : one;
    const e = this.blend.k;
    for (const id of Object.keys(this.weights) as FormationId[]) this.weights[id] = lerp(this.before[id], id === second ? k : id === first ? 1 - (second ? k : 0) : 0, e);

    const reach = { W, H }, focus = this.focus ?? (this.over >= 0 ? this.keys[this.over] : undefined) ?? null;
    if (Math.abs(this.wind) > 0.01) { this.wind *= Math.exp(-dt * 3.2); }
    for (const s of this.strands) {
      this.shape(s, FORMATIONS[first], one, second ? FORMATIONS[second] : null, two, k, e);
      const mine = !!focus && this.keys[s.index] === focus;
      const ease = 1 - Math.exp(-dt * 9);
      s.lift = lerp(s.lift, mine ? 0.55 : 0, ease);
      s.glow = lerp(s.glow, mine ? 1 : 0, ease);
      s.dim = lerp(s.dim, focus && !mine && this.weights.spoola > 0.5 ? 0.62 : 0, ease);
      s.slide += (s.index % 2 ? 1 : -1) * this.wind * dt;
      if (this.wind && !this.still) s.gust(0, this.wind * dt * 1.6);
      s.update(this.still ? Math.min(dt, 0.016) : dt, this.hand, reach);
    }
    this.props(dt, one, two, first);
    this.find();

    this.tilt.x = lerp(this.tilt.x, this.pointer.inside && !this.pointer.touch && !this.still ? (this.pointer.x / size.width - 0.5) : 0, 0.05);
    this.tilt.y = lerp(this.tilt.y, this.pointer.inside && !this.pointer.touch && !this.still ? (this.pointer.y / size.height - 0.5) : 0, 0.05);
    camera.fov = FOV; camera.aspect = size.width / size.height; camera.near = 4; camera.far = 40;
    camera.position.set(this.tilt.x * 1.5, -this.tilt.y * 1.1, DISTANCE);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    this.frames++;
    return true;
  }

  private shape(s: Strand, f: Formation, one: Ctx, g: Formation | null, two: Ctx, k: number, e: number): void {
    const out = s.rest;
    if (!g && e >= 1) { f(out, s.index, one); return; }
    f(this.a, s.index, one);
    if (g) { g(this.b, s.index, two); this.mix(this.a, this.a, this.b, k); }
    if (e < 1) this.mix(out, s.from, this.a, smooth(clamp(e * 1.35 - (s.index / STRANDS) * 0.35, 0, 1))); else this.mix(out, this.a, this.a, 1);
  }

  private mix(out: Pose, a: Pose, b: Pose, k: number): void {
    const arc = Math.sin(Math.PI * k) * 0.9;
    for (let i = 0; i < POINTS * 3; i++) { out.p[i] = lerp(a.p[i], b.p[i], k); out.n[i] = lerp(a.n[i], b.n[i], k); }
    if (arc > 0.01) for (let i = 2; i < POINTS * 3; i += 3) out.p[i] += arc * Math.sin(i * 0.05);
    out.width = lerp(a.width, b.width, k); out.flow = lerp(a.flow, b.flow, k); out.tint = lerp(a.tint, b.tint, k);
    const near = k > 0.5 ? b : a;
    out.anchor = near.anchor; out.room = near.room;
  }

  private props(dt: number, one: Ctx, two: Ctx, first: FormationId): void {
    const spool = this.weights.spool, shelf = this.weights.rack, turnBy = this.still ? 0 : dt;
    this.spool.root.visible = spool > 0.02;
    if (spool > 0.02) {
      const f = spoolFrame(first === 'spool' ? one : two), hide = 1 - smooth(spool);
      this.spun -= turnBy * 0.9;
      this.spool.set({ ...f, y: f.y - hide * 9 }, f.r, dt);
      this.spool.rotate(this.spun / f.r);
    }
    const slots = shelf > 0.02 ? rackSlots(first === 'rack' ? one : two) : null;
    this.rack.forEach((s, i) => {
      s.root.visible = !!slots;
      if (!slots) return;
      const at = slots[i], on = i === this.pick, near = i === this.hoveredSpool();
      const u = (s.root.userData['up'] = lerp(s.root.userData['up'] ?? 0, on ? 0.3 : near ? 0.16 : 0, 0.14)) as number;
      const hide = 1 - smooth(clamp(shelf * 1.7 - i * 0.12, 0, 1));
      s.set({ x: at.x, y: at.y + u * at.scale - hide * 9, scale: at.scale * (1 + u * 0.12), rx: 0.36, ry: -0.5 }, 1.62, dt);
      s.root.userData['a'] = (s.root.userData['a'] ?? i) - turnBy * (on ? 0.55 : near ? 1.6 : 0);
      s.rotate(s.root.userData['a'] % TAU);
    });
  }

  /** Pointer position on the plane of the ribbons, with a smoothed speed. */
  private aim(dt: number, snap = false): void {
    const h = this.hand, W = (H * this.size.width) / this.size.height, x = ((this.pointer.x / this.size.width) * 2 - 1) * W, y = (1 - (this.pointer.y / this.size.height) * 2) * H;
    if (!this.pointer.inside) { h.vx = h.vy = 0; h.x = h.y = 99; return; }
    if (snap || h.x > 90) { h.x = x; h.y = y; h.vx = h.vy = 0; return; }
    h.vx = lerp(h.vx, (x - h.x) / dt, 0.4); h.vy = lerp(h.vy, (y - h.y) / dt, 0.4);
    h.x = x; h.y = y;
  }

  /** Finds the ribbon or the spool under the pointer. The front one wins. */
  private find(): void {
    let best = -1, point = 0, z = -99, slot = -1;
    if (this.pointer.inside && this.hand.grab < 0) {
      for (const s of this.strands) {
        if (!s.visible) continue;
        const r = Math.max(0.4, s.rest.width * 0.55);
        for (let i = 0; i < POINTS; i++) {
          // Perspective: points nearer to the camera look further from the centre.
          const pz = s.pos[i * 3 + 2], f = DISTANCE / (DISTANCE - pz);
          if (pz > z && Math.hypot(s.pos[i * 3] * f - this.hand.x, s.pos[i * 3 + 1] * f - this.hand.y) < r) { best = s.index; point = i; z = pz; }
        }
      }
      if (this.weights.rack > 0.8) this.rack.forEach((s, i) => { if (Math.hypot(s.root.position.x - this.hand.x, s.root.position.y - this.hand.y) < 2.1 * s.root.scale.x) slot = i; });
    }
    if (slot !== this.hoveredSpool()) this.hoveredSpool.set(slot);
    if (this.hand.grab >= 0) { this.cursor.set('grabbing'); return; }
    this.over = best;
    this.hand.point = point;
    const key = (best >= 0 && this.keys[best]) || null;
    if (key !== this.hovered()) this.hovered.set(key);
    this.cursor.set(slot >= 0 || key ? 'pointer' : best >= 0 ? 'grab' : '');
  }

  private rect(box: Box | null, W: number): Rect {
    const { width, height } = this.size, a = this.area;
    if (!box || box.right - box.left < 8 || box.bottom - box.top < 8) { a.x0 = -W; a.x1 = W; a.y0 = -H; a.y1 = H; }
    else { a.x0 = ((box.left / width) * 2 - 1) * W; a.x1 = ((box.right / width) * 2 - 1) * W; a.y0 = (1 - (box.bottom / height) * 2) * H; a.y1 = (1 - (box.top / height) * 2) * H; }
    return { ...a };
  }

  /** Lowers the resolution, step by step, on devices that cannot keep up. */
  private pace(dt: number, gl: THREE.WebGLRenderer): void {
    if (!this.ratio) this.ratio = Math.min(1.75, window.devicePixelRatio || 1);
    if (gl.getPixelRatio() !== this.ratio) gl.setPixelRatio(this.ratio);
    if (dt > 0.2) return;
    this.slow = this.slow * 0.96 + dt * 0.04;
    if (this.frames > 90 && this.frames % 50 === 0 && this.slow > 0.026 && this.ratio > 0.75) this.ratio = Math.max(0.75, this.ratio * 0.86);
  }
}
