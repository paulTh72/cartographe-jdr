/**
 * breach-timber
 * Le bois des brèches : poutres équarries, rangée de troncs dressés côte à côte, et chevaux de frise.
 */
import { TAU } from '../../core/constants.js';
import { polarPoint, polygonShape } from '../plazas/plaza-geometry.js';
import type { Point } from '../sea-waves/wave-brush.js';
import type { BreachScene } from './breach-scene.js';

/** Veines d'une poutre : leur place en travers, de -1 à 1. */
const BEAM_GRAINS = [-0.6, 0.15, 0.6];
/** Rayon d'un tronc, ce qu'il peut avoir en plus, et jour entre deux troncs : ils se touchent sans se couvrir. */
const TRUNK_RADIUS = 1.6;
const TRUNK_RADIUS_SPREAD = 0.45;
const TRUNK_GAP = 0.3;
/** Pan éclairé d'un tronc taillé en pointe (en radians). */
const LIT_FACET = [0.95, 1.15, 1.35, 1.6].map((share) => share * Math.PI);
/** Cheval de frise : demi-longueur, et piques de part et d'autre de son milieu. */
const SPIKED_BEAM_HALF_LENGTH = 8;
const SPIKES_PER_SIDE = 3;
const SPIKE_SPACING = 2.1;

/** Poutre équarrie d'un point à l'autre du repère de la brèche. */
export function drawBeam(scene: BreachScene, from: Point, to: Point, width: number) {
  const { palette, pen } = scene,
    [startX, startY] = scene.at(...from),
    [endX, endY] = scene.at(...to),
    length = Math.hypot(endX - startX, endY - startY) || 1,
    sideX = ((startY - endY) / length) * (width / 2),
    sideY = ((endX - startX) / length) * (width / 2),
    outline: Point[] = [
      [startX + sideX, startY + sideY],
      [endX + sideX * 0.9, endY + sideY * 0.9],
      [endX - sideX, endY - sideY],
      [startX - sideX * 0.9, startY - sideY * 0.9],
    ],
    shape = polygonShape(outline);
  pen.castShadow(shape, 1.1);
  pen.fillShape(shape, palette.wood);
  pen.inside(shape, () => {
    for (const grain of BEAM_GRAINS)
      pen.line(
        [startX + sideX * grain, startY + sideY * grain],
        [endX + sideX * grain, endY + sideY * grain],
        0.32,
        grain < 0 ? palette.woodLight : palette.woodDark,
        0.01,
      );
  });
  pen.outline(outline, 0.5);
}

/** Planche clouée en trois points. */
export function drawNailedPlank(scene: BreachScene, from: Point, to: Point) {
  drawBeam(scene, from, to, 1.9);
  for (const share of [0.15, 0.5, 0.85]) {
    const nail = scene.at(from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share);
    scene.pen.fillDisc(...nail, 0.4, scene.palette.outline);
  }
}

/** Rangée de troncs dressés, vus du dessus, d'une distance à l'autre le long du mur. */
export function drawTrunkRow(scene: BreachScene, from: number, to: number) {
  const { palette, pen } = scene,
    trunks: { center: Point; radius: number }[] = [],
    pickRadius = () => TRUNK_RADIUS + pen.random() * TRUNK_RADIUS_SPREAD;
  let along = from;
  for (let radius = pickRadius(); along + 2 * radius <= to; radius = pickRadius()) {
    trunks.push({ center: scene.at(along + radius, pen.jitter(0.7)), radius });
    along += 2 * radius + TRUNK_GAP;
  }
  for (const { center, radius } of trunks) pen.fillDisc(center[0] + 0.9, center[1] + 1.3, radius + 0.1, palette.shadow);
  for (const { center, radius } of trunks) drawTrunk(scene, center, radius);
}

/** Un tronc taillé en pointe : bois, pan éclairé, cerne, fente, contour et cœur. */
function drawTrunk({ palette, pen }: BreachScene, center: Point, radius: number) {
  pen.fillDisc(...center, radius, palette.wood);
  pen.fillPolygon(
    [center, ...LIT_FACET.map((angle) => polarPoint(angle, radius * 0.94, ...center))],
    palette.woodLight,
  );
  pen.ring(...center, radius * 0.55, 0.28, palette.woodDark);
  pen.line(center, polarPoint(TAU / 10, radius * 0.9, ...center), 0.3, palette.woodDark);
  pen.ring(...center, radius, 0.5, palette.outline);
  pen.fillDisc(...center, 0.3, palette.outline);
}

/** Cheval de frise : une poutre hérissée de piques croisées. */
export function drawSpikedBeam(scene: BreachScene, along: number, across: number, tilt: number) {
  const { palette } = scene,
    place = (forward: number, sideways: number): Point => [
      along + forward * Math.cos(tilt) - sideways * Math.sin(tilt),
      across + forward * Math.sin(tilt) + sideways * Math.cos(tilt),
    ];
  for (let spike = -SPIKES_PER_SIDE; spike <= SPIKES_PER_SIDE; spike++)
    for (const side of [-1, 1]) {
      const middle = spike * SPIKE_SPACING,
        from = place(middle - side * 0.7, -side * 3),
        to = place(middle + side, side * 3.4);
      scene.line([from[0] + 0.7, from[1] + 0.8], [to[0] + 0.7, to[1] + 0.8], 0.9, palette.shadow);
      scene.line(from, to, 1.15);
      scene.line(from, to, 0.6, palette.woodLight);
    }
  drawBeam(scene, place(-SPIKED_BEAM_HALF_LENGTH, 0), place(SPIKED_BEAM_HALF_LENGTH, 0), 1.7);
}
