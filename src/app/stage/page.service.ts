import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { dyeOf } from '../core/dyes';
import { FeedService } from '../core/feed.service';
import type { Post } from '../core/models';
import type { FormationId } from '../strands/formations';
import { Line, StageService } from './stage.service';

/** Links the open page to the ribbons: which formation, which texts, and what a click on a ribbon does. */
@Injectable({ providedIn: 'root' })
export class PageService {
  private readonly stage = inject(StageService);
  private readonly feed = inject(FeedService);
  private readonly router = inject(Router);
  readonly formation = signal<FormationId>('wall');
  private lines: (Line | null)[] = [];
  private open: ((key: string) => void) | null = null;

  show(id: FormationId, lines: (Line | null)[], open: ((key: string) => void) | null = null): void {
    this.lines = lines;
    this.open = open;
    this.formation.set(id);
    if (!this.feed.composing()) this.print();
  }
  print(): void { this.stage.print(this.lines); if (this.lines[0]) this.stage.spool.dye(this.lines[0].dye.color); }
  line(p: Post): Line { return { text: p.text, dye: this.feed.dye(p.author), key: p.id }; }
  mine(text = 'Your ribbon'): Line { return { text, dye: dyeOf(this.feed.me().dye) }; }
  pick(key: string): void { if (this.open) this.open(key); else this.router.navigate(['/post', key]); }
}
