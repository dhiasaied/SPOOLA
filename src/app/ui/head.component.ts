import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { FeedService } from '../core/feed.service';
import { IconComponent } from './icon.component';

/** Title bar of a page. Stays at the top of the column. */
@Component({
  selector: 'sp-head',
  template: `
    @if (back()) { <button class="icon-btn" aria-label="Back" (click)="leave()"><sp-icon name="back" /></button> } @else { <span class="gap"></span> }
    <h1>{{ text() }}</h1>
    <button class="icon-btn theme" [attr.aria-label]="feed.theme() === 'dark' ? 'Light mode' : 'Dark mode'" (click)="feed.toggleTheme()"><sp-icon [name]="feed.theme() === 'dark' ? 'sun' : 'moon'" /></button>
  `,
  styles: `
    :host { position: sticky; top: 0; z-index: 5; display: grid; grid-template-columns: 44px 1fr 44px; align-items: center; min-height: 60px; padding: 0 10px; background: var(--card); border-bottom: 1px solid var(--line); transition: background-color .4s; }
    h1 { font-size: 17px; font-weight: 700; text-align: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .theme { visibility: hidden; }
    @media (max-width: 1099px) { :host { border-radius: 24px 24px 0 0; } }
    @media (max-width: 760px) { .theme { visibility: visible; } }
  `,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeadComponent {
  readonly text = input.required<string>();
  readonly back = input(false);
  protected readonly feed = inject(FeedService);
  private readonly location = inject(Location);
  private readonly router = inject(Router);
  protected leave(): void { if (history.length > 1 && this.router.lastSuccessfulNavigation()?.previousNavigation) this.location.back(); else this.router.navigate(['/feed']); }
}
