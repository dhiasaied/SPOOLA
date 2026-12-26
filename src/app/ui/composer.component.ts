import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { dyeOf } from '../core/dyes';
import * as rules from '../core/feed';
import { FeedService } from '../core/feed.service';
import { LIMIT } from '../core/models';
import { StageService } from '../stage/stage.service';
import { AvatarComponent } from './avatar.component';
import { IconComponent } from './icon.component';

/** Writing a post or a reply. The text prints on the lead ribbon as it is typed. */
@Component({
  selector: 'sp-composer',
  template: `
    <dialog #box data-solid [attr.aria-label]="parent() ? 'Reply' : 'New post'" (close)="feed.composing.set(null)" (click)="outside($event)">
      <form (submit)="send($event)">
        <header><button type="button" class="icon-btn" aria-label="Close" (click)="box.close()"><sp-icon name="close" /></button><h2>{{ parent() ? 'Reply' : 'New post' }}</h2></header>
        @if (parent(); as p) { <blockquote><b>{{ p.author }}</b> {{ p.text }}</blockquote> }
        <div class="write">
          <sp-avatar [person]="feed.me()" />
          <div>
            <b>{{ feed.me().handle }}</b>
            <textarea #field rows="3" [maxLength]="limit" [placeholder]="parent() ? 'Loop in your reply' : 'What goes on the ribbon?'" aria-label="Your text" (input)="type($event)" (keydown)="keys($event)"></textarea>
          </div>
        </div>
        <footer><span class="count" [class.low]="left() < 20">{{ left() }}<span class="sr"> characters left</span></span><button class="btn small" [disabled]="!text().trim()">{{ parent() ? 'Reply' : 'Post' }}</button></footer>
      </form>
    </dialog>
  `,
  styles: `
    dialog { width: min(560px, calc(100vw - 32px)); max-height: 80dvh; padding: 0; border: 1px solid var(--line); border-radius: 22px; background: var(--card); color: var(--text); overflow: auto; margin: auto auto auto max(16px, calc(var(--column-x, 24px) + 20px)); }
    dialog[open] { animation: in .45s var(--ease); }
    dialog::backdrop { right: auto; width: calc(var(--column-x, 232px) + 620px); background: rgb(0 0 0 / .45); }
    @keyframes in { from { opacity: 0; transform: translateY(26px) scale(.98); } }
    header { display: grid; grid-template-columns: 44px 1fr 44px; align-items: center; padding: 8px; border-bottom: 1px solid var(--line); }
    h2 { font-size: 17px; text-align: center; }
    blockquote { margin: 16px 20px 0; padding: 12px 14px; border-radius: 12px; background: var(--lift); color: var(--soft); font-size: 15px; }
    blockquote b { color: var(--text); margin-right: 4px; }
    .write { display: grid; grid-template-columns: 40px 1fr; gap: 12px; padding: 18px 20px 0; }
    textarea { display: block; width: 100%; min-height: 88px; max-height: 40dvh; field-sizing: content; padding: 2px 0; border: 0; background: none; resize: none; outline: none; font-size: 17px; }
    textarea::placeholder { color: var(--soft); opacity: 1; }
    footer { display: flex; justify-content: flex-end; align-items: center; gap: 16px; padding: 12px 16px 16px; color: var(--soft); }
    .count { font-variant-numeric: tabular-nums; }
    .low { color: var(--bad); }
    @media (max-width: 1099px) {
      dialog { width: 100%; max-width: none; max-height: 64dvh; margin: auto 0 0; border-radius: 22px 22px 0 0; border-width: 1px 0 0; }
      dialog::backdrop { width: auto; background: none; }
    }
  `,
  imports: [AvatarComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComposerComponent {
  protected readonly feed = inject(FeedService);
  private readonly stage = inject(StageService);
  private readonly router = inject(Router);
  protected readonly box = viewChild.required<ElementRef<HTMLDialogElement>>('box');
  private readonly field = viewChild.required<ElementRef<HTMLTextAreaElement>>('field');
  protected readonly limit = LIMIT;
  protected readonly text = signal('');
  protected readonly left = computed(() => LIMIT - this.text().length);
  protected readonly parent = computed(() => { const id = this.feed.composing()?.parent; return id ? rules.post(this.feed.state(), id) : undefined; });

  constructor() {
    this.print();
    afterNextRender(() => { this.box().nativeElement.showModal(); this.field().nativeElement.focus(); });
    inject(DestroyRef).onDestroy(() => this.stage.draftTop = null);
    this.stage.draftTop = () => this.box().nativeElement.getBoundingClientRect();
  }

  private print(): void { this.stage.lead(this.text().trim() || (this.feed.composing()?.parent ? 'Your reply' : 'Your ribbon'), dyeOf(this.feed.me().dye)); }
  protected type(e: Event): void { this.text.set((e.target as HTMLTextAreaElement).value); this.print(); }
  protected keys(e: KeyboardEvent): void { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) this.send(e); }
  protected outside(e: Event): void { if (e.target === this.box().nativeElement && !this.text().trim()) this.box().nativeElement.close(); }
  protected send(e: Event): void {
    e.preventDefault();
    const parent = this.feed.composing()?.parent, made = this.feed.publish(this.text(), parent);
    if (!made) return;
    this.box().nativeElement.close();
    this.stage.gust();
    this.feed.say(parent ? 'Reply looped in' : 'Posted');
    this.router.navigate(parent ? ['/post', parent] : ['/feed']);
  }
}
