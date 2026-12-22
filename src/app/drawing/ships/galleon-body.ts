/**
 * galleon-body
 * La coque et les hauts du galion, partagés avec le vaisseau fantôme : trois étages à l'arrière, rebord du milieu,
 * gaillard d'avant, poulaine, longue coque, puis tableau arrière sculpté et ses deux lanternes.
 */
import {
  drawArchedWindows,
  drawBalustrade,
  drawBeakhead,
  drawLongHull,
  drawSternTransom,
  drawStorey,
  drawWaistBulwark,
  type ShipColors,
  topOf,
} from './castles.js';
import { drawLantern, drawRudder } from './hull-parts.js';
import type { ShipPen } from './ship-pen.js';
import { type HullShape, type PointList, type ShipLine, smoothLine, type Surface } from './ship-surfaces.js';

/** Couleurs du galion, avec celle de la bande peinte sur les étages. */
export interface GalleonColors extends ShipColors {
  stripe: string;
}

/** Trous du vaisseau fantôme, en (u, v) sur la coque et sur le premier étage. */
interface GalleonHoles {
  hull?: PointList[];
  castle?: PointList[];
}

export const GALLEON_HULL: HullShape = {
  top: '-46,-18.6 -30,-16.2 -8,-14.4 14,-14 40,-16.8',
  bottom: '-40,0 -14,1.2 12,1.2 34,0',
  bowBulge: 3.4,
  sternBulge: 0.8,
};

/** Dessine tout le corps du galion et rend la surface de sa coque. */
export function drawGalleonBody(pen: ShipPen, colors: GalleonColors, holes: GalleonHoles = {}): Surface {
  const deck = smoothLine(GALLEON_HULL.top),
    { castle, trim, stripe, light, dark } = colors;
  drawRudder(pen, [-44.4, -12], dark);
  const [lower, middle, upper] = drawSternCastle(pen, deck, colors, holes.castle);
  drawWaistBulwark(pen, deck, castle, { from: 0.435, to: 0.805, heights: [4.2, 3.8], trim });
  const forecastle = drawStorey(pen, deck, castle, {
    from: 0.8,
    to: 1,
    heights: [7.6, 8],
    bowRake: 1.4,
    trim,
    stripe,
    planks: 3,
  });
  drawBalustrade(pen, topOf(forecastle), trim, { height: 2.2, count: 8 });
  drawBeakhead(pen, [40.4, -14.6], colors);
  const hull = drawLongHull(pen, { ...GALLEON_HULL, planks: 9, wales: [0.26, 0.5], holes: holes.hull }, colors);
  const transom = {
    corner: [upper(0, 0), middle(0, 0), lower(0, 0), deck(0), hull(0, 0.55)],
    widths: [8, 8.4, 8.4, 7.6, 4],
    bands: [
      [0.2, 0.035],
      [0.4, 0.035],
      [0.62, 0.05],
    ] as [number, number][],
    windowRows: [
      [0.26, 0.1],
      [0.46, 0.11],
    ] as [number, number][],
  };
  drawSternTransom(pen, transom, colors);
  const [cornerX, cornerY] = upper(0, 0);
  drawLantern(pen, [cornerX - 8, cornerY - 0.4], 0.95, light);
  drawLantern(pen, [cornerX - 1, cornerY - 1.8], 0.95, light);
  return hull;
}

/** Les trois étages de la poupe, du plus bas au plus haut, avec leurs fenêtres et leurs balustrades. */
function drawSternCastle(pen: ShipPen, deck: ShipLine, colors: GalleonColors, holes?: PointList[]): Surface[] {
  const { castle, trim, stripe, light } = colors;
  const lower = drawStorey(pen, deck, castle, {
    from: 0,
    to: 0.44,
    heights: [9.6, 8.4],
    sternRake: -1.6,
    trim,
    planks: 4,
    holes,
  });
  const middle = drawStorey(pen, topOf(lower), castle, {
    from: 0,
    to: 0.58,
    heights: [7.4, 6.6],
    sternRake: -1.3,
    trim,
    stripe,
    planks: 4,
  });
  const upper = drawStorey(pen, topOf(middle), castle, {
    from: 0,
    to: 0.5,
    heights: [5, 4.4],
    sternRake: -1,
    trim,
    planks: 3,
  });
  const lowerWindows = { positions: [0.3, 0.46, 0.62, 0.78], top: 0.34, bottom: 0.82, width: 0.055 },
    middleWindows = { positions: [0.36, 0.56, 0.76], top: 0.28, bottom: 0.6, width: 0.07 };
  drawArchedWindows(pen, lower, lowerWindows, light, trim);
  drawArchedWindows(pen, middle, middleWindows, light, trim);
  drawBalustrade(pen, topOf(upper), trim, { from: 0.06, height: 2.2, count: 7 });
  drawBalustrade(pen, topOf(middle), trim, { from: 0.53, height: 2.2, count: 6 });
  drawBalustrade(pen, topOf(lower), trim, { from: 0.61, height: 2.2, count: 7 });
  return [lower, middle, upper];
}
