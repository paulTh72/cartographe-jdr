/**
 * small-mountains
 * Les six petites montagnes, pour le bord des chaînes et les reliefs isolés.
 */
import { type MountainModel, ridge } from './mountain-model.js';

/* Une crête par ligne : plus lisible que les coordonnées une à une. */
// prettier-ignore
export const SMALL_MOUNTAINS: MountainModel[] = [
  {
    name: 'Contrefort',
    size: 'small',
    masses: [
      {
        crest: [[-40, 0], [-27, 12], [-19, 15], [-5, 37], [4, 29], [13, 26], [25, 11], [41, 0]],
        ridges: [ridge(3, [6, -2], 7, [40, 0]), ridge(2, [-15, 0], 2, [-7, -1])],
      },
    ],
  },
  {
    name: 'Petits jumeaux',
    size: 'small',
    masses: [
      {
        crest: [[-14, 0], [-2, 18], [8, 31], [13, 38], [20, 28], [28, 19], [44, 0]],
        ridges: [ridge(3, [20, 0], 6, [43, 0])],
      },
      {
        crest: [[-43, 0], [-32, 15], [-24, 21], [-17, 31], [-10, 21], [0, 12], [15, 0]],
        ridges: [ridge(3, [-11, -2], 6, [14, 0]), ridge(1, [-29, 0], 2, [-20, -1])],
      },
    ],
  },
  {
    name: 'Crête basse',
    size: 'small',
    masses: [
      {
        crest: [[-60, 0], [-47, 12], [-38, 21], [-29, 15], [-17, 27], [-8, 20], [6, 31], [15, 21], [27, 23], [38, 12], [60, 0]],
        ridges: [
          ridge(2, [-36, 0], 3, [-22, -1]),
          ridge(4, [-14, -2], 5, [0, -2]),
          ridge(6, [12, -2], 7, [22, -2]),
          ridge(8, [31, 0], 10, [59, 0]),
        ],
      },
    ],
  },
  {
    name: 'Dalle inclinée',
    size: 'small',
    masses: [
      {
        crest: [[-46, 0], [-31, 9], [-12, 22], [9, 38], [15, 36], [18, 21], [25, 17], [28, 5], [38, 0]],
        ridges: [ridge(3, [11, -2], 8, [37, 0])],
        features: [{ kind: 'strata', heights: [-3, 7, 17], slope: 0.62 }],
      },
    ],
  },
  {
    name: 'Trio de rochers',
    size: 'small',
    masses: [
      {
        crest: [[-22, 0], [-12, 22], [-3, 40], [2, 36], [9, 20], [22, 0]],
        ridges: [ridge(2, [3, 0], 5, [21, 0])],
      },
      {
        crest: [[3, 0], [13, 15], [21, 26], [28, 17], [44, 0]],
        ridges: [ridge(2, [24, -1], 4, [43, 0])],
      },
      {
        crest: [[-44, 0], [-34, 12], [-24, 22], [-16, 13], [-1, 0]],
        ridges: [ridge(2, [-21, -2], 4, [-2, 0])],
      },
    ],
  },
  {
    name: 'Petit versant blanc',
    size: 'small',
    masses: [
      {
        crest: [[10, 0], [20, 14], [28, 23], [34, 15], [50, 0]],
        ridges: [ridge(2, [31, -1], 4, [49, 0])],
      },
      {
        crest: [[-50, 0], [-36, 10], [-27, 19], [-16, 24], [-3, 41], [5, 33], [11, 20], [19, 13], [32, 0]],
        ridges: [ridge(4, [4, -2], 8, [31, 0]), ridge(2, [-25, 0], 3, [-14, -1])],
        snowySide: 0,
      },
    ],
  },
];
