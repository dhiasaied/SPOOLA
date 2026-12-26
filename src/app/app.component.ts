import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FeedService } from './core/feed.service';
import { StageComponent } from './stage/stage.component';
import { StageService } from './stage/stage.service';
import { MarkComponent } from './ui/mark.component';

const hasWebGl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

@Component({
  selector: 'sp-root',
  template: `
    @if (webgl) { <sp-stage /> }
    <router-outlet />
    <div class="veil" [class.gone]="stage.ready() || !webgl" aria-hidden="true"><sp-mark [busy]="true" /></div>
    <div class="live" role="status">
      @if (feed.toast(); as t) {
        <div class="toast"><span>{{ t.text }}</span>@if (t.undo) { <button (click)="feed.undo()">Undo</button> }</div>
      }
    </div>
  `,
  styles: `
    .veil { position: fixed; inset: 0; z-index: 90; display: grid; place-content: center; background: var(--bg); transition: opacity .7s, visibility .7s; }
    .veil sp-mark { width: 56px; height: 56px; }
    .veil.gone { opacity: 0; visibility: hidden; }
    .live { position: fixed; z-index: 80; left: 0; right: 0; bottom: max(28px, env(safe-area-inset-bottom)); display: grid; justify-items: center; pointer-events: none; }
    .toast { display: flex; gap: 18px; align-items: center; min-height: 46px; padding: 0 18px; border-radius: 12px; background: var(--solid); color: var(--on-solid); font-weight: 600; pointer-events: auto; animation: rise .4s var(--ease); }
    .toast button { min-height: 44px; text-decoration: underline; text-underline-offset: 3px; }
    @keyframes rise { from { opacity: 0; transform: translateY(16px); } }
    @media (max-width: 760px) { .live { bottom: calc(80px + env(safe-area-inset-bottom)); } }
  `,
  imports: [RouterOutlet, StageComponent, MarkComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  protected readonly stage = inject(StageService);
  protected readonly feed = inject(FeedService);
  protected readonly webgl = hasWebGl();
}
