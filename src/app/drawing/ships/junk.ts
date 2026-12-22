/**
 * junk
 * La jonque : voiles lattées en éventail, château arrière au toit relevé, avant plat et œil peint à l'étrave.
 * Ordre du dessin : eau, mâts et voiles, rebord, château et toit, coque, avant plat, œil, lampions, écume.
 */
import { drawBalustrade, drawLongHull, drawStorey, drawWaistBulwark, topOf } from './castles.js';
import { drawRudder, drawWale } from './hull-parts.js';
import { paintSurface } from './paint-surface.js';
import { drawMast } from './rigging.js';
import { drawFlag } from './sails.js';
import type { ShipPen } from './ship-pen.js';
import {
  interpolate,
  lineOnSurface,
  panel,
  partOf,
  type Point,
  pointsAround,
  type ShipLine,
  smoothLine,
  type Surface,
} from './ship-surfaces.js';
import { SHIP_MATERIALS } from './ship-tones.js';
import { drawFoam, drawWaterUnderShip } from './ship-water.js';

const { darkWood, red, gold } = SHIP_MATERIALS;
const CLOTH = '#b4573a';
const CASTLE_WOOD = '#a8734a';
const BATTEN_COLOR = '#c9a05c';
const FLAG_COLOR = '#d9a83c';
const DECK = '-45,-19.4 -31,-16.4 -8,-13.8 16,-13.8 42,-17.6';

/** Voile lattée : ses deux bords, de haut en bas, et le nombre de panneaux entre ses lattes. */
interface FanSail {
  aftEdge: string;
  foreEdge: string;
  panels: number;
}

/** Voiles d'artimon, de misaine, puis la grande, par-dessus. */
const SAILS: FanSail[] = [
  { aftEdge: '-38,-59 -45,-47 -46,-37 -44,-30', foreEdge: '-24,-46 -22,-40 -22,-34 -23,-29', panels: 5 },
  { aftEdge: '26,-68 18,-55 15,-39 18,-23', foreEdge: '40,-54 43,-44 44,-34 43,-26', panels: 7 },
  { aftEdge: '-13,-94 -25,-74 -29,-49 -25,-23', foreEdge: '10,-73 14,-57 15,-39 13,-22', panels: 9 },
];
/** Entre deux lattes, la toile dépasse un peu de chaque côté. */
const SCALLOP_DEPTH = 1.1;
/** Reflet clair au milieu de chaque panneau de toile. */
const PANEL_GLINT = 'rgba(255,244,214,.1)';

/** Dessine la jonque. */
export function drawJunk(pen: ShipPen) {
  drawWaterUnderShip(pen, -39, 39);
  drawMast(pen, -31, -12, -58, 2, -2);
  drawMast(pen, 30, -12, -66, 2.1, 5);
  drawMast(pen, -2, -12, -95, 3);
  for (const fanSail of SAILS) drawFanSail(pen, fanSail);
  drawFlag(pen, [-2, -100], 14, 3.6, FLAG_COLOR, { tip: 0.08, wave: 1.3 });
  pen.pole([-2, -94], [-2, -101], 0.9, 0.7);
  drawFlag(pen, [35, -70], 10, 2.8, FLAG_COLOR, { tip: 0.08, wave: 1 });
  drawRudder(pen, [-43.4, -14], darkWood);
  const roof = drawSternCastle(pen),
    hullShape = { top: DECK, bottom: '-39,0 -12,1.2 12,1.2 33,0', bowBulge: 1.4, sternBulge: 0.8 };
  const hull = drawLongHull(
    pen,
    { ...hullShape, planks: 8, wales: [0.5] },
    { wood: '#84533a', trim: red, dark: darkWood },
  );
  drawWale(pen, hull, [0.09, 0.05, gold]);
  drawFlatBow(pen, hull);
  const [aftX, aftY] = roof(0, 1),
    [foreX, foreY] = roof(1, 1);
  drawPaperLantern(pen, [aftX + 0.6, aftY]);
  drawPaperLantern(pen, [foreX - 0.6, foreY]);
  drawFoam(pen, -36, 33);
}

/** Voile en éventail : panneaux bombés, lattes, et une écoute par latte. */
function drawFanSail(pen: ShipPen, { aftEdge, foreEdge, panels }: FanSail) {
  const aftLine = smoothLine(aftEdge),
    foreLine = smoothLine(foreEdge);
  const cloth: Surface = (u, v) => {
    const [aftX, aftY] = aftLine(v),
      [foreX, foreY] = foreLine(v),
      bulge = v < 0.999 ? Math.abs(Math.sin(Math.PI * v * panels)) * Math.abs(u - 0.5) * 2 * SCALLOP_DEPTH : 0;
    return [
      interpolate(aftX, foreX, u) + (u < 0.5 ? -1 : 0.7) * bulge,
      interpolate(aftY, foreY, u) + Math.sin(Math.PI * u),
    ];
  };
  const band = (from: number, to: number) => [
    ...lineOnSurface(cloth, 'v', from, 0, 1, 12),
    ...lineOnSurface(cloth, 'v', to, 1, 0, 12),
  ];
  paintSurface(pen, cloth, CLOTH, {
    seams: { axis: 'u', count: 7, alpha: 0.25, width: 0.24 },
    hatchAxis: 'u',
    hatchCount: 24,
    shade: 0.7,
    paintInside: () => {
      for (let i = 0; i < panels; i++) {
        pen.fill(band((i + 0.02) / panels, (i + 0.36) / panels), pen.shadeColor(0.5));
        pen.fill(band((i + 0.6) / panels, (i + 0.86) / panels), PANEL_GLINT);
      }
    },
  });
  for (let i = 0; i <= panels; i++) drawBatten(pen, cloth, i / panels, aftLine);
}

