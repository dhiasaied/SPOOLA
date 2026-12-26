import type { DyeId } from './dyes';

export interface Person { handle: string; name: string; bio: string; dye: DyeId; followers: number }
export interface Post { id: string; author: string; text: string; at: number; parent?: string; likes: number; reposts: number; topic?: string }
export type NoticeKind = 'reply' | 'like' | 'repost' | 'follow';
export interface Notice { id: string; kind: NoticeKind; who: string; post?: string; at: number }
export interface FeedState {
  me: Person;
  people: Person[];
  posts: Post[];
  notices: Notice[];
  liked: string[]; reposted: string[]; saved: string[]; following: string[];
  /** When the activity page was last opened. */
  seen: number;
}
export type Tab = 'all' | 'following' | 'saved';
export const LIMIT = 280;
