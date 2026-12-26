import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import gsap from 'gsap';
import * as rules from '../core/feed';
import { FeedService } from '../core/feed.service';
import type { Post } from '../core/models';
import { StageService } from '../stage/stage.service';
import { AvatarComponent } from './avatar.component';
import { IconComponent } from './icon.component';

/** One post in a list. Hovering it lifts its ribbon, and the other way round. */
@Component({
  selector: 'sp-post',
  template: `
    @let p = post(); @let who = feed.person(p.author);
    <article [class.lit]="stage.hovered() === p.id" [class.big]="big()" (click)="open($event)" [attr.aria-label]="'Post by ' + who.name">
      <div class="side">
        <a [routerLink]="['/spool', p.author]" [attr.aria-label]="who.name"><sp-avatar [person]="who" /></a>
        @if (line()) { <i class="wire" [style.background]="feed.dye(p.author).color"></i> }
      </div>
      <div class="main">
        <header>
          <a class="name" [routerLink]="['/spool', p.author]">{{ who.handle }}</a>
          @if (p.topic; as t) { <span class="sep" aria-hidden="true">›</span><a class="topic" routerLink="/feed" [queryParams]="{ topic: t }">{{ t }}</a> }
          <a class="time" [routerLink]="['/post', p.id]"><time [attr.datetime]="iso()">{{ ago() }}</time></a>
        </header>
        @if (context() && parent(); as up) { <a class="to" [routerLink]="['/post', up.id]">Reply to {{ up.author }}</a> }
        <p>{{ p.text }}</p>
        <footer>
          <button class="act like" [class.on]="liked()" [attr.aria-pressed]="liked()" [attr.aria-label]="'Like, ' + likes()" (click)="like($event)"><sp-icon name="heart" [solid]="liked()" /><span>{{ likes() ? short(likes()) : '' }}</span></button>
          <button class="act" [attr.aria-label]="'Reply, ' + replies()" (click)="feed.composing.set({ parent: p.id })"><sp-icon name="reply" /><span>{{ replies() ? short(replies()) : '' }}</span></button>
          <button class="act" [class.on]="reposted()" [attr.aria-pressed]="reposted()" [attr.aria-label]="'Repost, ' + reposts()" (click)="repost($event)"><sp-icon name="repost" /><span>{{ reposts() ? short(reposts()) : '' }}</span></button>
          <button class="act" [class.on]="saved()" [attr.aria-pressed]="saved()" aria-label="Save" (click)="save($event)"><sp-icon name="save" [solid]="saved()" /></button>
          <button class="act" aria-label="Copy link" (click)="copy()"><sp-icon name="link" /></button>
          @if (p.author === feed.me().handle) { <button class="act end" aria-label="Delete post" (click)="erase()"><sp-icon name="trash" /></button> }
        </footer>
      </div>
    </article>
  `,
  styles: `
    :host { display: block; border-bottom: 1px solid var(--line); }
    :host(.joined) { border-bottom: 0; }
    article { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 12px; padding: 16px 22px 8px; cursor: pointer; transition: background-color .25s; }
    article.lit { background: var(--lift); }
    .side { display: grid; grid-template-rows: auto 1fr; justify-items: center; gap: 8px; }
    .side a { border-radius: 50%; }
    .wire { width: 3px; border-radius: 3px; min-height: 16px; margin-bottom: -14px; }
    header { display: flex; align-items: baseline; gap: 7px; min-width: 0; }
    .name { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .name:hover, .topic:hover, .to:hover, .time:hover { text-decoration: underline; text-underline-offset: 3px; }
    .topic { font-weight: 600; white-space: nowrap; }
    .sep, .time, .to { color: var(--soft); }
    .time { font-size: 15px; white-space: nowrap; }
    .to { display: inline-block; font-size: 15px; }
    p { margin-top: 2px; white-space: pre-line; overflow-wrap: anywhere; }
    .big p { font-size: 21px; line-height: 1.36; margin-top: 4px; text-wrap: pretty; }
    footer { display: flex; margin: 4px 0 0 -11px; }
    .act { display: inline-flex; align-items: center; gap: 6px; min-width: 44px; min-height: 42px; padding: 0 11px; border-radius: 12px; color: var(--soft); font-size: 14px; transition: color .2s, background-color .2s; }
    .act:hover { background: var(--lift); color: var(--text); }
    .lit .act:hover { background: var(--line); }
    .act.on { color: var(--text); }
    .like.on { color: #f2577f; }
    [data-theme="light"] .like.on { color: #c92a54; }
    .act sp-icon { width: 21px; height: 21px; }
    .end { margin-left: auto; }
    .end:hover { color: var(--bad); }
    @media (max-width: 760px) { article { padding: 14px 16px 6px; } .act { padding: 0 9px; } footer { margin-left: -9px; } }
    @media (max-width: 360px) { .act { min-width: 36px; padding: 0 7px; } }
  `,
  imports: [RouterLink, AvatarComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(pointerenter)': 'hover($event)', '(pointerleave)': 'stage.focus = null' },
})
export class PostComponent {
  readonly post = input.required<Post>();
  readonly big = input(false);
  /** Draws the wire down to the next post of the SPOOLA. */
  readonly line = input(false);
  readonly context = input(true);

  protected readonly feed = inject(FeedService);
  protected readonly stage = inject(StageService);
  private readonly router = inject(Router);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly short = rules.compact;
  protected readonly parent = computed(() => { const id = this.post().parent; return id ? rules.post(this.feed.state(), id) : undefined; });
  protected readonly likes = computed(() => rules.likes(this.feed.state(), this.post()));
  protected readonly reposts = computed(() => rules.reposts(this.feed.state(), this.post()));
  protected readonly replies = computed(() => rules.replyCount(this.feed.state(), this.post().id));
  protected readonly liked = computed(() => this.feed.has('liked', this.post().id));
  protected readonly reposted = computed(() => this.feed.has('reposted', this.post().id));
  protected readonly saved = computed(() => this.feed.has('saved', this.post().id));
  protected readonly ago = computed(() => rules.ago(this.post().at, this.feed.now()));
  protected readonly iso = computed(() => new Date(this.post().at).toISOString());

  protected hover(e: Event): void { if ((e as PointerEvent).pointerType === 'mouse') this.stage.focus = this.post().id; }
  protected open(e: Event): void {
    if ((e.target as Element).closest('a,button') || getSelection()?.toString()) return;
    this.router.navigate(['/post', this.post().id]);
  }
  protected like(e: Event): void { this.pop(e, { scale: 0.55 }); this.feed.mark('liked', this.post().id); }
  protected repost(e: Event): void { this.pop(e, { rotation: -180 }); this.feed.mark('reposted', this.post().id); this.feed.say(this.reposted() ? 'Reposted' : 'Repost removed'); }
  protected save(e: Event): void { this.pop(e, { y: -7 }); this.feed.mark('saved', this.post().id); this.feed.say(this.saved() ? 'Saved' : 'Removed from saved'); }
  private pop(e: Event, from: gsap.TweenVars): void {
    if (this.stage.still) return;
    gsap.from((e.currentTarget as Element).querySelector('sp-icon'), { ...from, duration: 0.6, ease: 'back.out(3)', clearProps: 'transform', overwrite: true });
  }
  protected async copy(): Promise<void> {
    const url = `${location.href.split('#')[0]}#/post/${this.post().id}`;
    try { await navigator.clipboard.writeText(url); this.feed.say('Link copied'); } catch { this.feed.say('Copying is blocked in this browser'); }
  }
  protected erase(): void {
    const id = this.post().id, here = this.router.url.startsWith(`/post/${id}`), up = this.post().parent;
    this.stage.focus = null;
    if (here) this.router.navigate(up ? ['/post', up] : ['/feed']).then(() => this.feed.remove(id)); else this.feed.remove(id);
  }
  /** Scrolls here and flashes, after a click on the ribbon. */
  reveal(): void { this.el.nativeElement.scrollIntoView({ block: 'center', behavior: this.stage.still ? 'auto' : 'smooth' }); }
}