/** Une latte en travers de la voile (celles du haut et du bas sont plus fortes) et son écoute. */
function drawBatten(pen: ShipPen, cloth: Surface, v: number, aftLine: ShipLine) {
  const batten = lineOnSurface(cloth, 'v', v, -0.03, 1.03, 10),
    width = v > 0 && v < 1 ? 0.95 : 1.5,
    [clewX, clewY] = aftLine(1);
  pen.taperedLine(batten, width + pen.style.outlineWidth * 0.7, pen.style.ink, 0.8, 1);
  pen.taperedLine(batten, width, pen.color(BATTEN_COLOR), 0.8, 1);
  if (v > 0) pen.rope(cloth(0, v), [clewX - 7, clewY + 8], 0.6, 0.2, 0.55);
}

/** Rebord, château à deux étages et toit aux coins relevés. Rend le toit, où pendent les lampions. */
function drawSternCastle(pen: ShipPen): Surface {
  const deck = smoothLine(DECK);
  drawWaistBulwark(pen, deck, CASTLE_WOOD, { from: 0.355, to: 1, heights: [4, 5.4], trim: red });
  const lower = drawStorey(pen, deck, CASTLE_WOOD, {
    from: 0,
    to: 0.36,
    heights: [10, 8.8],
    sternRake: -2.4,
    trim: red,
    planks: 4,
  });
  const upper = drawStorey(pen, topOf(lower), CASTLE_WOOD, {
    from: 0,
    to: 0.52,
    heights: [6.6, 6.2],
    sternRake: -1.6,
    planks: 3,
  });
  for (const u of [0.18, 0.38, 0.58, 0.78]) drawLatticeWindow(pen, partOf(lower, u, 0.3, 0.1, 0.5));
  drawBalustrade(pen, topOf(lower), red, { from: 0.55, height: 2.6, count: 7 });
  const eaves = topOf(upper);
  const roof: Surface = (u, v) => {
    const [x, y] = eaves(interpolate(-0.16, 1.16, u)),
      ridge = 5.6 * (1 - v) * Math.sin(Math.PI * (0.06 + 0.88 * u)) ** 0.7,
      raisedCorner = 3.4 * Math.abs(2 * u - 1) ** 5;
    return [x + (u - 0.5) * 3 * v, y - ridge - 0.2 - raisedCorner + 1.2 * v];
  };
  paintSurface(pen, roof, '#47746a', {
    seams: { axis: 'u', count: 15 },
    hatchAxis: 'u',
    hatchCount: 18,
  });
  drawWale(pen, roof, [0.84, 0.2, gold]);
  return roof;
}

function drawLatticeWindow(pen: ShipPen, pane: Surface) {
  pen.shape([pane(0, 0), pane(1, 0), pane(1, 1), pane(0, 1)], '#f0cf78', { steps: 1, outline: 0.8 });
  pen.inkLine([pane(0, 0), pane(1, 1)], 0.3);
  pen.inkLine([pane(1, 0), pane(0, 1)], 0.3);
  pen.inkLine([pane(0.5, 0), pane(0.5, 1)], 0.3);
}

/** Avant plat vu de trois quarts, sa traverse rouge, et l'œil peint sur la coque. */
function drawFlatBow(pen: ShipPen, hull: Surface) {
  paintSurface(pen, panel('41,-23.4 48,-24.4 38.6,-1 34,0'), '#93593c', {
    seams: { axis: 'v', count: 8 },
    hatchAxis: 'v',
    shade: 1.2,
  });
  paintSurface(pen, panel('40.4,-25 49,-26.2 48,-23 40.6,-21.8'), red, { outline: 0.8 });
  const eye = hull(0.9, 0.34);
  pen.shape(pointsAround(eye, '-2.5,0.3 -0.3,-1.8 2.3,-0.7 0,1.6'), '#f6efda', { outline: 0.8 });
  pen.dot([eye[0] + 0.2, eye[1] - 0.2], 0.95);
}

function drawPaperLantern(pen: ShipPen, [x, y]: Point) {
  pen.rope([x, y - 0.5], [x, y + 1.8]);
  pen.shape(pointsAround([x, y], '-1,1.8 1,1.8 1.5,3.2 1,4.6 -1,4.6 -1.5,3.2'), '#d8452f', { outline: 0.8 });
  pen.inkLine(pointsAround([x, y], '0,4.6 0.2,6.4'), 0.45);
}
