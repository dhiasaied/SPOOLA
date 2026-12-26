import * as THREE from 'three';

const RIBS_PER_WIDTH = 17;

/** Ribs of a woven tape as a normal map: one rib, repeated along the ribbon. */
function ribTexture(): THREE.DataTexture {
  const w = 32, h = 32, data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = (x / w) * Math.PI * 2, warp = Math.sin((y / h) * Math.PI * 8) * 0.12, nx = Math.cos(a) * 0.62, l = Math.hypot(nx, warp, 1), k = (y * w + x) * 4;
    data[k] = ((nx / l) * 0.5 + 0.5) * 255; data[k + 1] = ((warp / l) * 0.5 + 0.5) * 255; data[k + 2] = ((1 / l) * 0.5 + 0.5) * 255; data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, w, h);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
let shared: THREE.DataTexture | null = null;
export const ribs = () => (shared ??= ribTexture());

/** Satin tape. The texture only says where the ink is; cloth and ink colours are uniforms, so they can fade. */
export class RibbonMaterial extends THREE.MeshPhysicalMaterial {
  readonly ribbon = {
    uTint: { value: 0 }, uDim: { value: 0 }, uPrint: { value: 1 },
    uDye: { value: new THREE.Color('#f2577f') }, uDyeInk: { value: new THREE.Color('#1c050b') },
    uCloth: { value: new THREE.Color('#0a0a0b') }, uInk: { value: new THREE.Color('#f6f5f2') },
  };
  constructor() {
    super({ roughness: 0.5, metalness: 0, sheen: 0.35, sheenRoughness: 0.45, sheenColor: new THREE.Color('#ffffff'), envMapIntensity: 1 });
    this.normalMap = ribs().clone();
    this.normalScale.set(0.42, 0.42);
    this.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.ribbon);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uTint, uDim, uPrint; uniform vec3 uDye, uDyeInk, uCloth, uInk;')
        .replace('#include <map_fragment>', `
          float ink = texture2D(map, vMapUv).r * uPrint;
          diffuseColor.rgb = mix(mix(uCloth, uDye, uTint), mix(uInk, uDyeInk, uTint), ink) * (1.0 - uDim);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness + ink * 0.18;');
    };
  }
  override customProgramCacheKey(): string { return 'ribbon'; }
  /** Keeps the ribs the same size whatever the length of the text. */
  ribs(tile: number): void { this.normalMap!.repeat.set(Math.round(tile * RIBS_PER_WIDTH), 4); }
}
export const ribbonMaterial = () => new RibbonMaterial();
