/**
 * pirate-houses
 * Les maisons du style pirate : terrasses de planches, voiles tendues, toits rapiécés, tonneaux et caisses.
 * Trois modèles (A, B, C) par type ; les morceaux sont dessinés dans l'ordre de la liste.
 */
import {
  type HouseModels,
  barrel,
  chimney,
  crate,
  dormers,
  patch,
  roof,
  sideDeck,
  tower,
  wing,
  yard,
} from '../house-parts.js';

const QUARTER_TURN = Math.PI / 2;

export const PIRATE_HOUSES: HouseModels = {
  masure: [
    [roof(0, 0, 16, 11, { start: 'hip', end: 'hip' })],
    [yard('deck', 0, 5.6, 15, 4), roof(0, -1.4, 16, 10), patch(3, 1.2), barrel(-5, 6)],
    [crate(5, 6.2), yard('awning', -3, 5.4, 9, 5), roof(0, -1.6, 15.5, 9.6, { tone: 0 })],
  ],
  maison: [
    [
      yard('deck', 0, 7, 22, 4),
      roof(0, -1.6, 23, 13.6),
      patch(-5, 2, 5),
      patch(6, -4.6, 3.6, -0.12),
      barrel(7, 7.2),
      barrel(9.4, 7.6, 0.95),
    ],
    [
      sideDeck(8.8, 0, 6, 15),
      roof(-2.4, 0, 19, 15, { start: 'hip', end: 'hip' }),
      crate(9.6, -4),
      crate(9.2, -1.2, 1.7, -0.2),
    ],
    [
      yard('awning', 5, 7.2, 10, 6),
      roof(0, -1.4, 22, 14, { start: 'hip', end: 'hip', tone: 1 }),
      ...dormers([-4.6], 3.8, { width: 3.6, height: 3.6 }),
      barrel(-7.6, 7.2),
      chimney(3, -1.4, 2, 2),
    ],
  ],
  maisonL: [
    [
      yard('deck', 0, 6, 33, 4),
      roof(0, -1.6, 34, 12.4, { tone: 0 }),
      patch(-9, 1.6, 4.6),
      patch(7, -4.4, 4, -0.1),
      ...dormers([1], 2.6, { width: 3.4, height: 3.4 }),
      barrel(12, 6.2),
      crate(-12, 6.4),
    ],
    [roof(0, 0, 34, 13, { start: 'hip', end: 'hip' })],
    [
      roof(-10, 0, 14, 13),
      sideDeck(0, 0, 7, 11),
      yard('awning', 0, -1.4, 7.6, 7),
      roof(10.4, 0, 14, 12.4, { tone: 1 }),
      patch(-12, 3),
      patch(12, -3.4, 4, -0.14),
      barrel(-0.6, 4.4),
    ],
  ],
  demeure: [
    [
      yard('deck', 5, 6, 22, 6),
      yard('awning', 10, 5.4, 9, 6),
      roof(0, -5, 42, 16, { start: 'hip', end: 'hip' }),
      wing(-13, 10, 14, 14),
      ...dormers([-1, 6], 0.2, { width: 3.4, height: 3.4 }),
      patch(12, -9.6, 4, -0.1),
      patch(-13, 9, 4),
      barrel(-1, 6.8),
      barrel(1.6, 7.2, 0.95),
      chimney(2, -6.8),
    ],
    [
      yard('deck', 0, 7, 16, 10.6),
      roof(0, -5, 41, 15, { start: 'hip', end: 'hip' }),
      roof(-14, 8, 14, 12, { angle: QUARTER_TURN, tone: 1 }),
      roof(14, 7, 12, 12, { angle: QUARTER_TURN, tone: 0 }),
      crate(-3.4, 8.5),
      crate(-4.4, 11, 1.8, -0.15),
      barrel(3.6, 10),
      patch(14, 9.6, 3.6, -0.1),
    ],
    [
      yard('deck', 4, 6, 24, 5),
      roof(0, -5, 42, 16, { tone: 1 }),
      wing(-13, 9.5, 13, 14, { tone: 1 }),
      tower(15.6, 4.6, 5, 2, 8),
      ...dormers([-2, 5], 0.2, { width: 3.4, height: 3.4 }),
      patch(-6, -9.6),
      patch(11, -1.6, 4, -0.12),
      barrel(1, 6.6),
      crate(4, 6.6),
      chimney(-13, 7),
    ],
  ],
};
