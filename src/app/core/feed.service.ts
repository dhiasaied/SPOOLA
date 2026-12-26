import { computed, effect, Injectable, signal } from '@angular/core';
import { DyeId, dyeOf } from './dyes';
import * as rules from './feed';
import { FeedState, Person, Post } from './models';
import { seed } from './seed';

const KEY = 'spoola.feed.v1', THEME = 'spoola.theme';
export type Theme = 'dark' | 'light';
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* Private mode: the session still works. */ } };

/** Holds the feed for the session and keeps it in the browser. */
@Injectable({ providedIn: 'root' })
export class FeedService {
  readonly state = signal<FeedState>(rules.restore(read(KEY)) ?? seed(Date.now()));
  readonly me = computed(() => this.state().me);
  readonly now = signal(Date.now());
  readonly theme = signal<Theme>(read(THEME) === 'light' ? 'light' : 'dark');
  readonly toast = signal<{ text: string; undo?: FeedState; key: number } | null>(null);
  readonly unread = computed(() => this.state().notices.filter((n) => n.at > this.state().seen).length);
  /** Open composer: a new post, or a reply to the given one. */
  readonly composing = signal<{ parent?: string } | null>(null);
  private timer = 0;

  constructor() {
    effect(() => write(KEY, JSON.stringify(this.state())));
    effect(() => { const t = this.theme(); document.documentElement.dataset['theme'] = t; write(THEME, t); });
    setInterval(() => this.now.set(Date.now()), 30000);
  }

  person(handle: string): Person { return rules.person(this.state(), handle) ?? { handle, name: handle, bio: '', dye: 'undyed', followers: 0 }; }
  dye(handle: string) { return dyeOf(this.person(handle).dye); }
  has(kind: rules.Mark, id: string): boolean { return this.state()[kind].includes(id); }
  follows(handle: string): boolean { return this.state().following.includes(handle); }

  publish(text: string, parent?: string): Post | null {
    const id = `u${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
    this.state.update((s) => rules.publish(s, text, id, Date.now(), parent));
    this.now.set(Date.now());
    return rules.post(this.state(), id) ?? null;
  }
  mark(kind: rules.Mark, id: string): void { this.state.update((s) => rules.mark(s, kind, id)); }
  follow(handle: string): void { this.state.update((s) => rules.follow(s, handle)); }
  remove(id: string): void {
    const before = this.state();
    this.state.update((s) => rules.remove(s, id));
    if (this.state() !== before) this.say('Post deleted', before);
  }
  read(): void { this.state.update((s) => ({ ...s, seen: Date.now() })); }
  edit(change: Partial<Pick<Person, 'name' | 'bio'>> & { dye?: DyeId }): void { this.state.update((s) => ({ ...s, me: { ...s.me, ...change } })); }
  toggleTheme(): void { this.theme.update((t) => (t === 'dark' ? 'light' : 'dark')); }

  say(text: string, undo?: FeedState): void {
    clearTimeout(this.timer);
    this.toast.set({ text, undo, key: Date.now() });
    this.timer = window.setTimeout(() => this.toast.set(null), undo ? 6000 : 3000);
  }
  undo(): void { const t = this.toast(); if (t?.undo) this.state.set(t.undo); this.toast.set(null); }
}
