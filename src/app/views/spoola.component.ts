import { ChangeDetectionStrategy, Component, computed, effect, inject, input, untracked, viewChildren } from '@angular/core';
import { RouterLink } from '@angular/router';
import * as rules from '../core/feed';
import { FeedService } from '../core/feed.service';
import { PageService } from '../stage/page.service';
import { STRANDS } from '../strands/formations';
import { AvatarComponent } from '../ui/avatar.component';
import { HeadComponent } from '../ui/head.component';
import { PostComponent } from '../ui/post.component';

@Component({
  selector: 'sp-spoola',
  template: `
    <sp-head text="SPOOLA" [back]="true" />
    @if (root(); as p) {
      @if (up(); as u) { <sp-post class="joined" [post]="u" [line]="true" /> }
      <sp-post [class.joined]="replies().length" [post]="p" [big]="true" [context]="false" [line]="replies().length > 0" />
      @for (r of replies(); track r.id; let last = $last) { <sp-post [class.joined]="!last" [post]="r" [context]="false" [line]="!last" /> }
      <button class="add" (click)="feed.composing.set({ parent: p.id })"><sp-avatar [person]="feed.me()" /><span>Loop in your reply</span></button>
    } @else {
      <div class="empty"><strong>This SPOOLA was cut</strong>The post was deleted or the link is wrong.<div><a class="btn small" routerLink="/feed">Back to the feed</a></div></div>
    }
  `,
  styles: `
    .add { display: flex; align-items: center; gap: 12px; width: 100%; padding: 16px 22px; color: var(--soft); text-align: left; transition: color .2s; }
    .add:hover { color: var(--text); }
    .add:focus-visible { outline-offset: -4px; }
    @media (max-width: 760px) { .add { padding: 14px 16px; } }
  `,
  imports: [HeadComponent, PostComponent, AvatarComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpoolaComponent {
  readonly id = input.required<string>();
  protected readonly feed = inject(FeedService);
  private readonly page = inject(PageService);
  private readonly cards = viewChildren(PostComponent);
  protected readonly root = computed(() => rules.post(this.feed.state(), this.id()));
  protected readonly up = computed(() => { const id = this.root()?.parent; return id ? rules.post(this.feed.state(), id) : undefined; });
  protected readonly replies = computed(() => rules.repliesTo(this.feed.state(), this.id()));

  constructor() {
    effect(() => {
      const root = this.root(), replies = this.replies().slice(-(STRANDS - 1));
      untracked(() => {
        if (!root) return this.page.show('wall', [this.page.mine(), ...Array.from({ length: 6 }, () => ({ text: 'Loose end', dye: this.page.mine().dye }))]);
        this.page.show('spoola', [this.page.line(root), ...replies.map((r) => this.page.line(r))], (key) => this.cards().find((c) => c.post().id === key)?.reveal());
      });
    });
  }
}
