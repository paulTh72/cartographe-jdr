/**
 * castles
 * Les hauts des grands navires : longue coque, étages qui suivent la ligne du pont, balustrades, fenêtres en arc,
 * tableau arrière sculpté et poulaine.
 */
import { drawWale } from './hull-parts.js';
import { paintSurface } from './paint-surface.js';
import type { ShipPen } from './ship-pen.js';
import {
  hullSurface,
  type HullShape,
  interpolate,
  partOf,
  type Point,
  pointBetween,
  type PointList,
  pointsAround,
  type ShipLine,
  smoothLine,
  type Surface,
} from './ship-surfaces.js';

/** Couleurs d'un grand navire. */
export interface ShipColors {
  /** Bois de la coque et des étages, préceintes sombres, moulures, et lumière des fenêtres. */
  wood: string;
  castle: string;
  dark: string;
  trim: string;
  light: string;
}

/** Longue coque : planches, préceintes sombres aux hauteurs `wales`, trous éventuels. */
interface LongHull extends HullShape {
  planks: number;
  wales: number[];
  holes?: PointList[];
}

/** Un étage : de `from` à `to` le long du pont, sa hauteur à chaque bout, et l'écart de ses murs vers l'extérieur. */
interface Storey {
  from: number;
  to: number;
  heights: [stern: number, bow: number];
  sternRake?: number;
  bowRake?: number;
  planks: number;
  trim?: string;
  stripe?: string;
  holes?: PointList[];
}

/** Rangée de fenêtres en arc : places, haut, bas et largeur, en parts du mur. */
interface ArchedWindows {
  positions: number[];
  top: number;
  bottom: number;
  width: number;
}

/** Tableau arrière : largeur vue à chaque hauteur du bord droit, moulures, et rangées de fenêtres. */
interface SternTransom {
  corner: Point[];
  widths: number[];
  bands: [v: number, height: number][];
  windowRows: [v: number, height: number][];
}

/** Rayon de la volute sculptée au bout de la poulaine. */
const SCROLL_RADIUS = 3.1;
/** Longueur de la poulaine. */
const BEAK_LENGTH = 17;

/** Longue coque des grands navires. Rend sa surface. */
export function drawLongHull(
  pen: ShipPen,
  hull: LongHull,
  colors: Pick<ShipColors, 'wood' | 'dark' | 'trim'>,
): Surface {
  const surface = hullSurface(hull);
  paintSurface(pen, surface, colors.wood, {
    seams: { axis: 'v', count: hull.planks, alpha: 0.5, joints: 12 },
    hatchAxis: 'v',
    hatchCount: 60,
    undersideShade: 0.9,
    holes: hull.holes,
  });
  for (const v of hull.wales) drawWale(pen, surface, [v, 0.055, colors.dark]);
  drawWale(pen, surface, [-0.02, 0.075, colors.trim]);
  return surface;
}

/** Étage posé sur la ligne `deck`. Rend son mur : son bord haut porte l'étage suivant. */
export function drawStorey(pen: ShipPen, deck: ShipLine, hexColor: string, storey: Storey): Surface {
  const { from, to, heights, sternRake = 0, bowRake = 0, planks, trim, stripe, holes } = storey;
  const wall: Surface = (u, v) => {
    const [x, y] = deck(interpolate(from, to, u)),
      height = interpolate(heights[0], heights[1], u) * (1 - v);
    return [x + interpolate(sternRake, bowRake, u) * (1 - v), y - height + 0.6 * v];
  };
  paintSurface(pen, wall, hexColor, { seams: { axis: 'v', count: planks, joints: 4 }, hatchAxis: 'v', holes });
  if (stripe) drawWale(pen, wall, [0.7, 0.16, stripe]);
  if (trim) drawWale(pen, wall, [-0.03, 0.15, trim]);
  return wall;
}

/** Le bord haut d'un mur, pour y poser un étage ou une balustrade. */
export function topOf(wall: Surface): ShipLine {
  return (t) => wall(t, 0);
}

/** Balustrade le long d'une ligne, de `from` à 1, avec `count` intervalles. */
export function drawBalustrade(
  pen: ShipPen,
  line: ShipLine,
  hexColor: string,
  { from = 0, height, count }: { from?: number; height: number; count: number },
) {
  for (let i = 0; i <= count; i++) {
    const [x, y] = line(interpolate(from, 1, i / count));
    pen.pole([x, y], [x, y - height], 0.5, 0.45, hexColor);
  }
  const handrail: Surface = (u, v) => {
    const [x, y] = line(interpolate(from, 1, u));
    return [x, y - height - 0.55 + 1.1 * v];
  };
  paintSurface(pen, handrail, hexColor, { outline: 0.5 });
}

