import { afterNextRender, ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, effect, ElementRef, inject, viewChild } from '@angular/core';
import { beforeRender, extend, injectStore, NgtArgs } from 'angular-three';
import { NgtCanvas } from 'angular-three/dom';
import * as THREE from 'three';
import { StageService } from './stage.service';

extend({ Mesh: THREE.Mesh, Group: THREE.Group, HemisphereLight: THREE.HemisphereLight, DirectionalLight: THREE.DirectionalLight, SpotLight: THREE.SpotLight });

/** Studio environment: a dark room with three soft boxes, which draw the long highlights on the tape. */
function studio(gl: THREE.WebGLRenderer): THREE.Texture {
  const room = new THREE.Scene(), geo = new THREE.BoxGeometry(1, 1, 1);
  room.add(new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.MeshBasicMaterial({ color: '#17171a', side: THREE.BackSide })));
  const light = (x: number, y: number, z: number, w: number, h: number, power: number) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(power) }));
    m.position.set(x, y, z); m.scale.set(w, h, 0.2); m.lookAt(0, 0, 0); room.add(m);
  };
  light(-9, 11, 9, 9, 4, 7); light(13, 4, 5, 2.4, 13, 6); light(-14, -3, 1, 2, 12, 3); light(0, -12, 7, 14, 1.6, 2.4); light(3, 9, -12, 14, 3, 6);
  const pmrem = new THREE.PMREMGenerator(gl), texture = pmrem.fromScene(room, 0.025).texture;
  pmrem.dispose(); geo.dispose();
  return texture;
}

@Component({
  selector: 'sp-scene',
  template: `
    <ngt-hemisphere-light [intensity]="0.5" color="#ffffff" groundColor="#3a3a44" />
    <ngt-directional-light #key [intensity]="2.3" color="#fff4e6" [position]="[-5, 9, 13]" [castShadow]="true" />
    <ngt-directional-light [intensity]="1.1" color="#cfdcff" [position]="[9, 3, -4]" />
    <ngt-group>
      @for (s of stage.strands; track s.index) {
        <ngt-mesh #tape [geometry]="s.geometry" [material]="s.material" [castShadow]="true" [receiveShadow]="true" [frustumCulled]="false" />
      }
    </ngt-group>
    <ngt-primitive *args="[stage.spool.root]" />
    @for (s of stage.rack; track $index) { <ngt-primitive *args="[s.root]" /> }
  `,
  imports: [NgtArgs],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SceneComponent {
  protected readonly stage = inject(StageService);
  private readonly store = injectStore();
  private readonly key = viewChild.required<ElementRef<THREE.DirectionalLight>>('key');

  constructor() {
    const meshes: THREE.Mesh[] = [];
    afterNextRender(() => {
      const { gl, scene } = this.store.snapshot;
      gl.toneMapping = THREE.NeutralToneMapping;
      gl.shadowMap.type = THREE.PCFShadowMap;
      scene.environment = studio(gl);
      scene.environmentIntensity = 0.62;
      const key = this.key().nativeElement, c = key.shadow.camera;
      key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; key.shadow.intensity = 0.85;
      c.left = -12; c.right = 12; c.top = 8; c.bottom = -8; c.near = 2; c.far = 34; c.updateProjectionMatrix();
      const own = new Map(this.stage.strands.map((s) => [s.geometry as THREE.BufferGeometry, s]));
      scene.traverse((o) => { const m = o as THREE.Mesh, s = own.get(m.geometry); if (s) meshes[s.index] = m; });
    });
    let warm = 0;
    // A positive priority hands rendering over to this callback.
    beforeRender(({ gl, scene, camera, size, delta }) => {
      if (!this.stage.tick(delta, gl, camera as THREE.PerspectiveCamera, size)) return;
      for (const s of this.stage.strands) if (meshes[s.index]) meshes[s.index].visible = s.visible;
      if (!warm) this.compile(gl, scene, camera);
      gl.render(scene, camera);
      if (++warm === 3) this.stage.ready.set(true);
    }, { priority: 1 });
  }

  /** Builds every shader while the page loads, so the first spool does not stall the scroll. */
  private compile(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void {
    const roots = [this.stage.spool.root, ...this.stage.rack.map((s) => s.root)], seen = roots.map((r) => r.visible);
    roots.forEach((r) => (r.visible = true));
    gl.compile(scene, camera);
    roots.forEach((r, i) => (r.visible = seen[i]));
  }
}

/** The one canvas of the site. It stays behind every page and never takes the pointer itself. */
@Component({
  selector: 'sp-stage',
  template: `
    <ngt-canvas [shadows]="true" [dpr]="1" [camera]="{ fov: 30, near: 4, far: 40, position: [0, 0, 18.66] }" [gl]="{ antialias: true, alpha: true, powerPreference: 'high-performance' }">
      <sp-scene *canvasContent />
    </ngt-canvas>
  `,
  styles: `:host { position: fixed; inset: 0; z-index: 0; pointer-events: none; } ngt-canvas { display: block; width: 100%; height: 100%; }`,
  imports: [NgtCanvas, SceneComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class StageComponent {
  constructor() {
    const stage = inject(StageService), off = new AbortController(), o = { signal: off.signal };
    // Only an empty part of the page (marked data-air) lets the pointer through to the ribbons.
    const air = (e: Event) => e.target instanceof Element && (e.target === document.documentElement || !!e.target.closest('[data-air]')) && !e.target.closest('a,button,input,textarea,label,[data-solid]');
    effect(() => { document.documentElement.style.cursor = stage.cursor(); document.documentElement.classList.toggle('holding', stage.holding()); });
    window.addEventListener('pointermove', (e) => { const t = e.pointerType !== 'mouse'; if (t && !stage.holding()) return; stage.move(e.clientX, e.clientY, t, air(e)); }, { ...o, passive: true });
    window.addEventListener('pointerdown', (e) => { if (e.button === 0 && air(e) && stage.press(e.clientX, e.clientY, e.pointerType !== 'mouse') && e.pointerType === 'mouse') e.preventDefault(); }, o);
    window.addEventListener('pointerup', () => { stage.release(); }, o);
    window.addEventListener('pointercancel', () => stage.release(true), o);
    document.documentElement.addEventListener('pointerleave', () => stage.leave(), o);
    inject(DestroyRef).onDestroy(() => off.abort());
  }
}
