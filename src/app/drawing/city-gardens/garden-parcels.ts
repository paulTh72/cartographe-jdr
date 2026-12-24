/**
 * garden-parcels
 * Le jardin en parcelles : les mêmes parcelles irrégulières que les champs, une plantation dans chacune (rangs de
 * fleurs, massif, lavande, rosiers ou potager), une haie basse autour et une bande d'herbe entre elles.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { type ParcelShape, parcelShape } from '../field-parcels.js';
import { fadeColor, vividOrPlain } from '../plazas/plaza-colors.js';
import { pointBetween, polygonShape } from '../plazas/plaza-geometry.js';
import type { PlazaPen } from '../plazas/plaza-pen.js';
import type { Point } from '../sea-waves/wave-brush.js';
import {
  drawCabbage,
  drawFlower,
  drawGrassBlades,
  drawHedge,
  drawLavender,
  drawRosebush,
  flowerColors,
  soilColor,
} from './garden-plants.js';
import { clearanceIn, shrinkToward } from './garden-shape.js';

/** Une parcelle à planter : son contour, son milieu et la direction de ses rangs. */
interface Plot {
  outline: Point[];
  center: Point;
  angle: number;
  /** Nombre fixe de la parcelle, qui décale ses couleurs. */
  shift: number;
}

/** Largeur de la haie basse, et place que les plantes lui laissent. */
const HEDGE_WIDTH = 1.15;
const PLANT_CLEARANCE = 1.7;
/** La parcelle rentre d'autant vers son milieu : cela laisse la bande d'herbe entre deux parcelles. */
const PLOT_SHARE = 0.92;
/** Les coins au bord du jardin sont coupés à cette part de leurs deux côtés, puis au tiers. */
const CORNER_CUT = 0.24;
/** Demi-longueur des rangs : ils traversent la parcelle. */
const ROW_REACH = 13;
const SOIL_LINE_GAP = 1.7;
/** Trois rosiers par parcelle, autour du milieu. */
const ROSEBUSH_SPOTS: Point[] = [
  [-3.4, -2.9],
  [3.2, -3.2],
  [0, 3.4],
];
/** Graine du choix de la plantation d'une parcelle. */
const PLANTING_SEED = 71;

/** Contour d'une parcelle : ses coins au bord du jardin sont arrondis. */
function plotOutline({ rounded, touching }: ParcelShape): Point[] {
  const corners = rounded as Point[];
  return corners.flatMap((corner, k): Point[] => {
    if (touching[k] >= 3) return [corner];
    const before = corners[(k + 3) % 4],
      after = corners[(k + 1) % 4],
      cut = pointBetween(
        pointBetween(corner, before, CORNER_CUT / 3),
        pointBetween(corner, after, CORNER_CUT / 3),
        0.5,
      );
    return [pointBetween(corner, before, CORNER_CUT), cut, pointBetween(corner, after, CORNER_CUT)];
  });
}

/** Appelle `plant` à chaque place d'une plante, en rangs décalés d'un sur deux. */
function plantRows(pen: PlazaPen, plot: Plot, gap: number, step: number, plant: (place: Point, row: number) => void) {
  const { outline, center, angle } = plot,
    cosine = Math.cos(angle),
    sine = Math.sin(angle);
  for (let across = -ROW_REACH, row = 0; across <= ROW_REACH; across += gap, row++)
    for (let along = -ROW_REACH + ((row % 2) * step) / 2; along <= ROW_REACH; along += step) {
      const place: Point = [
        center[0] + along * cosine - across * sine + pen.jitter(0.6),
        center[1] + along * sine + across * cosine + pen.jitter(0.6),
      ];
      if (clearanceIn(outline, place) > PLANT_CLEARANCE) plant(place, row);
    }
}

