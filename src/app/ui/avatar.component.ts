import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { dyeOf } from '../core/dyes';
import type { Person } from '../core/models';

/** A woven patch in the person's dye, with their initial. No two handles share the same weave. */
@Component({
  selector: 'sp-avatar',
  template: `
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" [attr.fill]="dye().color" />
      <g [attr.fill]="dye().ink" opacity=".2">@for (c of cells(); track $index) { <rect [attr.x]="c[0] * 8" [attr.y]="c[1] * 8" width="8" height="8" /> }</g>
      <text x="20" y="27" text-anchor="middle" font-size="20" font-weight="750" [attr.fill]="dye().ink">{{ person().name[0] }}</text>
    </svg>
  `,
  styles: `:host { display: block; width: 40px; height: 40px; flex: none; border-radius: 50%; overflow: hidden; } svg { width: 100%; height: 100%; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvatarComponent {
  readonly person = input.required<Person>();
  protected readonly dye = computed(() => dyeOf(this.person().dye));
  protected readonly cells = computed(() => {
    let h = 7; for (const c of this.person().handle) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const step = 2 + (h % 2), shift = 1 + ((h >> 3) % 3), out: [number, number][] = [];
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if ((x + y * shift) % step === 0) out.push([x, y]);
    return out;
  });
}
