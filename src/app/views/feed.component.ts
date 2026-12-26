import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, input, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import * as rules from '../core/feed';
import { FeedService } from '../core/feed.service';
import type { Tab } from '../core/models';
import { PageService } from '../stage/page.service';
import type { Line } from '../stage/stage.service';
import { AvatarComponent } from '../ui/avatar.component';
import { HeadComponent } from '../ui/head.component';
import { PostComponent } from '../ui/post.component';

const ROWS = 6;

@Component({
  selector: 'sp-feed',
  template: `
    <sp-head [text]="topic() || 'Feed'" [back]="!!topic()" />
    @if (!topic()) {
      <div class="tabs" role="tablist" aria-label="Which posts">
        @for (t of tabs; track t.id) { <button role="tab" [attr.aria-selected]="tab() === t.id" (click)="tab.set(t.id)">{{ t.name }}</button> }
      </div>
      <div class="ask"><sp-avatar [person]="feed.me()" /><button (click)="feed.composing.set({})">What goes on the ribbon?</button><button class="btn line small" (click)="feed.composing.set({})">Post</button></div>
    }
    @for (p of posts(); track p.id) { <sp-post [post]="p" /> }
    @empty {
      <div class="empty">
        @if (tab() === 'saved') { <strong>Nothing saved yet</strong>Use the bookmark under a post to keep it here. } @else { <strong>No posts here</strong>Follow someone and their ribbons will hang here. }
        <div><button class="btn small" (click)="reset()">See all posts</button></div>
      </div>
    }
  `,
  styles: `
    .ask { display: grid; grid-template-columns: 40px 1fr auto; gap: 12px; align-items: center; padding: 14px 22px; border-bottom: 1px solid var(--line); }
    .ask button:not(.btn) { min-height: 44px; text-align: left; color: var(--soft); cursor: text; }
    @media (max-width: 760px) { .ask { padding: 12px 16px; } }
  `,
  imports: [HeadComponent, AvatarComponent, PostComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeedComponent {
  /** From the address: `?topic=`. */
  readonly topic = input<string>();
  protected readonly feed = inject(FeedService);
  private readonly page = inject(PageService);
  private readonly router = inject(Router);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly tabs: { id: Tab; name: string }[] = [{ id: 'all', name: 'For you' }, { id: 'following', name: 'Following' }, { id: 'saved', name: 'Saved' }];
  protected readonly tab = signal<Tab>('all');
  protected readonly posts = computed(() => rules.feed(this.feed.state(), this.topic() ? 'all' : this.tab(), this.topic()));
  private readonly first = signal(0);

  constructor() {
    // The wall shows the posts around the scroll position. A post keeps its row, so only new ones are printed.
    effect(() => {
      const posts = this.posts(), from = Math.max(0, Math.min(this.first(), posts.length - ROWS)), lines: (Line | null)[] = [this.page.mine()];
      for (let r = 0; r < ROWS; r++) lines.push(null);
      for (let i = from; i < from + ROWS; i++) if (posts.length) lines[1 + (i % ROWS)] = untracked(() => this.page.line(posts[i % posts.length]));
      if (!posts.length) for (let r = 1; r <= ROWS; r++) lines[r] = { text: 'Room for a ribbon', dye: this.page.mine().dye };
      untracked(() => this.page.show('wall', lines));
    });
    const off = new AbortController();
    afterNextRender(() => addEventListener('scroll', () => {
      const all = this.el.nativeElement.querySelectorAll('sp-post');
      for (let i = 0; i < all.length; i++) if (all[i].getBoundingClientRect().bottom > 90) { this.first.set(i); break; }
    }, { passive: true, signal: off.signal }));
    inject(DestroyRef).onDestroy(() => off.abort());
  }
  protected reset(): void { this.tab.set('all'); if (this.topic()) this.router.navigate(['/feed']); }
}
