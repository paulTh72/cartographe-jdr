/**
 * market-extras
 * Ce qui entoure les stands du marché : le parasol et son étal rond, la charrette de foin, les tonneaux et les sacs.
 */
import { TAU } from '../../core/constants.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { vividOrPlain } from './plaza-colors.js';
import { discShape, handDrawnRound, polarPoint, polygonShape, rectangleAt } from './plaza-geometry.js';
import { PlazaPen } from './plaza-pen.js';
import { drawFruit } from './stall-goods.js';

/** Parasol : rayon, hauteur de son sommet sur le dessin, nombre de quartiers et angle du premier. */
const PARASOL_RADIUS = 9;
const PARASOL_TOP_Y = -0.8;
const PARASOL_PANELS = 10;
const FIRST_PANEL_ANGLE = 0.2;
const PARASOL_FRUITS = 9;
const FRUIT_COLORS = ['#c8472f', '#7f9d4c', '#e0a33a'];
/** Foin de la charrette : milieu du tas et nombre de brins. */
const HAY_X = -2;
const HAY_STRANDS = 46;
/** Tonneaux et sacs : position et rayon. */
const BARRELS = [
  [-4.5, -3.4, 3.4],
  [2.6, -4.2, 3.1],
  [-1.4, 2.6, 3.3],
];
const SACKS = [
  [5.4, 2.6, 2.9],
  [3.2, 7, 2.6],
];

/** Parasol rayé au-dessus d'un étal rond de fruits. */
export function drawParasol(pen: PlazaPen) {
  const { wood, wall } = pen.tones;
  pen.drum(0, 1.4, 9.6, wood, 0.45, 1.6);
  for (let i = 0; i < PARASOL_FRUITS; i++) {
    const angle = 0.2 + (i / (PARASOL_FRUITS - 1)) * 2.7,
      color = vividOrPlain(pen.tones, FRUIT_COLORS[i % 3], wall[i % 3]);
    drawFruit(pen, Math.cos(angle) * 9.3, 1.5 + Math.sin(angle) * 9.1, 0.62, color);
  }
  pen.castShadow(discShape(0, -0.6, PARASOL_RADIUS - 1), 2.6);
  drawParasolCloth(pen);
  pen.drum(0, PARASOL_TOP_Y, 1, wood, 0.36, 0.5);
}

/** La toile du parasol : quartiers de deux couleurs, baleines et couture. */
function drawParasolCloth(pen: PlazaPen) {
  const { wall, thatch, ink, hatch } = pen.tones,
    colors = vividOrPlain(pen.tones, ['#f3e3b6', '#c98a35'], [wall[0], thatch[2]]),
    at = (angle: number, distance: number) => polarPoint(angle, distance, 0, PARASOL_TOP_Y),
    top = at(0, 0),
    panels = Array.from({ length: PARASOL_PANELS }, (_, i) => {
      const from = (i * TAU) / PARASOL_PANELS + FIRST_PANEL_ANGLE,
        to = from + TAU / PARASOL_PANELS;
      return {
        from,
        to,
        rim: [from, (from + to) / 2, to].map((angle, k) => at(angle, k === 1 ? 8.37 : PARASOL_RADIUS)),
      };
    });
  panels.forEach(({ rim }, i) => pen.fillPolygon([top, ...rim], colors[i % 2]));
  pen.shade(polygonShape(panels.flatMap(({ rim }) => rim)), ink, 0.26);
  for (const { from, to, rim } of panels) {
    pen.line(top, rim[0], 0.32);
    pen.curve(rim, 0.46, ink, 0.4);
    pen.curve([at(from + 0.08, 5.58), at((from + to) / 2, 5.4), at(to - 0.08, 5.58)], 0.22, hatch, 0.2);
  }
}

