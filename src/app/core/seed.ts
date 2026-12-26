import type { FeedState, Notice, Person, Post } from './models';

const PEOPLE: Person[] = [
  { handle: 'oda.lindqvist', name: 'Oda Lindqvist', bio: 'Night baker. Awake when the bread is.', dye: 'weld', followers: 4120 },
  { handle: 'mehdi.riahi', name: 'Mehdi Riahi', bio: 'Repairs radios in Tunis. Yes, still.', dye: 'indigo', followers: 12800 },
  { handle: 'june.okafor', name: 'June Okafor', bio: 'Structural engineer. I look at the underside of bridges.', dye: 'verdigris', followers: 8630 },
  { handle: 'tomas.vrba', name: 'Tomáš Vrba', bio: 'Tram driver, line 9. Opinions are my own, delays are not.', dye: 'madder', followers: 23400 },
  { handle: 'salwa.haddad', name: 'Salwa Haddad', bio: 'Teaches physics to teenagers. Learns patience from them.', dye: 'undyed', followers: 5975 },
  { handle: 'rin.asakura', name: 'Rin Asakura', bio: 'Draws maps of places that closed.', dye: 'cochineal', followers: 17200 },
  { handle: 'bram.devos', name: 'Bram de Vos', bio: 'Beekeeper, 14 hives, one good jacket.', dye: 'weld', followers: 2240 },
];

type Row = [id: string, author: string, minutes: number, likes: number, reposts: number, text: string, parent?: string, topic?: string];
const ROWS: Row[] = [
  ['p1', 'tomas.vrba', 14, 1840, 212, 'A man ran for my tram, missed it, and bowed. I opened the doors. You have to reward good theatre.', undefined, 'City life'],
  ['r1', 'june.okafor', 12, 304, 4, 'The bow is a valid ticket.', 'p1'],
  ['r2', 'salwa.haddad', 11, 198, 1, 'I am going to try this with the 7:40.', 'p1'],
  ['r3', 'tomas.vrba', 9, 422, 9, 'The 7:40 is Pavel. Pavel does not reward theatre.', 'p1'],
  ['r4', 'rin.asakura', 7, 87, 0, 'Every city needs one driver like you per line.', 'p1'],
  ['p2', 'mehdi.riahi', 47, 962, 88, 'Opened a 1964 radio today. Inside: a note from the last repairer. “Good luck, the knob is lying.” The knob was lying.', undefined, 'Repair'],
  ['r5', 'bram.devos', 44, 140, 2, 'Did you leave a note for the next one?', 'p2'],
  ['r6', 'mehdi.riahi', 41, 511, 12, '“The knob is honest now. Trust nothing else.”', 'p2'],
  ['r7', 'oda.lindqvist', 38, 76, 0, 'This is the only kind of messaging app I want.', 'p2'],
  ['p3', 'oda.lindqvist', 130, 655, 41, 'At 4 am the whole street smells of bread and nobody is awake to enjoy it. I consider this my personal wealth.', undefined, 'Food'],
  ['r8', 'tomas.vrba', 121, 210, 3, 'First tram, 4:32. I am also rich.', 'p3'],
  ['r9', 'rin.asakura', 117, 64, 0, 'Putting this on the map.', 'p3'],
  ['p4', 'rin.asakura', 205, 2310, 340, 'I map places that closed. Today a woman asked me to add the bench where she was proposed to. The bench is still there. She just wanted it on a map.', undefined, 'City life'],
  ['r10', 'salwa.haddad', 199, 388, 6, 'What symbol did you use?', 'p4'],
  ['r11', 'rin.asakura', 194, 1290, 58, 'The one for viewpoints.', 'p4'],
  ['r12', 'june.okafor', 188, 243, 1, 'Correct engineering decision.', 'p4'],
  ['r13', 'mehdi.riahi', 180, 101, 0, 'I had to stop working for a minute.', 'p4'],
  ['r14', 'bram.devos', 171, 58, 0, 'Is the map public? I know a bench.', 'p4'],
  ['m1', 'you', 260, 38, 2, 'First ribbon off the spool. What should I write on the next one?'],
  ['r15', 'oda.lindqvist', 251, 12, 0, 'Something you would only say at 4 am.', 'm1'],
  ['r16', 'mehdi.riahi', 244, 19, 0, 'A note for whoever opens you next.', 'm1'],
  ['p5', 'june.okafor', 390, 1475, 160, 'People photograph the top of the bridge. The top is decoration. Come underneath, that is where it is holding on.', undefined, 'Making'],
  ['r17', 'salwa.haddad', 381, 176, 2, 'I am using this in class and I will credit you.', 'p5'],
  ['r18', 'tomas.vrba', 366, 92, 0, 'I cross it 22 times a day. Please tell it thank you.', 'p5'],
  ['p6', 'salwa.haddad', 610, 3120, 405, 'A student asked if gravity ever gets tired. I said no. She said “must be nice”. She is fifteen.', undefined, 'School'],
  ['r19', 'bram.devos', 600, 220, 1, 'Give her the day off.', 'p6'],
  ['r20', 'june.okafor', 590, 351, 8, 'Tell her materials do get tired. It is a real field. She may enjoy it.', 'p6'],
  ['r21', 'salwa.haddad', 575, 498, 11, 'She has now asked for a book on metal fatigue.', 'p6'],
  ['p7', 'bram.devos', 1500, 430, 27, 'The bees have ignored the expensive flowers I planted and are all on the neighbour’s weeds. I respect it.', undefined, 'Making'],
  ['r22', 'oda.lindqvist', 1480, 45, 0, 'Weed honey is about to be a premium product.', 'p7'],
  ['p8', 'mehdi.riahi', 2980, 710, 52, 'If it has screws, somebody believed you would open it one day. Do not disappoint them.', undefined, 'Repair'],
  ['r23', 'june.okafor', 2950, 133, 3, 'And if it has glue, somebody was afraid of you.', 'p8'],
];

/** Sample data: every person and post here is fictional. */
export function seed(now: number): FeedState {
  const at = (m: number) => now - m * 60000;
  const posts: Post[] = ROWS.map(([id, author, m, likes, reposts, text, parent, topic]) => ({ id, author, at: at(m), likes, reposts, text, ...(parent ? { parent } : {}), ...(topic ? { topic } : {}) }));
  const notices: Notice[] = [
    { id: 'n1', kind: 'follow', who: 'rin.asakura', at: at(96) },
    { id: 'n2', kind: 'reply', who: 'mehdi.riahi', post: 'r16', at: at(244) },
    { id: 'n3', kind: 'reply', who: 'oda.lindqvist', post: 'r15', at: at(251) },
    { id: 'n4', kind: 'repost', who: 'june.okafor', post: 'm1', at: at(255) },
    { id: 'n5', kind: 'like', who: 'tomas.vrba', post: 'm1', at: at(258) },
    { id: 'n6', kind: 'follow', who: 'oda.lindqvist', at: at(1440) },
  ];
  return {
    me: { handle: 'you', name: 'You', bio: 'New here. One spool so far.', dye: 'cochineal', followers: 2 },
    people: PEOPLE.map((p) => ({ ...p })), posts, notices,
    liked: ['r6'], reposted: [], saved: ['p4'], following: ['mehdi.riahi', 'oda.lindqvist', 'rin.asakura'], seen: at(120),
  };
}
