/** Geometry of the 25-key keyboard, F3 to F5. One unit is the width of a white key. */
export const LOW = 53;
export const HIGH = 77;
export const WHITE_LENGTH = 4.3;
export const BLACK_LENGTH = 2.7;
export const BLACK_RISE = 0.5;

export type Point = { x: number; y: number; z: number };

export const isBlack = (midi: number) => [1, 3, 6, 8, 10].includes(midi % 12);
export const MIDIS = Array.from({ length: HIGH - LOW + 1 }, (_, i) => LOW + i);
const whites = MIDIS.filter((m) => !isBlack(m));

export const keyX = (midi: number): number =>
  isBlack(midi) ? keyX(midi - 1) + 0.5 : whites.indexOf(midi) - (whites.length - 1) / 2;

/** Where a ball touches the key. */
export const touchPoint = (midi: number): Point =>
  isBlack(midi) ? { x: keyX(midi), y: BLACK_RISE, z: 1.4 } : { x: keyX(midi), y: 0, z: 2.9 };
