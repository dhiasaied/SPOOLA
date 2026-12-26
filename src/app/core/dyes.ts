/** Every member picks a dye. It colours their ribbon wherever it appears. */
export type DyeId = 'cochineal' | 'weld' | 'indigo' | 'verdigris' | 'madder' | 'undyed';
export interface Dye { id: DyeId; name: string; color: string; ink: string }

export const DYES: readonly Dye[] = [
  { id: 'cochineal', name: 'Cochineal', color: '#f2577f', ink: '#1c050b' },
  { id: 'weld', name: 'Weld', color: '#e8c547', ink: '#1b1503' },
  { id: 'indigo', name: 'Indigo', color: '#4c63e6', ink: '#ffffff' },
  { id: 'verdigris', name: 'Verdigris', color: '#2fa58c', ink: '#03150f' },
  { id: 'madder', name: 'Madder', color: '#d9482b', ink: '#ffffff' },
  { id: 'undyed', name: 'Undyed', color: '#efe9dc', ink: '#16130d' },
];
export const dyeOf = (id: DyeId): Dye => DYES.find((d) => d.id === id) ?? DYES[0];
