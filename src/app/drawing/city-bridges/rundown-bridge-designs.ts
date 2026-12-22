/**
 * rundown-bridge-designs
 * Les deux ponts délabrés des plans de ville. Plus longs que la normale, celui de pierre s'allonge par ses deux bouts,
 * et celui de bois répète ses planches manquantes, une fois sur deux de l'autre côté.
 */
import { type BridgeBay, bridgeBays, xInBay } from './bridge-layout.js';
import { type CityBridgeBuilder, HALF_WIDTH, NORMAL_HALF_LENGTH } from './city-bridge-builder.js';
import type { MakeshiftPlank } from './pieces/bridge-decay.js';

/** Écart des piles et des touffes de mousse ajoutées à un pont de pierre plus long. */
const EXTRA_PIER_SPACING = 13;
const EXTRA_MOSS_SPACING = 11;
/** Pierres de parapet ajoutées : la première, leur écart, leur longueur, et une sur tant qui manque. */
const FIRST_EXTRA_STONE = 19.1;
const EXTRA_STONE_SPACING = 2.5;
const EXTRA_STONE_LENGTH = 2.4;
const MISSING_STONE_PERIOD = 4;

/** Pierres tombées à l'eau : place et rayon. */
const FALLEN_STONES: [x: number, y: number, radius: number][] = [
  [-2.4, 8.4, 1.3],
  [0.2, 9.4, 0.9],
  [2, 7.9, 1.1],
  [1.2, -8.6, 1.2],
  [-1.4, -7.8, 0.8],
];

/** Planches de la réparation : deux poutres dans la longueur, puis les planches en travers, dont une clouée de biais. */
const REPAIR_PLANKS: MakeshiftPlank[] = [
  [0.2, -3.6, 15, 1.1, 0.02, -0.12],
  [0.4, 3.4, 15.5, 1.1, -0.03, -0.12],
  [-4.4, 0.2, 11.4, 1.7, 1.62, 0.12],
  [-2.4, -0.2, 11.8, 1.6, 1.5, 0.3],
  [-0.3, 0.6, 10.2, 1.5, 1.66, 0.04],
  [3.2, 0, 11.6, 1.7, 1.52, 0.2],
  [5.3, -0.3, 10.8, 1.6, 1.64, 0.08],
  [1.6, -1.7, 9.4, 1.5, 0.24, 0.42],
  [11.6, 2.2, 6, 1.5, -0.35, 0.24],
];

/** Pierres qui restent des deux parapets : milieu et longueur. */
const UPPER_PARAPET: [x: number, length: number][] = [
  [-16.7, 2.4],
  [-14.2, 2.3],
  [-11.7, 2.4],
  [-7, 2.2],
  [9, 2.3],
  [11.5, 2.4],
  [16.6, 2.5],
];
const LOWER_PARAPET: [x: number, length: number][] = [
  [-16.6, 2.5],
  [-11.4, 2.3],
  [-8.9, 2.4],
  [7.2, 2.2],
  [14, 2.4],
  [16.6, 2.4],
];
const MOSS_PLACES: [x: number, y: number, radius: number][] = [
  [-9.3, -5, 1.4],
  [-14, 4.8, 1.6],
  [10.4, 5.1, 1.5],
  [14.1, -5, 1.3],
  [-12.4, -0.6, 0.9],
];

/** Pont de pierre délabré : un vieux pont de pierre rompu au milieu, réparé avec des planches dépareillées. */
export function buildRundownStoneBridge(bridge: CityBridgeBuilder) {
  const { halfLength } = bridge,
    // un pont plus court que la normale resserre ce qu'il porte
    squeeze = Math.min(1, halfLength / NORMAL_HALF_LENGTH);
  bridge
    .rubble(FALLEN_STONES)
    .piers([-7.5 * squeeze, 7.5 * squeeze], HALF_WIDTH, 4.4)
    .piers(mirroredSpots(7.5 + EXTRA_PIER_SPACING, EXTRA_PIER_SPACING, halfLength - 6), HALF_WIDTH, 4.4)
    .brokenDeck({ bankX: -halfLength, breakX: -4.6 * squeeze, halfWidth: HALF_WIDTH })
    .brokenDeck({ bankX: halfLength, breakX: 5 * squeeze, halfWidth: HALF_WIDTH })
    .makeshiftPlanks(REPAIR_PLANKS.map(([x, ...plank]) => [x * squeeze, ...plank]))
    .looseParapet(0.7 - HALF_WIDTH, stretchedParapet(UPPER_PARAPET, squeeze, halfLength, 1))
    .looseParapet(HALF_WIDTH - 0.7, stretchedParapet(LOWER_PARAPET, squeeze, halfLength, 3))
    .moss(MOSS_PLACES.map(([x, y, radius]) => [x * squeeze, y, radius]))
    .moss(
      mirroredSpots(NORMAL_HALF_LENGTH + 2, EXTRA_MOSS_SPACING, halfLength - 2).map((x, i) => [
        x,
        i % 4 === 1 || i % 4 === 2 ? 5 : -5,
        1.4,
      ]),
    );
}

/** Places de part et d'autre du milieu, de `first` à `last`. */
function mirroredSpots(first: number, spacing: number, last: number): number[] {
  const spots: number[] = [];
  for (let x = first; x <= last; x += spacing) spots.push(-x, x);
  return spots;
}

