/**
 * watercolor-houses
 * Les maisons du style aquarelle : maisons de bourg, avec lucarnes, appentis, buissons et jardinets.
 * Trois modèles (A, B, C) par type ; les morceaux sont dessinés dans l'ordre de la liste.
 */
import { type HouseModels, bush, chimney, dormers, leanTo, roof, tower, wing, yard } from '../house-parts.js';

export const WATERCOLOR_HOUSES: HouseModels = {
  masure: [
    [leanTo(3, 5, 7, 3.6, 1), roof(0, -1, 16, 10, { start: 'halfHip', end: 'halfHip' }), chimney(-4, -2.6, 1.7, 1.7)],
    [
      yard('garden', -1, 5.6, 12, 4.4),
      roof(0, -1.4, 16, 9.6, { end: 'halfHip', tone: 0 }),
      chimney(4.5, -1.4, 1.7, 1.7),
    ],
    [roof(0, 0, 15, 11, { start: 'hip', end: 'hip', tone: 1 }), ...dormers([1], 3.4, { width: 2.8, height: 2.6 })],
  ],
  maison: [
    [roof(0, 0, 23, 16, { start: 'halfHip', end: 'halfHip' }), ...dormers([-4.5, 3.5], 5.2), chimney(6.6, -2.6)],
    [
      roof(0, -1.5, 23, 13.5, { end: 'hip', tone: 0 }),
      wing(-5.5, 6.9, 3.4, 10, { tone: 0 }),
      bush(4, 7.6),
      bush(7.6, 7.3, 1.35),
      chimney(3, -1.5, 3, 2, 2),
    ],
    [
      leanTo(4, 7.7, 11, 3.4, 1),
      roof(0, -1, 22, 14, { tone: 2 }),
      ...dormers([-6], 3.6),
      ...dormers([5], -5.4, {}, true),
      chimney(-8, -2.4),
    ],
  ],
  maisonL: [
    [
      roof(0, 0, 34, 14, { start: 'halfHip', end: 'halfHip', tone: 1 }),
      ...dormers([-9, 0, 9], 4.6),
      chimney(-4.5, -2.2),
      chimney(12, -1.6),
    ],
    [
      roof(-8.5, 0, 17, 14, { start: 'halfHip' }),
      roof(8.5, -0.6, 17, 12.4, { end: 'hip', tone: 0 }),
      ...dormers([-9], 4.6),
      ...dormers([8], 3.8),
      chimney(0, -2.4, 2.4, 3, 1),
      chimney(-14, 2),
    ],
    [
      roof(0, -1, 34, 12, { start: 'hip', end: 'hip', tone: 2 }),
      wing(0, 6, 3, 9, { tone: 2 }),
      bush(-10, 6.6, 1.5),
      bush(9.5, 6.7, 1.7),
      bush(13, 6.6, 1.3),
      chimney(-8, -1),
      chimney(8, -1),
    ],
  ],
  demeure: [
    [
      yard('paving', 4, 8.1, 18, 9.8),
      bush(10, 6.6),
      bush(10.4, 10.8),
      roof(0, -5, 42, 16, { start: 'hip', end: 'hip' }),
      wing(-13, 10, 14, 14, { end: 'hip' }),
      ...dormers([3.5, 10.5], 0.2),
      ...dormers([-8, 2, 11], -10.2, {}, true),
      tower(-4, 4.6, 4.3, 1),
      chimney(1, -5, 3.2, 2, 2),
      chimney(-13, 9),
    ],
    [
      yard('paving', 0, 8, 16, 9),
      roof(0, -5, 42, 15, { start: 'hip', end: 'hip', tone: 0 }),
      wing(-14.5, 9, 13, 12, { end: 'halfHip', tone: 0 }),
      wing(14.5, 7.7, 10.4, 12, { end: 'halfHip', tone: 0 }),
      bush(0, 8.6, 2.3),
      ...dormers([-4, 4], -0.4),
      chimney(-9, -5, 3, 2, 2),
      chimney(9, -5, 3, 2, 2),
    ],
    [
      yard('garden', 6, 8.4, 22, 9),
      roof(0, -5, 42, 16, { start: 'halfHip', end: 'halfHip', tone: 1 }),
      wing(-13, 9, 12, 14, { end: 'halfHip' }),
      leanTo(14, 4.8, 10, 4, 0),
      ...dormers([-1, 6], 0.1),
      tower(17.4, -9.4, 4.4, 0),
      chimney(4, -6.6),
      chimney(-13, 12),
    ],
  ],
};
