/**
 * black-ink-houses
 * Les maisons du style DnD encre : poutres croisées au bout du faîte, tonneaux, caisses et échelle.
 * Trois modèles (A, B, C) par type ; les morceaux sont dessinés dans l'ordre de la liste.
 */
import {
  type HouseModels,
  barrel,
  chimney,
  crate,
  dormers,
  ladder,
  leanTo,
  roof,
  tower,
  wing,
  yard,
} from '../house-parts.js';

const QUARTER_TURN = Math.PI / 2;

export const BLACK_INK_HOUSES: HouseModels = {
  masure: [
    [barrel(6, 6.6), roof(0, -0.6, 16, 11, { gableStyle: 'crossedBeams' })],
    [crate(-5, 6.2), roof(0, -0.6, 15.5, 10.6, { start: 'hip', end: 'hip', tone: 1 }), chimney(3.4, -0.6, 1.9, 1.9)],
    [leanTo(2, 5.2, 9, 3.6, 1), roof(0, -1.4, 16, 10, { tone: 0, gableStyle: 'crossedBeams' })],
  ],
  maison: [
    [roof(0, 0, 23, 16, { gableStyle: 'crossedBeams' }), chimney(5, -2.4)],
    [
      roof(0, -1.6, 23, 13.6, { start: 'hip', end: 'hip', tone: 1 }),
      wing(-4, 6.8, 4, 8.6, { tone: 2, gableStyle: 'crossedBeams' }),
      barrel(4, 7.3),
      crate(7, 7.4),
      chimney(4.5, -1.6),
    ],
    [
      leanTo(-3, 7.4, 13, 4, 1),
      roof(0, -1, 22, 14.4, { tone: 0, gableStyle: 'crossedBeams' }),
      ladder(6.6, 3.8, 8),
      chimney(-6, -3),
    ],
  ],
  maisonL: [
    [roof(0, 0, 33, 14, { tone: 2, gableStyle: 'crossedBeams' }), ...dormers([-8, 8], 4.4), chimney(0, 0, 2.4, 2.4)],
    [
      roof(6, 0, 22, 14, { end: 'hip' }),
      roof(-11, 0, 13, 12.4, { tone: 0, gableStyle: 'crossedBeams' }),
      ...dormers([7], 4.6),
      chimney(-7, -2.6),
      chimney(13, -1.6),
    ],
    [
      roof(0, -1, 34, 12.4, { tone: 1, gableStyle: 'crossedBeams' }),
      wing(0, 6.2, 3.4, 9, { tone: 1, gableStyle: 'crossedBeams' }),
      barrel(-8, 6.8),
      barrel(-10.6, 6.9, 0.95),
      crate(9, 7),
      chimney(-9, -1),
      chimney(9, -1),
    ],
  ],
  demeure: [
    [
      yard('garden', 6, 8.4, 20, 8.8),
      roof(0, -5, 41, 16, { gableStyle: 'crossedBeams' }),
      wing(-13, 10, 14, 14, { gableStyle: 'crossedBeams' }),
      ...dormers([0, 8], 0.2),
      chimney(4, -5, 3, 2, 2),
      chimney(-13, 8, 2.2, 2.2),
      barrel(18.2, 5.8),
    ],
    [
      yard('deck', 5, 6, 21, 5),
      roof(0, -5, 41, 15, { tone: 0, gableStyle: 'crossedBeams' }),
      wing(-13.5, 8.5, 14, 13, { tone: 0, gableStyle: 'crossedBeams' }),
      roof(9, -12.8, 1, 9, { angle: -QUARTER_TURN, start: 'valley', tone: 0 }),
      ...dormers([-2, 4, 10], -0.4),
      chimney(-5, -7),
      chimney(15, -5, 3, 2, 2),
      barrel(12, 6.4),
    ],
    [
      yard('paving', 3, 7.6, 19, 10.4),
      roof(0, -5, 42, 16, { start: 'hip', end: 'hip', tone: 1 }),
      wing(-13.5, 9, 12, 13, { end: 'hip', tone: 1 }),
      wing(16, 7.9, 9.8, 10, { tone: 0, gableStyle: 'crossedBeams' }),
      tower(0, 4, 4.4, 0, 8),
      crate(7.4, 11),
      barrel(4.6, 11.2),
      chimney(8, -6, 2.4, 2.4),
    ],
  ],
};