/** Fenêtres en arc, éclairées, dans leur encadrement. */
export function drawArchedWindows(
  pen: ShipPen,
  wall: Surface,
  { positions, top, bottom, width }: ArchedWindows,
  light: string,
  frame: string,
) {
  for (const u of positions) {
    const pane = partOf(wall, u, top, width, bottom - top);
    const arch = (margin: number): Point[] => [
      pane(-margin, 1 + margin),
      pane(-margin, 0.3),
      pane(0.18, -margin * 0.6),
      pane(0.5, -0.12 - margin),
      pane(0.82, -margin * 0.6),
      pane(1 + margin, 0.3),
      pane(1 + margin, 1 + margin),
    ];
    pen.shape(arch(0.22), frame, { steps: 1, outline: 0.7 });
    pen.shape(arch(0), light, { steps: 1, outline: 0.6 });
    pen.inkLine([pane(0.5, -0.1), pane(0.5, 1)], 0.28);
    pen.inkLine([pane(0, 0.5), pane(1, 0.5)], 0.28);
  }
}

/** Tableau arrière vu de trois quarts : il tourne le coin de la coque, du couronnement à l'étambot. */
export function drawSternTransom(pen: ShipPen, transom: SternTransom, { castle, trim, light }: ShipColors) {
  const { corner, widths, bands, windowRows } = transom,
    farCorner = corner.map(([x, y], i): Point => [x - widths[i], y + widths[i] * 0.1]),
    farLine = smoothLine(farCorner),
    nearLine = smoothLine(corner);
  const wall: Surface = (u, v) => {
    const [x, y] = pointBetween(farLine(v), nearLine(v), u);
    return [x, y - Math.sin(Math.PI * u) * 1.6 * (1 - v)];
  };
  paintSurface(pen, wall, castle, {
    seams: { axis: 'v', count: 11, alpha: 0.5 },
    hatchAxis: 'v',
    hatchCount: 20,
    shade: 0.6,
  });
  for (const [v, height] of bands) drawWale(pen, wall, [v, height, trim]);
  for (const [v, height] of windowRows)
    drawArchedWindows(
      pen,
      wall,
      { positions: [0.14, 0.41, 0.68], top: v, bottom: v + height, width: 0.19 },
      light,
      trim,
    );
  const above = (u: number, rise: number): Point => [wall(u, 0)[0], wall(u, 0)[1] - rise];
  pen.shape(
    [wall(-0.1, 0.01), above(0.15, 1.8), above(0.5, 3.4), above(0.85, 1.8), wall(1.1, 0.01), wall(0.5, 0.035)],
    trim,
    { steps: 3 },
  );
}

/** Poulaine : éperon ajouré, à lisses courbes, terminé par une volute. (x, y) est le haut de l'étrave. */
export function drawBeakhead(pen: ShipPen, [x, y]: Point, { wood, trim }: Pick<ShipColors, 'wood' | 'trim'>) {
  const at = (t: number, dy: number): Point => [x + BEAK_LENGTH * t, y + dy];
  const knee = [at(0.35, 3.4), at(0.75, -3), at(1, -8.4), at(0.92, -9.2), at(0.6, -4), at(0.2, -0.6)];
  pen.shape([[x - 4, y + 5], ...knee, [x - 4, y]], wood, { outline: 0.9 });
  for (const rise of [-2.4, -5]) {
    const rail: Point[] = [[x - 2, y + rise], at(0.3, rise - 0.6), at(0.62, rise * 0.7 - 3.4), at(0.95, -8.6)];
    pen.taperedLine(rail, 1.7, pen.style.ink, 0.5);
    pen.taperedLine(rail, 0.9, pen.color(trim), 0.5);
  }
  for (const t of [0.12, 0.28, 0.44, 0.6]) {
    const [postX, postY] = at(t, 0);
    pen.inkLine(pointsAround([postX, postY], `0,${0.6 - 3 * t} 0.5,${-5.4 - 1.6 * t}`), 0.7, 0.9);
  }
  const scroll = (radius: number, angle: number): Point => [
    at(1.03, 0)[0] + Math.cos(angle) * radius,
    y - 10.4 + Math.sin(angle) * radius,
  ];
  const rim = [3.7, 4.7, 5.7, 0.4].map((angle) => scroll(SCROLL_RADIUS, angle));
  pen.shape([at(0.84, -5), at(0.86, -9.6), ...rim, scroll(3, 1.4), at(0.95, -5.6)], trim);
  const spiral = Array.from({ length: 12 }, (_, i) => scroll(2.5 - i * 0.2, 2.6 + i * 0.75));
  pen.inkLine(spiral, 0.6, 0.9, 4);
}

/** Étage bas qui ferme le milieu du navire, à mi-hauteur des étages avant et arrière. */
export function drawWaistBulwark(
  pen: ShipPen,
  deck: ShipLine,
  hexColor: string,
  bulwark: Pick<Storey, 'from' | 'to' | 'heights' | 'bowRake' | 'trim'>,
): Surface {
  return drawStorey(pen, deck, hexColor, { ...bulwark, planks: 3 });
}
