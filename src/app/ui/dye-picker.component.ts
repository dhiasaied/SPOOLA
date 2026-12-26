import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DYES } from '../core/dyes';
import { FeedService } from '../core/feed.service';

@Component({
  selector: 'sp-dye-picker',
  template: `
    <fieldset>
      <legend class="sr">Colour of your ribbon</legend>
      @for (d of dyes; track d.id) {
        <label [class.on]="feed.me().dye === d.id">
          <input class="sr" type="radio" name="dye" [value]="d.id" [checked]="feed.me().dye === d.id" (change)="feed.edit({ dye: d.id })" />
          <i [style.background]="d.color"></i><span>{{ d.name }}</span>
        </label>
      }
    </fieldset>
  `,
  styles: `
    fieldset { display: flex; flex-wrap: wrap; justify-content: inherit; gap: 8px; margin: 0; padding: 0; border: 0; }
    label { position: relative; display: flex; align-items: center; gap: 9px; min-height: 44px; padding: 0 15px 0 11px; border-radius: 12px; background: var(--card); box-shadow: inset 0 0 0 1px var(--line); color: var(--soft); font-weight: 600; font-size: 15px; cursor: pointer; transition: color .2s, box-shadow .2s; }
    label:hover { color: var(--text); }
    label.on { color: var(--text); box-shadow: inset 0 0 0 2px var(--text); }
    label:has(:focus-visible) { outline: 2px solid var(--text); outline-offset: 3px; }
    i { width: 20px; height: 20px; border-radius: 6px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DyePickerComponent { protected readonly feed = inject(FeedService); protected readonly dyes = DYES; }
