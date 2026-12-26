import { describe, expect, it } from 'vitest';
import * as rules from '../src/app/core/feed';
import { LIMIT } from '../src/app/core/models';
import { seed } from '../src/app/core/seed';

const NOW = 1_800_000_000_000, s = () => seed(NOW);

describe('sample data', () => {
  it('has unique ids, known authors and parents that exist', () => {
    const x = s(), ids = x.posts.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of x.posts) { expect(rules.person(x, p.author)).toBeDefined(); if (p.parent) { expect(rules.post(x, p.parent)!.at).toBeLessThan(p.at); } expect(p.text.length).toBeLessThanOrEqual(LIMIT); }
    for (const n of x.notices) { expect(rules.person(x, n.who)).toBeDefined(); if (n.post) expect(rules.post(x, n.post)).toBeDefined(); }
  });
});

describe('feed', () => {
  it('shows every SPOOLA, newest first, without replies', () => {
    const f = rules.feed(s(), 'all');
    expect(f.every((p) => !p.parent)).toBe(true);
    expect(f.map((p) => p.at)).toEqual(f.map((p) => p.at).sort((a, b) => b - a));
  });
  it('filters by follow, saved and topic', () => {
    expect(new Set(rules.feed(s(), 'following').map((p) => p.author))).toEqual(new Set(['mehdi.riahi', 'oda.lindqvist', 'rin.asakura', 'you']));
    expect(rules.feed(s(), 'saved').map((p) => p.id)).toEqual(['p4']);
    expect(rules.feed(s(), 'all', 'Repair')).toHaveLength(2);
  });
});

describe('publishing', () => {
  it('trims, limits and refuses empty text', () => {
    const x = s();
    expect(rules.publish(x, '  \n ', 'a', NOW)).toBe(x);
    expect(rules.post(rules.publish(x, `  ${'b'.repeat(400)}`, 'a', NOW), 'a')!.text).toHaveLength(LIMIT);
  });
  it('adds replies to their SPOOLA and refuses missing parents', () => {
    const x = rules.publish(s(), 'Hello', 'a', NOW, 'p1');
    expect(rules.repliesTo(x, 'p1').at(-1)!.id).toBe('a');
    expect(rules.replyCount(x, 'p1')).toBe(5);
    expect(rules.publish(x, 'Hello', 'b', NOW, 'nope')).toBe(x);
  });
  it('deletes only your own posts, with everything below them', () => {
    let x = rules.publish(s(), 'Nested', 'a', NOW, 'r15');
    x = rules.mark(x, 'saved', 'r15');
    const y = rules.remove(x, 'm1');
    for (const id of ['m1', 'r15', 'r16', 'a']) expect(rules.post(y, id)).toBeUndefined();
    expect(y.saved).toEqual(['p4']);
    expect(y.notices.every((n) => !n.post || rules.post(y, n.post))).toBe(true);
    expect(rules.remove(x, 'p1')).toBe(x);
  });
});

describe('marks, people and search', () => {
  it('toggles likes and follows', () => {
    const p = rules.post(s(), 'p1')!, x = rules.mark(s(), 'liked', 'p1');
    expect(rules.likes(x, p)).toBe(p.likes + 1);
    expect(rules.likes(rules.mark(x, 'liked', 'p1'), p)).toBe(p.likes);
    expect(rules.follow(s(), 'you').following).toEqual(s().following);
    expect(rules.follow(s(), 'june.okafor').following).toContain('june.okafor');
  });
  it('finds words in any order and ignores accents', () => {
    expect(rules.search(s(), 'tomas').people.map((p) => p.handle)).toEqual(['tomas.vrba']);
    expect(rules.search(s(), 'lying knob').posts.map((p) => p.id)).toContain('p2');
    expect(rules.search(s(), '  ')).toEqual({ people: [], posts: [] });
  });
  it('formats time and numbers', () => {
    expect([0, 5, 130, 3000, 30000].map((m) => rules.ago(NOW - m * 60000, NOW))).toEqual(['now', '5m', '2h', '2d', '2w']);
    expect([999, 1000, 12950, 234000].map(rules.compact)).toEqual(['999', '1K', '12.9K', '234K']);
  });
});

describe('stored data', () => {
  it('survives a round trip and rejects damage', () => {
    expect(rules.restore(JSON.stringify(s()))).toEqual(s());
    for (const bad of [null, '', '{', '{}', JSON.stringify({ ...s(), posts: [{ id: 1 }] }), JSON.stringify({ ...s(), liked: 'p1' })]) expect(rules.restore(bad)).toBeNull();
  });
});
