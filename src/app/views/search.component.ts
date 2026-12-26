import { afterNextRender, ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, signal, untracked, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import * as rules from '../core/feed';
import { FeedService } from '../core/feed.service';
import { PageService } from '../stage/page.service';
import { HeadComponent } from '../ui/head.component';
import { IconComponent } from '../ui/icon.component';
import { PersonComponent } from '../ui/person.component';
import { PostComponent } from '../ui/post.component';

@Component({
  selector: 'sp-search',
  template: `
    <sp-head text="Search" />
    <label class="box"><sp-icon name="search" /><span class="sr">Search people and posts</span><input #field type="search" placeholder="People, words, topics" autocomplete="off" (input)="query.set(field.value)" /></label>
    @if (query().trim()) {
      @for (p of found().people; track p.handle) { <sp-person [person]="p" /> }
      @for (p of found().posts; track p.id) { <sp-post [post]="p" /> }
      @if (!found().people.length && !found().posts.length) { <div class="empty"><strong>No match for “{{ query().trim() }}”</strong>Try a shorter word, a name or a topic.</div> }
    } @else {
      <h2>Topics</h2>
      <ul>@for (t of topics(); track t.name) { <li><a routerLink="/feed" [queryParams]="{ topic: t.name }"><b>{{ t.name }}</b><span>{{ t.count }} SPOOLA</span></a></li> }</ul>
      <h2>People</h2>
      @for (p of feed.state().people; track p.handle) { <sp-person [person]="p" /> }
    }
  `,
  styles: `
    .box { display: flex; align-items: center; gap: 10px; margin: 16px 22px; padding: 0 14px; border-radius: 14px; background: var(--bg); box-shadow: inset 0 0 0 1px var(--line); color: var(--soft); }
    .box:focus-within { box-shadow: inset 0 0 0 2px var(--text); }
    input { flex: 1; min-width: 0; height: 50px; border: 0; background: none; outline: none; color: var(--text); font-size: 17px; }
    input::placeholder { color: var(--soft); opacity: 1; }
    h2 { padding: 12px 22px 8px; font-size: 17px; }
    ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; padding: 0 22px 12px; }
    li a { display: grid; padding: 12px 14px; border-radius: 12px; background: var(--lift); transition: background-color .2s; }
    li a:hover { background: var(--line); }
    li span { color: var(--soft); font-size: 14px; }
    @media (max-width: 760px) { .box { margin-inline: 16px; } h2 { padding-inline: 16px; } ul { padding-inline: 16px; } }
  `,
  imports: [HeadComponent, IconComponent, PostComponent, PersonComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchComponent {
  protected readonly feed = inject(FeedService);
  private readonly page = inject(PageService);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  protected readonly query = signal('');
  protected readonly found = computed(() => rules.search(this.feed.state(), this.query()));
  protected readonly topics = computed(() => rules.topics(this.feed.state()));

  constructor() {
    afterNextRender(() => { if (matchMedia('(pointer: fine)').matches) this.field().nativeElement.focus(); });
    effect(() => {
      const hits = this.query().trim() ? this.found().posts : rules.feed(this.feed.state(), 'all');
      untracked(() => this.page.show('wall', [this.page.mine(), ...Array.from({ length: 6 }, (_, i) => (hits.length ? this.page.line(hits[i % hits.length]) : { text: 'No match', dye: this.page.mine().dye }))]));
    });
  }
}
