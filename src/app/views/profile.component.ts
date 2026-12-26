import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import * as rules from '../core/feed';
import { FeedService } from '../core/feed.service';
import { PageService } from '../stage/page.service';
import { StageService } from '../stage/stage.service';
import { AvatarComponent } from '../ui/avatar.component';
import { DyePickerComponent } from '../ui/dye-picker.component';
import { HeadComponent } from '../ui/head.component';
import { PostComponent } from '../ui/post.component';

type Show = 'posts' | 'replies' | 'reposts';

/** A profile is a spool: its tape is the person's posts, and it gets fuller with every one. */
@Component({
  selector: 'sp-profile',
  template: `
    @if (person(); as p) {
      <sp-head [text]="p.handle" [back]="!mine()" />
      <section>
        <div class="who"><div><h2>{{ p.name }}</h2><span class="soft">{{ p.handle }}</span></div><sp-avatar [person]="p" /></div>
        @if (editing()) {
          <form (submit)="keep($event, name.value, bio.value)">
            <label>Name<input #name [value]="p.name" maxlength="40" required /></label>
            <label>Bio<textarea #bio rows="2" maxlength="120" [value]="p.bio"></textarea></label>
            <div class="row"><button class="btn small">Save</button><button type="button" class="btn line small" (click)="editing.set(false)">Cancel</button></div>
          </form>
        } @else {
          <p>{{ p.bio }}</p>
          <p class="soft"><span>{{ short(count(feed.state(), p)) }}</span> followers · <span>{{ total() }}</span> {{ total() === 1 ? 'post' : 'posts' }} on the spool</p>
          @if (mine()) { <button class="btn line small wide" (click)="editing.set(true)">Edit profile</button> }
          @else { <button class="btn small wide" [class.line]="feed.follows(p.handle)" [attr.aria-pressed]="feed.follows(p.handle)" (click)="feed.follow(p.handle)">{{ feed.follows(p.handle) ? 'Following' : 'Follow' }}</button> }
        }
        @if (mine()) { <div class="dyes"><h3>Your dye</h3><sp-dye-picker /></div> }
      </section>
      <div class="tabs" role="tablist" aria-label="What to show">
        @for (t of tabs; track t.id) { <button role="tab" [attr.aria-selected]="show() === t.id" (click)="show.set(t.id)">{{ t.name }}</button> }
      </div>
      @for (x of posts(); track x.id) { <sp-post [post]="x" /> }
      @empty { <div class="empty"><strong>Nothing here yet</strong>{{ mine() ? 'What you write will wind on to this spool.' : 'This part of the spool is still bare.' }}</div> }
    } @else {
      <sp-head text="Spool" [back]="true" />
      <div class="empty"><strong>No spool with that name</strong>Check the spelling or search for the person.<div><a class="btn small" routerLink="/search">Search</a></div></div>
    }
  `,
  styles: `
    section { display: grid; gap: 14px; padding: 22px; }
    .who { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
    .who sp-avatar { width: 76px; height: 76px; }
    h2 { font-size: 26px; line-height: 1.15; letter-spacing: -.02em; }
    h3 { font-size: 15px; margin-bottom: 10px; }
    .soft { color: var(--soft); }
    .wide { width: 100%; }
    .row { display: flex; gap: 8px; }
    form { display: grid; gap: 12px; }
    label { display: grid; gap: 5px; font-size: 14px; font-weight: 600; color: var(--soft); }
    input, textarea { width: 100%; padding: 11px 13px; border: 0; border-radius: 12px; background: var(--bg); box-shadow: inset 0 0 0 1px var(--line); color: var(--text); font-size: 16px; font-weight: 400; resize: none; }
    @media (max-width: 760px) { section { padding: 18px 16px; } }
  `,
  imports: [HeadComponent, AvatarComponent, PostComponent, DyePickerComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileComponent {
  readonly handle = input.required<string>();
  protected readonly feed = inject(FeedService);
  protected readonly short = rules.compact;
  protected readonly count = rules.followers;
  protected readonly tabs: { id: Show; name: string }[] = [{ id: 'posts', name: 'Posts' }, { id: 'replies', name: 'Replies' }, { id: 'reposts', name: 'Reposts' }];
  protected readonly show = linkedSignal<string, Show>({ source: this.handle, computation: () => 'posts' });
  protected readonly editing = signal(false);
  protected readonly person = computed(() => rules.person(this.feed.state(), this.handle()));
  protected readonly mine = computed(() => this.handle() === this.feed.me().handle);
  private readonly own = computed(() => this.feed.state().posts.filter((p) => p.author === this.handle()).sort((a, b) => b.at - a.at));
  protected readonly total = computed(() => this.own().length);
  protected readonly posts = computed(() => {
    const s = this.feed.state();
    if (this.show() === 'reposts') return this.mine() ? s.posts.filter((p) => s.reposted.includes(p.id)).sort((a, b) => b.at - a.at) : [];
    return this.own().filter((p) => (this.show() === 'replies') === !!p.parent);
  });

  constructor() {
    const page = inject(PageService), stage = inject(StageService);
    effect(() => {
      const p = this.person(), own = this.own();
      untracked(() => {
        stage.fill = Math.min(1, 0.12 + own.length * 0.11);
        page.show('spool', [p ? { text: own[0]?.text ?? p.bio, dye: this.feed.dye(p.handle), key: own[0]?.id } : page.mine('No such spool')]);
      });
    });
  }
  protected keep(e: Event, name: string, bio: string): void {
    e.preventDefault();
    if (!name.trim()) return;
    this.feed.edit({ name: name.trim(), bio: bio.trim() });
    this.editing.set(false);
    this.feed.say('Profile saved');
  }
}
