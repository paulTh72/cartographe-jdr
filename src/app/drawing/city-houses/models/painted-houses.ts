/**
 * painted-houses
 * Les maisons du style DnD peint : grandes lucarnes et tourelles.
 * Trois modèles (A, B, C) par type ; les morceaux sont dessinés dans l'ordre de la liste.
 */
import { type HouseModels, bush, chimney, dormers, leanTo, roof, tower, wing, yard } from '../house-parts.js';

export const PAINTED_HOUSES: HouseModels = {
  masure: [
    [bush(5.4, 6, 1.9), roof(0, -0.5, 16, 11, { start: 'halfHip', end: 'halfHip', tone: 0 }), chimney(-3.6, -2.6)],
    [leanTo(-2, 5.6, 9, 3.6, 0), roof(0, -1.2, 16, 10, { tone: 1 }), chimney(4, -1.2)],
    [roof(0, 0, 14.5, 12, { start: 'hip', end: 'hip', tone: 1 }), ...dormers([0], 3.8)],
  ],
  maison: [
    [
      roof(0, 0, 23, 16, { start: 'halfHip', end: 'halfHip' }),
      ...dormers([-4.6, 4.6], 5.1, { width: 3.6, height: 3.6 }),
      chimney(0, -2.8, 3, 2, 2),
    ],
    [
      roof(0, -1, 20, 14.5, { tone: 2 }),
      tower(8.6, 4, 4.4, 0),
      ...dormers([-3.6], 4, { width: 3.6, height: 3.6 }),
      bush(-7.6, 8.1, 1.6),
      chimney(-6, -3),
    ],
    [
      bush(7, 7.3, 1.9),
      bush(3.8, 7.6, 1.4),
      roof(0, -1.6, 23, 13.4, { end: 'hip', tone: 1 }),
      wing(-5, 6.8, 4, 9, { tone: 0 }),
      chimney(5, -1.6),
    ],
  ],
  maisonL: [
    [
      roof(0, 0, 34, 14, { start: 'halfHip', end: 'halfHip', tone: 1 }),
      ...dormers([-10, 0, 10], 4.5, { width: 3.4, height: 3.4 }),
      chimney(-5, -2),
      chimney(5, -2),
    ],
    [
      roof(-11, 0, 12, 13.4, { start: 'halfHip', tone: 0 }),
      roof(0, 0, 10.4, 14.6),
      roof(11, 0, 12, 13, { end: 'halfHip', tone: 2 }),
      ...dormers([-11], 4.4),
      ...dormers([0], 4.8),
      ...dormers([11], 4.2),
      chimney(-5.4, -3),
      chimney(5.4, -3),
    ],
    [
      roof(0, 0, 31, 13.6, { tone: 1 }),
      tower(-14.6, 0, 5.2, 2),
      ...dormers([-3, 4, 11], 4.4),
      chimney(8, -2.6, 3, 2, 2),
    ],
  ],
  demeure: [
    [
      yard('paving', 4, 8, 20, 10),
      bush(11.4, 10.8, 1.8),
      bush(11.6, 6.4, 1.6),
      roof(0, -5, 42, 16, { start: 'hip', end: 'hip', tone: 2 }),
      wing(-13, 10, 14, 14, { end: 'halfHip', tone: 2 }),
      tower(-4.4, 4.4, 4.9, 0),
      ...dormers([4, 11], 0.2),
      chimney(1, -6.6, 3, 2, 2),
      chimney(12, -7),
    ],
    [
      yard('paving', 0, 8, 16, 10),
      bush(0, 9, 2.5),
      roof(0, -5, 40, 15, { start: 'hip', end: 'hip' }),
      wing(-14, 8.5, 12, 12, { end: 'hip' }),
      wing(14, 7.7, 10.4, 12, { end: 'hip' }),
      tower(-17, -9.4, 4.4, 1),
      tower(17, -9.4, 4.4, 1),
      ...dormers([-4, 4], -0.4),
      chimney(0, -5, 3.4, 2, 2),
    ],
    [
      yard('garden', -6, 8.6, 20, 9),
      roof(0, -5, 42, 16, { start: 'halfHip', end: 'halfHip', tone: 1 }),
      wing(13, 8, 10, 14, { end: 'halfHip', tone: 0 }),
      tower(-16.6, 2, 4.8, 0, 8),
      ...dormers([-9, -2, 5], 0.2),
      chimney(-4, -7),
      chimney(13, 7),
    ],
  ],
};