/** Les pierres d'un parapet, resserrées si le pont est court, et complétées jusqu'aux bouts s'il est long. */
function stretchedParapet(
  stones: [x: number, length: number][],
  squeeze: number,
  halfLength: number,
  missingRank: number,
): [x: number, length: number][] {
  const lastStone = halfLength - EXTRA_STONE_LENGTH / 2,
    extraStones = mirroredSpots(FIRST_EXTRA_STONE, EXTRA_STONE_SPACING, lastStone).filter(
      (_, i) => i % MISSING_STONE_PERIOD !== missingRank,
    );
  return [
    ...stones.map(([x, length]): [number, number] => [x * squeeze, length * squeeze]),
    ...extraStones.map((x): [number, number] => [x, EXTRA_STONE_LENGTH]),
  ];
}

/** Planches tombées, qui flottent sous le pont. */
const FLOATING_PLANKS: MakeshiftPlank[] = [
  [-6.2, 9.4, 6, 1.3, 0.5, -0.06],
  [5.6, -9.2, 5.2, 1.3, -0.4, 0.02],
];

/** Les trois poutres qui portent le tablier : on les voit là où il manque des planches. Place, angle à la longueur normale, et clarté. */
const DECK_BEAMS: [x: number, y: number, angle: number, tone: number][] = [
  [0, -4.2, 0.008, -0.16],
  [0.2, 0.2, -0.006, -0.2],
  [-0.2, 4.1, 0.004, -0.16],
];
const BEAM_WIDTH = 1.3;

/** Ce qui reste du tablier : planches de travers, cassées ou manquantes, et une planche neuve clouée en long. */
const WORN_PLANKS: MakeshiftPlank[] = [
  [-17.1, 0.1, 12.4, 1.7, 1.56, 0.1],
  [-15.3, -0.2, 12, 1.6, 1.6, 0.2],
  [-13.6, 0.3, 12.5, 1.6, 1.55, 0.04],
  [-11.8, 0, 11.8, 1.7, 1.62, 0.16],
  [-9.9, -2.6, 6.8, 1.6, 1.5, 0.08],
  [-6.6, 0.2, 12.3, 1.7, 1.52, 0.24],
  [-4.8, -0.2, 12, 1.6, 1.6, 0.06],
  [-2.8, 0.4, 12.6, 1.6, 1.68, 0.14],
  [1.7, 0.1, 12.2, 1.7, 1.5, 0.02],
  [3.6, 2.7, 6.6, 1.6, 1.6, 0.2],
  [7, -0.2, 12.3, 1.7, 1.61, 0.12],
  [8.8, 0.2, 12, 1.6, 1.55, 0.26],
  [10.7, 0, 12.5, 1.7, 1.64, 0.05],
  [13.6, 0.1, 12.1, 1.7, 1.53, 0.18],
  [15.4, -0.1, 12.4, 1.6, 1.58, 0.08],
  [17.1, 0.1, 12, 1.6, 1.56, 0.2],
  [4.2, -1.9, 9.6, 1.6, 0.1, 0.44],
];

/** Pont de bois délabré : planches manquantes, rambardes cassées et une corde pour tout garde-corps. */
export function buildRundownWoodenBridge(bridge: CityBridgeBuilder) {
  const { halfLength } = bridge,
    bays = bridgeBays(halfLength * 2, NORMAL_HALF_LENGTH * 2);
  for (const bay of bays)
    bridge.makeshiftPlanks(planksInBay(FLOATING_PLANKS, bay)).piles(
      [-10.5, 0.6, 10.2].map((x) => xInBay(bay, x)),
      HALF_WIDTH,
    );
  bridge.makeshiftPlanks(
    DECK_BEAMS.map(([x, y, angle, tone]) => [
      x,
      y,
      halfLength * 2 - 1,
      BEAM_WIDTH,
      // une poutre plus longue penche moins, pour rester sous le tablier
      (angle * NORMAL_HALF_LENGTH) / halfLength,
      tone,
    ]),
  );
  for (const bay of bays) bridge.makeshiftPlanks(planksInBay(WORN_PLANKS, bay));
  for (const bay of bays) addBrokenRails(bridge, bay, bay === bays[0], bay === bays[bays.length - 1]);
}

/** Les planches d'une travée : elles s'écartent avec elle, sans changer de largeur. */
const planksInBay = (planks: MakeshiftPlank[], bay: BridgeBay): MakeshiftPlank[] =>
  planks.map(([x, y, length, width, angle, tone]) => [
    xInBay(bay, x),
    y * bay.side,
    length,
    width,
    angle * bay.side,
    tone,
  ]);

/** Ce qui reste des rambardes d'une travée : une corde d'un côté, un morceau tombé de l'autre, et un peu de mousse. */
function addBrokenRails(bridge: CityBridgeBuilder, bay: BridgeBay, isFirst: boolean, isLast: boolean) {
  const { side } = bay,
    railY = side * (HALF_WIDTH - 0.5),
    at = (x: number) => xInBay(bay, x),
    start = at((isFirst ? 0.7 : 0) - NORMAL_HALF_LENGTH),
    end = at(NORMAL_HALF_LENGTH - (isLast ? 0.7 : 0));
  bridge
    .handrail(-railY, start, at(-7))
    .slackRope([at(-7), -railY], [at(6.6), -railY], -1.6 * side)
    .handrail(-railY, at(6.6), end)
    .handrail(railY, start, at(-12))
    .makeshiftPlanks(planksInBay([[-8.6, 6.5, 7, 0.9, 0.32, 0.3]], bay))
    .handrail(railY, at(1.4), at(11.6))
    .moss([
      [at(-14.6), side * 5, 1.3],
      [at(12.4), side * -4.9, 1.4],
      [at(15.6), side * 4.9, 1.2],
    ]);
}
