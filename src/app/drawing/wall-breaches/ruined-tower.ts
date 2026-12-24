/**
 * ruined-tower
 * La tour éventrée d'une brèche : son pied creux encombré de pierres et de poutres, et le pan qui tient encore debout.
 */
import { TAU } from '../../core/constants.js';
import { drawRoundTower } from '../city-walls/wall-towers.js';
import { fadeColor } from '../plazas/plaza-colors.js';
import { handDrawnRound, polarPoint, polygonShape } from '../plazas/plaza-geometry.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { WALL_DESIGNS } from '../wall-styles/wall-designs.js';
import type { BreachScene } from './breach-scene.js';
import { drawBeam, drawTrunk } from './breach-timber.js';
import { drawFallenStone, scatterStones } from './fallen-stones.js';

/** Place de la tour le long du mur, rayon de son pied et de son creux. */
export const TOWER_ALONG = -21;
const BASE_RADIUS = 10.6;
const HOLLOW_RADIUS = 7.2;
/** Rayon du pan debout, et pierres de la couronne du pied. */
const STANDING_RADIUS = 10;
const BASE_STONES = 26;
/** Rayon d'un poteau, quand la tour est en bois. */
const BASE_POST_RADIUS = 1;
/** Bord cassé du pan debout, autour du centre de la tour ; les deux premiers et le dernier points sont hors de la tour. */
const BROKEN_EDGE: Point[] = [
  [-14, -14],
  [6.5, -14],
  [5, -8.5],
  [2, -7.8],
  [2.6, -4.6],
  [-1.4, -3.4],
  [-0.6, -0.4],
  [-4, 1],
  [-3.2, 4.2],
  [-6.6, 5.4],
  [-7.4, 9.5],
  [-14, 12],
];
/** Poutres du plancher tombées dans le creux. */
const FALLEN_BEAMS: [Point, Point][] = [
  [
    [-5, 3.4],
    [5.4, -2],
  ],
  [
    [-1, 6],
    [3.6, -5],
  ],
];

/** Point du repère de la brèche, donné autour du centre de la tour. */
const aroundTower = ([along, across]: Point): Point => [TOWER_ALONG + along, across];

/** Le pied de la tour et son creux. */
function drawTowerBase(scene: BreachScene) {
  const { palette, pen } = scene,
    center = scene.at(TOWER_ALONG, 0),
    base = polygonShape(handDrawnRound(...center, BASE_RADIUS, pen.random, 0.05, 20));
  pen.castShadow(base, 3);
  pen.fillShape(base, palette.stoneDark);
  pen.ring(...center, BASE_RADIUS, 1, palette.outline);
  for (let i = 0; i < BASE_STONES; i++) {
    const place = polarPoint((i / BASE_STONES) * TAU, 8.9, ...center);
    if (scene.isWooden) drawTrunk(scene, place, BASE_POST_RADIUS);
    else drawFallenStone(scene, place, 1.45, i % 3 ? palette.stone : palette.merlon);
  }
  pen.fillDisc(...center, HOLLOW_RADIUS, pen.tones.opening);
  pen.fillDisc(center[0] + 0.8, center[1] + 0.9, HOLLOW_RADIUS - 0.9, fadeColor(palette.stoneDark, 0.55));
  pen.ring(...center, HOLLOW_RADIUS, 0.8, palette.outline);
  for (const [from, to] of FALLEN_BEAMS) drawBeam(scene, aroundTower(from), aroundTower(to), 1.7);
  scatterStones(scene, 15, [0.7, 1.9], () => {
    const [along, across] = polarPoint(pen.random() * TAU, Math.sqrt(pen.random()) * 5.6);
    return { along: TOWER_ALONG + along, across, size: pen.random() };
  });
}

/** Le pan debout, découpé dans une tour entière, et son ombre sur le creux. */
function drawStandingPart(scene: BreachScene) {
  const { pen, setting } = scene,
    center = scene.at(TOWER_ALONG, 0),
    edge = BROKEN_EDGE.map(aroundTower),
    shadowEdge = edge.map(([along, across]): Point => [along + 1.2, across + 1.3]);
  pen.inside(scene.shape(shadowEdge), () => pen.fillDisc(...center, STANDING_RADIUS, 'rgba(20,14,8,.3)'));
  pen.inside(scene.shape(edge), () =>
    pen.placed(...center, 0, () => {
      if (setting.wallStyle) WALL_DESIGNS[setting.wallStyle].drawTower(pen, STANDING_RADIUS);
      else drawRoundTower(pen.context, STANDING_RADIUS);
    }),
  );
  const crest = edge.slice(2, -1);
  crest.slice(1).forEach((to, i) => scene.line(crest[i], to, 1.1));
}

/** Dessine la tour éventrée. */
export function drawRuinedTower(scene: BreachScene) {
  drawTowerBase(scene);
  drawStandingPart(scene);
}
