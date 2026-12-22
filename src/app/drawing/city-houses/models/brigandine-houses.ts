/**
 * brigandine-houses
 * Les maisons du style Brigandine : pignons à redents et tours rondes.
 * Trois modèles (A, B, C) par type ; les morceaux sont dessinés dans l'ordre de la liste.
 */
import { type HouseModels, chimney, dormers, leanTo, roof, steps, tower, wing, yard } from '../house-parts.js';

const QUARTER_TURN = Math.PI / 2;

export const BRIGANDINE_HOUSES: HouseModels = {
  masure: [
    [roof(0, 0, 15, 10.5, { gableStyle: 'stepped' }), chimney(3, -2)],
    [
      leanTo(-1, 5.6, 9, 3.2, 2),
      roof(0, -1.2, 15, 10, { tone: 1, gableStyle: 'stepped' }),
      chimney(-4, -1.2, 1.8, 2.4),
    ],
    [roof(0, 0, 15, 11, { start: 'hip', end: 'hip', tone: 0 }), chimney(0, 0, 2.3, 2.3)],
  ],
  maison: [
    [
      roof(0, 0, 21, 16, { gableStyle: 'stepped' }),
      ...dormers([0], 5, { width: 3.6, height: 3.6 }),
      chimney(-6, -2.2, 3, 2, 2),
    ],
    [
      roof(0, -1.5, 21, 13.5, { tone: 1, gableStyle: 'stepped' }),
      wing(5, 7, 3.6, 9, { tone: 1, gableStyle: 'stepped' }),
      chimney(-7, -1.5, 2, 3.4),
      steps(-3, 5.7),
    ],
    [roof(0, 0, 18, 16, { start: 'hip', end: 'hip', tone: 0 }), tower(8.6, 5.2, 3.9, 1), chimney(-3, -2.6, 2.6, 2, 2)],
  ],
  maisonL: [
    [
      roof(0, 0, 32, 14, { gableStyle: 'stepped' }),
      ...dormers([-9, -3, 3, 9], 4.6),
      chimney(-12, -2),
      chimney(0, -2, 3, 2, 2),
      chimney(12, -2),
    ],
    [
      roof(-10.6, 0, 10.5, 13.4, { tone: 1, gableStyle: 'stepped' }),
      roof(0, 0, 10.2, 14.6, { tone: 2, gableStyle: 'stepped' }),
      roof(10.6, 0, 10.5, 13, { gableStyle: 'stepped' }),
      chimney(-8, -3),
      chimney(2, 3.6),
      chimney(11, -3),
    ],
    [
      roof(0, 0, 32, 13, { start: 'hip', end: 'hip', tone: 0 }),
      wing(0, 4, 13, 8, { tone: 0, gableStyle: 'stepped' }),
      roof(0, -7, 1.6, 8, { angle: -QUARTER_TURN, start: 'valley', tone: 0 }),
      chimney(-9, -2, 3, 2, 2),
      chimney(9, -2, 3, 2, 2),
    ],
  ],
  demeure: [
    [
      yard('paving', 4, 8, 20, 10),
      roof(0, -5, 40, 16, { gableStyle: 'stepped' }),
      wing(-13, 10, 14, 14, { gableStyle: 'stepped' }),
      tower(16.8, 3.6, 4.6, 1),
      tower(-17.4, -9.4, 4.2, 1),
      ...dormers([0, 7], 0.2),
      chimney(-3, -6.6, 3, 2, 2),
      chimney(9, -6.6, 3, 2, 2),
    ],
    [
      yard('paving', 0, 7.6, 16, 10.4),
      roof(0, -5, 40, 15, { start: 'hip', end: 'hip', tone: 0 }),
      wing(-14.5, 8.5, 12, 12, { tone: 0, gableStyle: 'stepped' }),
      wing(14.5, 7.7, 10.4, 12, { tone: 0, gableStyle: 'stepped' }),
      tower(0, 3.4, 4.4, 1, 8),
      chimney(-8, -5, 2, 3.4),
      chimney(8, -5, 2, 3.4),
    ],
    [
      yard('paving', 3, 7.5, 26, 10.6),
      roof(-3, -5, 34, 16, { tone: 1, gableStyle: 'stepped' }),
      roof(14, -0.4, 26.4, 13, { angle: QUARTER_TURN, tone: 1, gableStyle: 'stepped' }),
      tower(5.6, 4, 3.9, 2),
      ...dormers([-14, -7, 0], 0.2),
      chimney(-10, -6.4, 3, 2, 2),
      chimney(14, 7, 2.2, 2.2),
    ],
  ],
};
