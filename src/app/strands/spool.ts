import * as THREE from 'three';
import { ribs } from './ribbon-material';

const FLANGE = 2.08, GAP = 1.24;

/** Pale beech: long grain with fine darker pores. */
function wood(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#d9b48a'; g.fillRect(0, 0, 512, 512);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 230; i++) {
    const y = rnd() * 512, a = 3 + rnd() * 9, tone = rnd();
    g.strokeStyle = tone > 0.5 ? `rgba(146,98,56,${0.05 + rnd() * 0.16})` : `rgba(245,216,178,${0.06 + rnd() * 0.18})`;
    g.lineWidth = 0.6 + rnd() * 3.4;
    g.beginPath();
    for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin(x * 0.0123 * 2 + i) * a);
    g.stroke();
  }
  g.fillStyle = 'rgba(96,58,28,.34)';
  for (let i = 0; i < 900; i++) g.fillRect(rnd() * 512, rnd() * 512, 5 + rnd() * 16, 1);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.22, 0.22); t.anisotropy = 8;
  return t;
}

const shared = (() => {
  let made: { flange: THREE.BufferGeometry; core: THREE.BufferGeometry; pin: THREE.BufferGeometry; roll: THREE.BufferGeometry; wood: THREE.Material; brass: THREE.Material; tape: THREE.Texture } | null = null;
  return () => {
    if (made) return made;
    const disc = new THREE.Shape().absarc(0, 0, FLANGE, 0, Math.PI * 2, false);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      disc.holes.push(new THREE.Path().absarc(Math.cos(a) * 1.28, Math.sin(a) * 1.28, 0.34, 0, Math.PI * 2, true));
    }
    disc.holes.push(new THREE.Path().absarc(0, 0, 0.3, 0, Math.PI * 2, true));
    const flange = new THREE.ExtrudeGeometry(disc, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 72 });
    flange.translate(0, 0, -0.06);
    const core = new THREE.CylinderGeometry(0.8, 0.8, GAP, 64, 1, true).rotateX(Math.PI / 2);
    const pin = new THREE.LatheGeometry([[0.2, -0.1], [0.3, -0.1], [0.36, -0.06], [0.36, 0.04], [0.31, 0.07], [0.22, 0.07], [0.2, 0.03]].map(([x, y]) => new THREE.Vector2(x, y)), 48).rotateX(Math.PI / 2);
    // Radius 1, so the roll grows by scaling. The ends are flat rings with the layers drawn across them.
    const h = GAP / 2 - 0.03, roll = new THREE.LatheGeometry([[0.4, -h], [1, -h], [1, -h], [1, h], [1, h], [0.4, h]].map(([x, y]) => new THREE.Vector2(x, y)), 96).rotateX(Math.PI / 2);
    const tape = ribs().clone(); tape.repeat.set(90, 1);
    return (made = {
      flange, core, pin, roll, tape,
      wood: new THREE.MeshPhysicalMaterial({ map: wood(), roughness: 0.52, clearcoat: 0.25, clearcoatRoughness: 0.4 }),
      brass: new THREE.MeshStandardMaterial({ color: '#c9a35c', metalness: 1, roughness: 0.28 }),
    });
  };
})();

/** A turned wooden spool. `fill` is the outer radius of the tape on it. */
export class Spool {
  readonly root = new THREE.Group();
  private readonly spin = new THREE.Group();
  private readonly roll: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  private readonly goal = new THREE.Color();

  constructor(color: string) {
    const s = shared();
    const add = (g: THREE.BufferGeometry, m: THREE.Material, z = 0) => { const x = new THREE.Mesh(g, m); x.position.z = z; x.castShadow = x.receiveShadow = true; this.spin.add(x); return x; };
    add(s.flange, s.wood, GAP / 2 + 0.1); add(s.flange, s.wood, -GAP / 2 - 0.1); add(s.core, s.wood);
    add(s.pin, s.brass, GAP / 2 + 0.2);
    this.roll = new THREE.Mesh(s.roll, new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, sheen: 0.35, sheenRoughness: 0.5, normalMap: s.tape, normalScale: new THREE.Vector2(0.3, 0.3) }));
    this.roll.castShadow = this.roll.receiveShadow = true;
    this.spin.add(this.roll);
    this.root.add(this.spin);
    this.goal.set(color); this.roll.material.color.set(color);
  }
  dye(color: string): void { this.goal.set(color); }
  set(at: { x: number; y: number; z?: number; scale: number; rx: number; ry: number }, fill: number, dt: number): void {
    this.root.position.set(at.x, at.y, at.z ?? 0);
    this.root.scale.setScalar(at.scale);
    this.root.rotation.set(at.rx, at.ry, 0);
    this.roll.scale.set(fill, fill, 1);
    this.roll.material.color.lerp(this.goal, 1 - Math.exp(-dt * 7));
  }
  rotate(angle: number): void { this.spin.rotation.z = angle; }
}
