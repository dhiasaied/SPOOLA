import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, viewChild } from '@angular/core';
import { NavigationStart, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FeedService } from '../core/feed.service';
import { PageService } from '../stage/page.service';
import { StageService } from '../stage/stage.service';
import { ComposerComponent } from './composer.component';
import { IconComponent } from './icon.component';
import { MarkComponent } from './mark.component';

/** Frame of the feed pages: navigation, one column of text, and an empty space for the ribbons. */
@Component({
  selector: 'sp-shell',
  template: `
    <a class="skip" href="#column" (click)="skip($event)">Skip to content</a>
    <nav aria-label="Main">
      <a class="brand" routerLink="/" aria-label="SPOOLA, welcome page"><sp-mark /><b>spoola</b></a>
      <a class="item" routerLink="/feed" routerLinkActive="on" ariaCurrentWhenActive="page"><sp-icon name="home" /><span>Feed</span></a>
      <a class="item" routerLink="/search" routerLinkActive="on" ariaCurrentWhenActive="page"><sp-icon name="search" /><span>Search</span></a>
      <button class="item add" (click)="feed.composing.set({})"><sp-icon name="plus" /><span>New post</span></button>
      <a class="item" routerLink="/activity" routerLinkActive="on" ariaCurrentWhenActive="page"><sp-icon name="heart" /><span>Activity</span>@if (feed.unread(); as n) { <i class="dot"><span class="sr">{{ n }} new</span></i> }</a>
      <a class="item" [routerLink]="['/spool', feed.me().handle]" routerLinkActive="on" ariaCurrentWhenActive="page"><sp-icon name="person" /><span>Your spool</span></a>
      <button class="item theme" (click)="feed.toggleTheme()"><sp-icon [name]="feed.theme() === 'dark' ? 'sun' : 'moon'" /><span>{{ feed.theme() === 'dark' ? 'Light mode' : 'Dark mode' }}</span></button>
    </nav>
    <div #slot class="slot" data-air></div>
    <main #column id="column" tabindex="-1" data-solid><router-outlet /></main>
    @if (feed.composing()) { <sp-composer /> }
  `,
  styles: `
    :host { --nav: 232px; --column-x: var(--nav); display: grid; grid-template-columns: var(--nav) minmax(0, 620px) minmax(0, 1fr); min-height: 100dvh; position: relative; z-index: 1; pointer-events: none; }
    :host > * { pointer-events: auto; }
    .skip { position: fixed; z-index: 60; top: 8px; left: 8px; padding: 10px 16px; border-radius: 10px; background: var(--solid); color: var(--on-solid); transform: translateY(-200%); }
    .skip:focus { transform: none; }
    nav { grid-column: 1; grid-row: 1; position: sticky; top: 0; height: 100dvh; display: flex; flex-direction: column; gap: 4px; padding: 20px 14px; background: var(--bg); transition: background-color .4s; }
    .brand { display: flex; align-items: center; gap: 10px; padding: 6px 12px 22px; font-size: 25px; letter-spacing: -.035em; }
    .item { position: relative; display: flex; align-items: center; gap: 14px; min-height: 48px; padding: 0 14px; border-radius: 12px; font-weight: 600; text-align: left; color: var(--soft); transition: background-color .2s, color .2s; }
    .item:hover { background: var(--card); color: var(--text); }
    .item.on { color: var(--text); background: var(--card); }
    .theme { margin-top: auto; }
    .dot { position: absolute; left: 32px; top: 11px; width: 9px; height: 9px; border-radius: 50%; background: #f2577f; box-shadow: 0 0 0 3px var(--bg); }
    main { grid-column: 2; grid-row: 1; min-height: 100dvh; background: var(--card); border-inline: 1px solid var(--line); outline: none; transition: background-color .4s; }
    .slot { grid-column: 3; grid-row: 1; position: sticky; top: 0; height: 100dvh; touch-action: pan-y; }
    @media (min-width: 1700px) { :host { --nav: 300px; --column-x: 300px; } nav { padding-left: 60px; } }
    @media (max-width: 1240px) { :host { --nav: 76px; } nav { align-items: center; } .item { width: 52px; padding: 0; justify-content: center; } .item > span, .brand b { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); } .brand { padding: 6px 0 22px; } }
    @media (max-width: 1099px) {
      :host { grid-template-columns: var(--nav) minmax(0, 1fr); grid-template-rows: 32dvh auto; }
      nav { grid-row: 1 / 3; }
      .slot { grid-column: 2; grid-row: 1; position: static; height: auto; }
      main { grid-column: 2; grid-row: 2; border-radius: 24px 24px 0 0; border-top: 1px solid var(--line); min-height: 70dvh; }
      :host-context(html.composing) main { visibility: hidden; }
    }
    @media (max-width: 760px) {
      :host { display: block; padding-bottom: calc(64px + env(safe-area-inset-bottom)); }
      .slot { height: 30dvh; }
      main { border-inline: 0; }
      nav { position: fixed; z-index: 20; inset: auto 0 0; height: calc(64px + env(safe-area-inset-bottom)); flex-direction: row; justify-content: space-around; padding: 6px 8px env(safe-area-inset-bottom); border-top: 1px solid var(--line); }
      .brand, .theme { display: none; }
      .item, .item.on { background: none; }
      .add { background: var(--lift) !important; color: var(--text); width: 64px; }
      .dot { left: 31px; }
    }
  `,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent, MarkComponent, ComposerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShellComponent {
  protected readonly feed = inject(FeedService);
  private readonly stage = inject(StageService);
  private readonly page = inject(PageService);
  private readonly router = inject(Router);
  private readonly slot = viewChild.required<ElementRef<HTMLElement>>('slot');
  private readonly column = viewChild.required<ElementRef<HTMLElement>>('column');

  constructor() {
    const off = new AbortController();
    afterNextRender(() => (this.stage.slot = this.slot().nativeElement));
    effect(() => {
      const writing = !!this.feed.composing(), id = this.page.formation();
      document.documentElement.classList.toggle('composing', writing);
      this.stage.go(writing ? 'draft' : id, this.stage.slotBox, 1.3);
      if (!writing) this.page.print();
      this.watch();
    });
    this.stage.onPick = (key) => this.page.pick(key);
    this.stage.onSpool = null;
    const nav = this.router.events.subscribe((e) => { if (e instanceof NavigationStart) this.feed.composing.set(null); });
    let last = scrollY;
    addEventListener('scroll', () => { this.stage.breeze(scrollY - last); last = scrollY; this.watch(); }, { passive: true, signal: off.signal });
    addEventListener('resize', () => this.watch(), { signal: off.signal });
    addEventListener('keydown', (e) => this.keys(e), { signal: off.signal });
    inject(DestroyRef).onDestroy(() => {
      off.abort(); nav.unsubscribe();
      Object.assign(this.stage, { slot: null, onPick: null, focus: null, paused: false });
      document.documentElement.classList.remove('composing');
      this.feed.composing.set(null);
    });
  }

  /** No frames are drawn while the column covers the ribbons. */
  private watch(): void { const r = this.stage.slot?.getBoundingClientRect(); this.stage.paused = !!r && r.bottom < 0 && !this.feed.composing(); }

  protected skip(e: Event): void { e.preventDefault(); this.column().nativeElement.focus(); }
  private keys(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey || this.feed.composing() || (e.target as Element).closest('input,textarea,[contenteditable]')) return;
    if (e.key === 'n') { e.preventDefault(); this.feed.composing.set({}); }
    if (e.key === '/') { e.preventDefault(); this.router.navigate(['/search']); }
  }
}
