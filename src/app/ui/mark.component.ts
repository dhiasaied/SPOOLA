import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** The SPOOLA mark: a spool seen from the side, with three turns of tape. */
@Component({
  selector: 'sp-mark',
  template: `
    <svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" aria-hidden="true" [class.busy]="busy()">
      <path d="M5.5 5.5h21M5.5 26.5h21" stroke="currentColor" stroke-width="3" />
      <path class="t" d="M9.5 13 22.5 10.4M9.5 17.6 22.5 15M9.5 22.2 22.5 19.6" stroke="currentColor" stroke-width="3.3" />
    </svg>
  `,
  styles: `
    :host { display: inline-block; width: 30px; height: 30px; }
    svg { width: 100%; height: 100%; }
    .busy .t { stroke-dasharray: 14; animation: wind 1.2s var(--ease) infinite alternate; }
    @keyframes wind { from { stroke-dashoffset: 14; } to { stroke-dashoffset: 0; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MarkComponent { readonly busy = input(false); }
