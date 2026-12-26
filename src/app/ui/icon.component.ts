import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const PATHS = {
  home: 'M4 11.2 12 4.5l8 6.7V19a1.5 1.5 0 0 1-1.5 1.5H15V15a3 3 0 0 0-6 0v5.5H5.5A1.5 1.5 0 0 1 4 19Z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16.2 16.2 20.5 20.5',
  plus: 'M12 5v14M5 12h14',
  heart: 'M12 20S4 15.2 4 9.4A4.3 4.3 0 0 1 8.3 5C10 5 11.3 6 12 7.3 12.7 6 14 5 15.7 5A4.3 4.3 0 0 1 20 9.4C20 15.2 12 20 12 20Z',
  person: 'M12 11.5a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4ZM4.5 20c.6-3.6 3.7-5.5 7.5-5.5s6.9 1.9 7.5 5.5',
  reply: 'M20.3 12a8.3 8.3 0 1 0-3.3 6.6l3.2.9-.9-3.2a8.3 8.3 0 0 0 1-4.3Z',
  repost: 'M17 3.5 20 6.5l-3 3M4 11V9.5a3 3 0 0 1 3-3h13M7 20.5l-3-3 3-3M20 13v1.5a3 3 0 0 1-3 3H4',
  save: 'M6 4.5h12v15.5l-6-4.5L6 20Z',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1',
  trash: 'M5 7h14M10 4h4M7 7l.8 12.5h8.4L17 7M10.5 11v5M13.5 11v5',
  back: 'M19 12H5M11 6l-6 6 6 6',
  close: 'M6 6l12 12M18 6 6 18',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  moon: 'M20 14.5A8.3 8.3 0 0 1 9.5 4 8.3 8.3 0 1 0 20 14.5Z',
  down: 'M12 5v14M6 13l6 6 6-6',
} as const;
export type IconName = keyof typeof PATHS;

@Component({
  selector: 'sp-icon',
  template: `<svg viewBox="0 0 24 24" [attr.fill]="solid() ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="d()" /></svg>`,
  styles: `:host { display: inline-block; width: 24px; height: 24px; flex: none; } svg { width: 100%; height: 100%; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconComponent {
  readonly name = input.required<IconName>();
  readonly solid = input(false);
  protected readonly d = computed(() => PATHS[this.name()]);
}
