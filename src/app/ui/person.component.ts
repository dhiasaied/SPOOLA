import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { compact, followers } from '../core/feed';
import { FeedService } from '../core/feed.service';
import type { Person } from '../core/models';
import { AvatarComponent } from './avatar.component';

@Component({
  selector: 'sp-person',
  template: `
    @let p = person();
    <a [routerLink]="['/spool', p.handle]"><sp-avatar [person]="p" /><span><b>{{ p.handle }}</b><span class="bio">{{ p.bio }}</span><small>{{ short(count(feed.state(), p)) }} followers</small></span></a>
    @if (p.handle !== feed.me().handle) { <button class="btn small" [class.line]="feed.follows(p.handle)" [attr.aria-pressed]="feed.follows(p.handle)" (click)="feed.follow(p.handle)">{{ feed.follows(p.handle) ? 'Following' : 'Follow' }}</button> }
  `,
  styles: `
    :host { display: flex; align-items: center; gap: 14px; padding: 14px 22px; border-bottom: 1px solid var(--line); }
    a { display: flex; gap: 12px; flex: 1; min-width: 0; }
    a > span { display: grid; min-width: 0; }
    a:hover b { text-decoration: underline; text-underline-offset: 3px; }
    .bio, small { color: var(--soft); font-size: 15px; }
    small { font-size: 14px; }
    @media (max-width: 760px) { :host { padding: 12px 16px; } }
  `,
  imports: [RouterLink, AvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PersonComponent {
  readonly person = input.required<Person>();
  protected readonly feed = inject(FeedService);
  protected readonly short = compact;
  protected readonly count = followers;
}
