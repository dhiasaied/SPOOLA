import { FeedState, LIMIT, Person, Post, Tab } from './models';

/** Rules of the feed, as plain functions: each takes a state and returns a new one. */
export type Mark = 'liked' | 'reposted' | 'saved';

export const person = (s: FeedState, handle: string): Person | undefined => (handle === s.me.handle ? s.me : s.people.find((p) => p.handle === handle));
export const post = (s: FeedState, id: string): Post | undefined => s.posts.find((p) => p.id === id);
export const repliesTo = (s: FeedState, id: string): Post[] => s.posts.filter((p) => p.parent === id).sort((a, b) => a.at - b.at);
export const replyCount = (s: FeedState, id: string): number => s.posts.reduce((n, p) => n + (p.parent === id ? 1 : 0), 0);
export const likes = (s: FeedState, p: Post): number => p.likes + (s.liked.includes(p.id) ? 1 : 0);
export const reposts = (s: FeedState, p: Post): number => p.reposts + (s.reposted.includes(p.id) ? 1 : 0);

export function feed(s: FeedState, tab: Tab, topic?: string): Post[] {
  return s.posts
    .filter((p) => (tab === 'saved' ? s.saved.includes(p.id) : !p.parent && (tab === 'all' || s.following.includes(p.author) || p.author === s.me.handle)))
    .filter((p) => !topic || p.topic === topic)
    .sort((a, b) => b.at - a.at);
}

export const clean = (text: string): string => text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, LIMIT);

/** Adds a post, or a reply when `parent` is given. An empty text or a missing parent changes nothing. */
export function publish(s: FeedState, text: string, id: string, at: number, parent?: string): FeedState {
  const body = clean(text);
  if (!body || (parent && !post(s, parent))) return s;
  return { ...s, posts: [...s.posts, { id, author: s.me.handle, text: body, at, likes: 0, reposts: 0, ...(parent ? { parent } : {}) }] };
}

/** Removes one of your own posts, with every reply below it. */
export function remove(s: FeedState, id: string): FeedState {
  if (post(s, id)?.author !== s.me.handle) return s;
  const gone = new Set([id]);
  for (let size = 0; size !== gone.size; ) { size = gone.size; for (const p of s.posts) if (p.parent && gone.has(p.parent)) gone.add(p.id); }
  const keep = (x: string) => !gone.has(x);
  return { ...s, posts: s.posts.filter((p) => keep(p.id)), liked: s.liked.filter(keep), saved: s.saved.filter(keep), reposted: s.reposted.filter(keep), notices: s.notices.filter((n) => !n.post || keep(n.post)) };
}

const flip = (list: string[], x: string) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
export const mark = (s: FeedState, kind: Mark, id: string): FeedState => (post(s, id) ? { ...s, [kind]: flip(s[kind], id) } : s);
export const follow = (s: FeedState, handle: string): FeedState => (handle === s.me.handle || !person(s, handle) ? s : { ...s, following: flip(s.following, handle) });
export const followers = (s: FeedState, p: Person): number => p.followers + (s.following.includes(p.handle) ? 1 : 0);

const plain = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function search(s: FeedState, query: string): { people: Person[]; posts: Post[] } {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return { people: [], posts: [] };
  const hit = (t: string) => { const x = plain(t); return words.every((w) => x.includes(w)); };
  return {
    people: [s.me, ...s.people].filter((p) => hit(`${p.name} ${p.handle} ${p.bio}`)),
    posts: s.posts.filter((p) => hit(`${p.text} ${p.author} ${person(s, p.author)?.name ?? ''} ${p.topic ?? ''}`)).sort((a, b) => b.at - a.at),
  };
}
export const topics = (s: FeedState): { name: string; count: number }[] => {
  const n = new Map<string, number>();
  for (const p of s.posts) if (p.topic) n.set(p.topic, (n.get(p.topic) ?? 0) + 1);
  return [...n].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
};

export function ago(at: number, now: number): string {
  const m = Math.max(0, Math.floor((now - at) / 60000));
  if (m < 1) return 'now';
  if (m < 60) return `${m}m`;
  if (m < 1440) return `${Math.floor(m / 60)}h`;
  return m < 10080 ? `${Math.floor(m / 1440)}d` : `${Math.floor(m / 10080)}w`;
}
export const compact = (n: number): string => (n < 1000 ? `${n}` : n < 100000 ? `${(Math.floor(n / 100) / 10).toString()}K` : `${Math.floor(n / 1000)}K`);

/** Accepts stored data only when it has the expected shape. */
export function restore(raw: string | null): FeedState | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as FeedState, text = (x: unknown): x is string => typeof x === 'string', all = (x: unknown): x is string[] => Array.isArray(x) && x.every(text);
    const who = (p: Person) => !!p && text(p.handle) && text(p.name) && text(p.bio) && text(p.dye) && Number.isFinite(p.followers);
    const ok = who(s.me) && s.people.every(who) && s.posts.every((p) => text(p.id) && text(p.author) && text(p.text) && Number.isFinite(p.at) && Number.isFinite(p.likes) && Number.isFinite(p.reposts) && !!person(s, p.author))
      && s.notices.every((n) => text(n.id) && text(n.who) && !!person(s, n.who)) && all(s.liked) && all(s.reposted) && all(s.saved) && all(s.following) && Number.isFinite(s.seen);
    return ok ? s : null;
  } catch { return null; }
}