/** Sol de la parcelle : de l'herbe, ou de la terre bêchée avec ses sillons. */
function paintPlotGround(pen: PlazaPen, { outline, center, angle }: Plot, isGrass: boolean) {
  const shape = polygonShape(outline),
    grass = vividOrPlain(pen.tones, '#9dbb6b', pen.tones.meadow[0]),
    { context } = pen;
  pen.fillShape(shape, fadeColor(isGrass ? grass : soilColor(pen), 0.85));
  pen.shade(shape, pen.tones.ink, 0.12);
  if (isGrass) return;
  pen.inside(shape, () =>
    pen.placed(...center, angle, () => {
      context.beginPath();
      for (let across = -ROW_REACH; across < ROW_REACH; across += SOIL_LINE_GAP) {
        context.moveTo(-ROW_REACH, across);
        context.lineTo(ROW_REACH, across + pen.jitter(0.5));
      }
      context.strokeStyle = fadeColor(pen.tones.ink, 0.26);
      context.lineWidth = 0.28;
      context.stroke();
    }),
  );
}

/** Rangs de fleurs, une couleur par rang. */
function plantFlowerRows(pen: PlazaPen, plot: Plot) {
  const colors = flowerColors(pen);
  paintPlotGround(pen, plot, false);
  plantRows(pen, plot, 3.4, 2.7, (place, row) => drawFlower(pen, place, 1.2, colors[(row + plot.shift) % 5]));
}

/** Massif : des fleurs serrées dans l'herbe, par anneaux de couleur. */
function plantFlowerBed(pen: PlazaPen, plot: Plot) {
  const colors = flowerColors(pen);
  paintPlotGround(pen, plot, true);
  plantRows(pen, plot, 4.5, 4.5, (place) => drawGrassBlades(pen, place));
  plantRows(pen, plot, 2.7, 2.9, ([x, y]) => {
    const fromCenter = Math.hypot(x - plot.center[0], y - plot.center[1]),
      ring = Math.floor((fromCenter + pen.random() * 1.6) / 3.2);
    drawFlower(pen, [x, y], 1.05 + pen.random() * 0.45, colors[(ring + plot.shift) % 5]);
  });
}

function plantLavender(pen: PlazaPen, plot: Plot) {
  paintPlotGround(pen, plot, false);
  plantRows(pen, plot, 3.7, 3, (place) => drawLavender(pen, place));
}

function plantRosebushes(pen: PlazaPen, plot: Plot) {
  const colors = flowerColors(pen),
    [pink, , , , red] = colors;
  paintPlotGround(pen, plot, true);
  for (const [dx, dy] of ROSEBUSH_SPOTS)
    drawRosebush(pen, [plot.center[0] + dx, plot.center[1] + dy], plot.shift % 2 ? pink : red);
}

/** Potager : deux rangs de choux, un rang de soucis. */
function plantVegetables(pen: PlazaPen, plot: Plot) {
  const [, yellow] = flowerColors(pen);
  paintPlotGround(pen, plot, false);
  plantRows(pen, plot, 4, 3.7, (place, row) => {
    if (row % 3 === 2) drawFlower(pen, place, 1.1, yellow);
    else drawCabbage(pen, place);
  });
}

const PLANTINGS = [plantFlowerRows, plantFlowerBed, plantLavender, plantRosebushes, plantVegetables];

/** Dessine la parcelle de la case (column, row) ; `isGarden` dit quelles cases sont dans le jardin. */
export function drawGardenParcel(
  pen: PlazaPen,
  column: number,
  row: number,
  isGarden: (column: number, row: number) => boolean,
) {
  const shape = parcelShape(column, row, isGarden),
    [first, second] = shape.corners,
    center: Point = [shape.centerX, shape.centerY],
    plot: Plot = {
      outline: shrinkToward(plotOutline(shape), center, PLOT_SHARE),
      center,
      angle: Math.atan2(second[1] - first[1], second[0] - first[0]),
      shift: Math.floor(randomAt(column, row, PLANTING_SEED + 1) * 5),
    };
  PLANTINGS[Math.floor(randomAt(column, row, PLANTING_SEED) * PLANTINGS.length)](pen, plot);
  drawHedge(pen, plot.outline, HEDGE_WIDTH);
}
