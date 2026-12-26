import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import * as rules from '../core/feed';
import { FeedService } from '../core/feed.service';
import type { Notice } from '../core/models';
import { PageService } from '../stage/page.service';
import { StageService } from '../stage/stage.service';
import { AvatarComponent } from '../ui/avatar.component';
import { HeadComponent } from '../ui/head.component';

const SAYS: Record<Notice['kind'], string> = { reply: 'replied to you', like: 'liked your post', repost: 'reposted you', follow: 'followed you' };

@Component({
  selector: 'sp-activity',
  template: `
    <sp-head text="Activity" />
    <ul>
      @for (n of notices(); track n.id) {
        @let who = feed.person(n.who);
        <li [class.new]="n.at > since">
          <a [routerLink]="n.post ? ['/post', n.post] : ['/spool', n.who]">
            <sp-avatar [person]="who" />
            <span><b>{{ who.handle }}</b>&ngsp;<span class="soft">{{ says[n.kind] }} · {{ ago(n.at, feed.now()) }}</span>@if (text(n); as t) { <span class="text">{{ t }}</span> }</span>
          </a>
          @if (n.kind === 'follow') { <button class="btn small" [class.line]="feed.follows(n.who)" [attr.aria-pressed]="feed.follows(n.who)" (click)="feed.follow(n.who)">{{ feed.follows(n.who) ? 'Following' : 'Follow back' }}</button> }
        </li>
      } @empty { <li class="empty"><strong>Quiet so far</strong>Replies and likes will show up here.</li> }
    </ul>
  `,
  styles: `
    li:not(.empty) { display: flex; align-items: center; gap: 14px; padding: 16px 22px; border-bottom: 1px solid var(--line); transition: background-color .2s; }
    li:not(.empty):hover, li.new { background: var(--lift); }
    a { display: flex; gap: 12px; flex: 1; min-width: 0; }
    .soft { color: var(--soft); }
    .text { display: block; margin-top: 2px; }
    @media (max-width: 760px) { li:not(.empty) { padding: 14px 16px; } }
  `,
  imports: [HeadComponent, AvatarComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActivityComponent {
  protected readonly feed = inject(FeedService);
  protected readonly says = SAYS;
  protected readonly ago = rules.ago;
  protected readonly since = this.feed.state().seen;
  protected readonly notices = computed(() => [...this.feed.state().notices].sort((a, b) => b.at - a.at));

  constructor() {
    // Your ribbon, plaited with the latest two people who answered.
    const page = inject(PageService), others = this.notices().filter((n) => n.kind === 'reply' && n.post && n.who !== this.feed.me().handle).slice(0, 2);
    const mine = rules.feed(this.feed.state(), 'all').find((p) => p.author === this.feed.me().handle);
    const lines = others.flatMap((n) => { const p = rules.post(this.feed.state(), n.post!); return p ? [page.line(p)] : []; });
    while (lines.length < 2) lines.push({ text: 'Waiting for an answer', dye: page.mine().dye });
    inject(StageService).fill = 1;
    page.show('braid', [mine ? page.line(mine) : page.mine(), ...lines]);
    this.feed.read();
    inject(DestroyRef).onDestroy(() => this.feed.read());
  }
  protected text(n: Notice): string { return (n.post && rules.post(this.feed.state(), n.post)?.text) || ''; }
}
