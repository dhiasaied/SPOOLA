import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { DYES, dyeOf } from '../core/dyes';
import { FeedService } from '../core/feed.service';
import { Box, StageService } from '../stage/stage.service';
import { DyePickerComponent } from '../ui/dye-picker.component';
import { IconComponent } from '../ui/icon.component';
import { MarkComponent } from '../ui/mark.component';

gsap.registerPlugin(ScrollTrigger);

const SAMPLE = 'Say something worth pulling on';
/** What the other ribbons say on the welcome page. The first two also plait with the lead. */
const VOICES = [
  'The knob was lying', 'I know a bench', 'He bowed, so I opened the doors', 'Come underneath, that is where it is holding on',
  'At 4 am the whole street smells of bread', 'If it has screws, somebody believed in you', 'Does gravity ever get tired?',
  'Not every ribbon needs a bow', 'Tell the bridge thank you', 'Weeds make good honey', 'Trust nothing else',
];

@Component({
  selector: 'sp-welcome',
  templateUrl: './welcome.component.html',
  styleUrl: './welcome.component.css',
  imports: [RouterLink, MarkComponent, IconComponent, DyePickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WelcomeComponent {
  protected readonly feed = inject(FeedService);
  private readonly stage = inject(StageService);
  private readonly router = inject(Router);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  protected readonly text = signal('');
  protected readonly dye = computed(() => dyeOf(this.feed.me().dye));

  constructor() {
    const off = new AbortController(), destroy = inject(DestroyRef);
    this.stage.print([null, ...VOICES.map((text, i) => ({ text, dye: DYES[(i + 1) % DYES.length] }))]);
    effect(() => { this.stage.pick = DYES.indexOf(this.dye()); this.stage.lead(this.text().trim() || SAMPLE, this.dye()); });
    this.stage.onSpool = (i) => this.feed.edit({ dye: DYES[i].id });

    afterNextRender(() => {
      const root = this.el.nativeElement, chapters = [...root.querySelectorAll<HTMLElement>('[data-chapter]')], free = chapters.map((c) => c.querySelector<HTMLElement>('[data-free]'));
      // The free box of a chapter is measured as if the chapter filled the screen, so ribbons do not slide with the page.
      this.stage.tell(chapters.map((c, i) => () => {
        const f = free[i];
        if (!f) return null;
        const a = f.getBoundingClientRect(), y = f.offsetParent === c || f.parentElement === c ? c.getBoundingClientRect().top : f.parentElement!.getBoundingClientRect().top;
        return { left: a.left, right: a.right, top: a.top - y, bottom: a.bottom - y } satisfies Box;
      }));
      const still = this.stage.still, lenis = still ? null : new Lenis({ duration: 1.1 }), glide = gsap.quickTo(this.stage.story, 'value', { duration: still ? 0.01 : 0.7, ease: 'power2.out' });
      const place = () => {
        const mid = innerHeight / 2, at = chapters.map((c) => { const r = c.getBoundingClientRect(); return r.top + r.height / 2 - mid; });
        let v = chapters.length - 1;
        for (let i = 0; i < at.length - 1; i++) if (at[i + 1] > 0) { v = i + Math.max(0, -at[i] / (at[i + 1] - at[i])); break; }
        glide(still ? Math.round(v) : v); // With reduced motion, chapters change in one step.
      };
      const frame = (t: number) => lenis?.raf(t * 1000);
      if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(frame); }
      this.stage.story.value = 0;
      place();
      addEventListener('scroll', place, { passive: true, signal: off.signal });
      addEventListener('resize', place, { signal: off.signal });
      const ctx = gsap.context(() => {
        if (still) return;
        for (const c of chapters.slice(1)) {
          const parts = c.querySelectorAll('[data-in]'), end = c !== chapters[chapters.length - 1];
          gsap.fromTo(parts, { y: 60, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.12, ease: 'power2.out', scrollTrigger: { trigger: c, start: 'top 48%', end: 'top 4%', scrub: 0.4 } });
          if (end) gsap.fromTo(c.querySelector('.copy'), { opacity: 1, y: 0 }, { opacity: 0, y: -50, immediateRender: false, ease: 'power1.in', scrollTrigger: { trigger: c, start: 'bottom 88%', end: 'bottom 52%', scrub: 0.4 } });
        }
        gsap.to(root.querySelector('.hero .copy'), { opacity: 0, y: -70, ease: 'power1.in', scrollTrigger: { trigger: chapters[0], start: 'bottom 88%', end: 'bottom 50%', scrub: 0.4 } });
      }, root);
      destroy.onDestroy(() => { off.abort(); ctx.revert(); gsap.ticker.remove(frame); lenis?.destroy(); this.stage.onSpool = null; });
    });
  }

  protected send(e: Event): void {
    e.preventDefault();
    if (!this.text().trim()) { this.field().nativeElement.focus(); return; }
    this.feed.publish(this.text());
    this.stage.gust();
    this.router.navigate(['/feed']).then(() => this.feed.say('Posted'));
  }
}