/** Charrette de foin, brancards à droite. */
export function drawHayCart(pen: PlazaPen) {
  const { wood, beam, ink, hatch } = pen.tones,
    bed = rectangleAt(HAY_X, 0, 16, 9.4);
  pen.castShadow(polygonShape(bed), 2);
  for (const side of [-1, 1]) drawCartWheel(pen, side);
  for (const y of [-3, 3]) {
    pen.line([6, y], [15, y * 0.8], 1, ink, 0.02);
    pen.line([6, y], [14.8, y * 0.8], 0.55, wood[0], 0.02);
  }
  pen.line([13.4, -2.6], [13.4, 2.6], 0.6, beam);
  pen.block(bed, wood, 0.55);
  for (let i = 1; i < 6; i++) pen.line([-10 + i * 2.7, -4.6], [-10 + i * 2.7, 4.6], 0.24, hatch);
  drawHay(pen);
}

/** Une roue vue par la tranche, de chaque côté de la caisse. */
function drawCartWheel(pen: PlazaPen, side: number) {
  const { wood } = pen.tones,
    y = side * 6;
  pen.block(rectangleAt(-2.5, y, 8.6, 1.5), [wood[0], wood[2], wood[2]], 0.4, 1);
  for (let i = 0; i < 5; i++) pen.line([-5.8 + i * 1.7, y - 0.6], [-5.7 + i * 1.7, y + 0.6], 0.22);
  pen.drum(-2.5, y + side, 0.6, wood, 0.3);
}

/** Le tas de foin, brin par brin. */
function drawHay(pen: PlazaPen) {
  const { wheat } = pen.tones,
    pile = handDrawnRound(0, 0, 5.2, pen.random, 0.1, 12).map(([x, y]): Point => [HAY_X + x * 1.32, y * 0.78]),
    shape = polygonShape(pile);
  pen.castShadow(shape, 0.9);
  pen.fillSmooth(pile, wheat[1]);
  pen.shade(shape, wheat[2], 0.55);
  for (let i = 0; i < HAY_STRANDS; i++) {
    const angle = pen.random() * TAU,
      distance = Math.sqrt(pen.random()),
      x = HAY_X + Math.cos(angle) * distance * 6,
      y = Math.sin(angle) * distance * 3.5,
      lean = angle + pen.jitter();
    pen.line([x, y], [x + Math.cos(lean) * 1.7, y + Math.sin(lean) * 1.1], 0.26, wheat[i % 3 ? 2 : 0]);
  }
}

/** Trois tonneaux debout et deux sacs de grain ouverts. */
export function drawBarrelsAndSacks(pen: PlazaPen) {
  for (const [x, y, radius] of BARRELS) drawBarrel(pen, x, y, radius);
  for (const [x, y, radius] of SACKS) drawSack(pen, x, y, radius);
}

/** Un tonneau vu du dessus : cerclage, douves et bonde. */
function drawBarrel(pen: PlazaPen, x: number, y: number, radius: number) {
  pen.drum(x, y, radius, pen.tones.wood, 0.55, 1.6);
  pen.ring(x, y, radius * 0.8, 0.32);
  pen.inside(discShape(x, y, radius * 0.78), () => {
    for (const share of [-0.5, -0.18, 0.15, 0.48]) {
      const staveX = x + share * radius;
      pen.line([staveX, y - radius], [staveX + 0.1, y + radius], 0.24, pen.tones.hatch);
    }
  });
  pen.fillDisc(x + radius * 0.2, y + radius * 0.35, 0.34, pen.tones.ink);
}

/** Un sac ouvert, plein de grain. */
function drawSack(pen: PlazaPen, x: number, y: number, radius: number) {
  const { wall, wood, wheat, ink, hatch } = pen.tones,
    edge = handDrawnRound(x, y, radius, pen.random, 0.09, 10),
    shape = polygonShape(edge);
  pen.castShadow(shape, 1.3);
  pen.fillSmooth(edge, wall[2]);
  pen.shade(shape, wood[2], 0.35);
  pen.curve(edge.slice(0, 6), 0.52, ink, 0.5);
  pen.curve(edge.slice(5), 0.42, ink, 0.5);
  pen.drum(x, y, radius * 0.55, wheat, 0.3);
  pen.specks(x, y, 7, 1.8, 0.17);
  for (let i = 0; i < 6; i++) {
    const angle = (i * TAU) / 6;
    pen.line(polarPoint(angle, radius * 0.62, x, y), polarPoint(angle, radius * 0.9, x, y), 0.24, hatch);
  }
}
