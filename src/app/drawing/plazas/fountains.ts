/**
 * fountains
 * Les deux fontaines des grandes places, vues du dessus : la grande fontaine à trois vasques, et le bassin à quatre
 * lobes avec son jet et ses quatre socles.
 */
import { TAU } from '../../core/constants.js';
import type { MaterialTones } from '../countryside/countryside-tones.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { PlazaPen } from './plaza-pen.js';
import { polarPoint, polygonShape, regularPolygon } from './plaza-geometry.js';

/** Jets de la grande fontaine : leur nombre et l'angle du premier. */
const JETS = 8;
const FIRST_JET_ANGLE = 0.2;
/** Bassin à lobes : nombre de lobes, distance de leur centre, rayon au bord et rayon de l'eau. */
const LOBES = 4;
const LOBE_DISTANCE = 7.6;
const LOBE_RADIUS = 9.2;
const LOBE_WATER_RADIUS = 6.6;
/** Demi-ouverture d'un lobe en radians, et nombre de points d'une moitié. */
const LOBE_HALF_ANGLE = 1.62;
const HALF_LOBE_POINTS = 5;

/** Pierre claire, pour qu'une marche se détache de la suivante. */
const paleStone = ({ tones: { stone } }: PlazaPen): MaterialTones => [stone[0], stone[0], stone[2]];

/** Grande fontaine à trois vasques. */
export function drawGrandFountain(pen: PlazaPen) {
  const { stone, water } = pen.tones;
  pen.drum(0, 0, 19, stone, 0.45, 2);
  pen.radialJoints({ inner: 16.4, outer: 19, count: 34 });
  pen.drum(0, 0, 16.2, paleStone(pen), 0.6, 1.6);
  pen.radialJoints({ inner: 13.6, outer: 16.2, count: 22 });
  pen.drum(0, 0, 13.4, water, 0.45);
  pen.ripples(0, 0, 9.4, 13, 12);
  drawFallingJets(pen);
  pen.drum(0, 0, 7.8, stone, 0.55, 1.5);
  pen.radialJoints({ inner: 6.4, outer: 7.8, count: 14 });
  pen.drum(0, 0, 6.3, water, 0.35);
  pen.ripples(0, 0, 3.8, 6, 6);
  pen.drum(0, 0, 3.4, stone, 0.45, 1);
  pen.drum(0, 0, 2.4, water, 0.3);
  pen.drum(0, 0, 1, stone, 0.35, 0.6);
}

/** L'eau qui tombe de la vasque du milieu dans le grand bassin, et ses éclaboussures. */
function drawFallingJets(pen: PlazaPen) {
  const foam = pen.tones.water[0];
  for (let i = 0; i < JETS; i++) {
    const angle = (i * TAU) / JETS + FIRST_JET_ANGLE;
    pen.curve([polarPoint(angle, 7), polarPoint(angle, 9), polarPoint(angle + 0.07, 10.8)], 0.8, foam, 0.35);
    for (const side of [-0.12, 0.12]) {
      const splash = [
        polarPoint(angle + side, 11),
        polarPoint(angle + side * 1.6, 11.8),
        polarPoint(angle + side * 0.6, 12.3),
      ];
      pen.curve(splash, 0.34, foam, 0.2);
    }
  }
}

/** Direction du lobe numéro `lobe`. */
const lobeAngle = (lobe: number) => (lobe * TAU) / LOBES;

/** Contour du bassin : les lobes à la suite, chacun avec le même nombre de points. */
function lobedOutline(radius: number): Point[][] {
  return Array.from({ length: LOBES }, (_, lobe) => {
    const [centerX, centerY] = polarPoint(lobeAngle(lobe), LOBE_DISTANCE),
      points: Point[] = [];
    for (let i = -HALF_LOBE_POINTS; i <= HALF_LOBE_POINTS; i++)
      points.push(polarPoint(lobeAngle(lobe) + (i / HALF_LOBE_POINTS) * LOBE_HALF_ANGLE, radius, centerX, centerY));
    return points;
  });
}

/** Contour à la plume : deux traits effilés par lobe. */
function outlineLobes(pen: PlazaPen, lobes: Point[][], width: number) {
  for (const lobe of lobes) {
    pen.curve(lobe.slice(0, HALF_LOBE_POINTS + 1), width, pen.tones.ink, 0.5);
    pen.curve(lobe.slice(HALF_LOBE_POINTS), width, pen.tones.ink, 0.5);
  }
}

/** Joints de la margelle, rayonnants autour du centre de chaque lobe. */
function drawLobeJoints(pen: PlazaPen) {
  for (let lobe = 0; lobe < LOBES; lobe++)
    for (let i = -4; i <= 4; i++) {
      const angle = lobeAngle(lobe) + i * 0.36,
        [x, y] = polarPoint(lobeAngle(lobe), LOBE_DISTANCE);
      pen.line(polarPoint(angle, 6.6, x, y), polarPoint(angle, 9.1, x, y), 0.3, pen.tones.hatch);
    }
}

/** Bassin à quatre lobes, jet au milieu et socles aux angles. */
export function drawLobedFountain(pen: PlazaPen) {
  const { stone, water } = pen.tones,
    rim = lobedOutline(LOBE_RADIUS),
    basin = lobedOutline(LOBE_WATER_RADIUS),
    rimShape = polygonShape(rim.flat()),
    waterShape = polygonShape(basin.flat());
  pen.castShadow(rimShape, 2);
  pen.fillShape(rimShape, stone[1]);
  pen.shade(rimShape, stone[2], 0.45);
  drawLobeJoints(pen);
  pen.fillShape(waterShape, water[1]);
  pen.shade(waterShape, water[2], 0.35);
  pen.inside(waterShape, () => pen.ripples(0, 0, 4, 13.6, 16));
  outlineLobes(pen, rim, 0.7);
  outlineLobes(pen, basin, 0.5);
  drawCentralJet(pen);
  for (let i = 0; i < LOBES; i++) {
    const angle = lobeAngle(i) + TAU / 8,
      [x, y] = polarPoint(angle, 11);
    pen.block(regularPolygon(x, y, 3, 4, angle), paleStone(pen), 0.45);
    pen.drum(x, y, 1.4, stone, 0.35);
  }
}

/** Le socle du milieu et son eau qui retombe tout autour. */
function drawCentralJet(pen: PlazaPen) {
  const { stone, water } = pen.tones;
  pen.drum(0, 0, 4, stone, 0.5, 1.4);
  pen.radialJoints({ inner: 2.6, outer: 4, count: 10 });
  pen.drum(0, 0, 2.5, water, 0.3);
  for (let i = 0; i < 9; i++) {
    const angle = (i * TAU) / 9,
      [endX, endY] = polarPoint(angle, 5.8);
    pen.curve([polarPoint(angle, 0.6), polarPoint(angle, 3), [endX, endY + 0.4]], 0.5, water[0], 0.2);
  }
}
