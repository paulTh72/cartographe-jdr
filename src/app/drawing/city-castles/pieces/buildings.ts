/**
 * buildings
 * Les bâtiments de la cour d'un château : logis, ailes, lucarnes, cheminées, chapelle et dôme. Les toits sont ceux des
 * maisons de la ville (`city-houses/`), avec les pignons du style.
 */
import { TAU } from '../../../core/constants.js';
import { drawChimney, drawTower } from '../../city-houses/house-details.js';
import { dormers, roof, type RoofPart } from '../../city-houses/house-parts.js';
import { boxPoints, type HousePen, type Point, roundPoints } from '../../city-houses/house-pen.js';
import { drawRoof } from '../../city-houses/roof-drawing.js';
import { pointBetween } from '../castle-geometry.js';
import type { CastleRoof } from '../castle-looks.js';
import { type CastleScene, shiftHex } from '../castle-scene.js';

const BUILDING_HEIGHT = 3.4;
const DORMER_SIZE = { width: 2.6, height: 2.3 };
/** Chapelle : rayon du chœur en part de la largeur, et place de la croix sur le toit en part de la longueur. */
const APSE_SHARE = 0.42;
const CROSS_PLACE = 0.28;
/** Dôme : hauteur, mur qui le porte, nombre de couches du dégradé et de nervures. */
const DOME_HEIGHT = 8;
const DOME_WALL = 1.3;
const DOME_LAYERS = 12;
const DOME_RIBS = 16;
const DOME_ROW_MARKS = 30;

/** Ajoute un bâtiment ; ses pignons droits prennent la forme propre au style. */
export function addBuilding(scene: CastleScene, part: RoofPart, roofName: CastleRoof) {
  const cos = Math.cos(part.angle),
    sin = Math.sin(part.angle),
    footprint = boxPoints(0, 0, part.width, part.height).map(
      ([x, y]): Point => [part.x + x * cos - y * sin, part.y + x * sin + y * cos],
    );
  scene.standing(footprint, BUILDING_HEIGHT, () =>
    drawRoof(scene.pens[roofName], { ...part, gableStyle: scene.look.gableStyle }),
  );
}

/** Ajoute des lucarnes alignées, tournées vers le bas, ou vers le haut si `facesUp`. */
export function addDormers(scene: CastleScene, xs: number[], y: number, facesUp: boolean) {
  for (const dormer of dormers(xs, y, DORMER_SIZE, facesUp)) scene.detail(() => drawRoof(scene.pen, dormer));
}

/** Ajoute une cheminée d'un ou de plusieurs conduits. */
export function addChimney(scene: CastleScene, x: number, y: number, flues: number) {
  const width = flues > 1 ? 2.8 : 1.8;
  scene.detail(() => drawChimney(scene.pen, { kind: 'chimney', x, y, width, height: 1.8, flues }));
}

/** Ajoute une chapelle : une nef, un chœur arrondi au bout, et une croix sur le toit. */
export function addChapel(scene: CastleScene, x: number, y: number, width: number, height: number, angle: number) {
  const { pen, look } = scene,
    cos = Math.cos(angle),
    sin = Math.sin(angle),
    apse = { x: x + (cos * width) / 2, y: y + (sin * width) / 2, radius: height * APSE_SHARE };
  scene.standing(roundPoints(apse.x, apse.y, apse.radius, 20), 3, () =>
    drawTower(pen, { kind: 'tower', ...apse, sides: 8, tone: 1 }),
  );
  addBuilding(scene, roof(x, y, width, height, { angle }), 'noble');
  scene.detail(() => {
    const crossX = x - cos * width * CROSS_PLACE,
      crossY = y - sin * width * CROSS_PLACE;
    drawCross(pen, crossX, crossY, 1.15, pen.ink());
    drawCross(pen, crossX, crossY, 0.55, shiftHex(look.wall, 0.4));
  });
}

function drawCross(pen: HousePen, x: number, y: number, thickness: number, color: string) {
  pen.stroke([x, y - 1.9], [x, y + 1.9], thickness, color, 0, 0.95);
  pen.stroke([x - 1.3, y - 0.6], [x + 1.3, y - 0.6], thickness, color, 0, 0.95);
}

/** Ajoute un dôme sur un mur à huit pans, avec ses nervures et son lanternon, décalé vers la lumière. */
export function addDome(scene: CastleScene, x: number, y: number, radius: number) {
  const { pen, look } = scene,
    outline = roundPoints(x, y, radius, 30),
    wall = roundPoints(x, y, radius + DOME_WALL, 8, TAU / 16);
  scene.standing(wall, DOME_HEIGHT, () => {
    pen.castShadow(wall, 2.6);
    pen.fill(wall, shiftHex(look.wall, 0.05));
    scene.thinOutline(wall, 0.8);
    pen.fill(outline, shiftHex(look.dome, -0.24));
    for (let layer = 1; layer <= DOME_LAYERS; layer++) {
      const share = layer / DOME_LAYERS,
        offset = radius * 0.3 * share;
      pen.disc(
        x + pen.light[0] * offset,
        y + pen.light[1] * offset,
        radius * (1 - share * 0.93),
        shiftHex(look.dome, -0.24 + 0.62 * share),
        30,
      );
    }
    const top: Point = [x + pen.light[0] * radius * 0.2, y + pen.light[1] * radius * 0.2];
    drawDomeRibs(pen, [x, y], top, radius);
    pen.outline(outline);
    pen.disc(...top, 1.7, pen.ink());
    pen.disc(...top, 1.25, shiftHex(look.wall, 0.3));
    pen.disc(...top, 0.5, pen.ink());
  });
}

/** Nervures du sommet au bord, et deux rangs de joints. */
function drawDomeRibs(pen: HousePen, [x, y]: Point, top: Point, radius: number) {
  const rimAt = (turn: number): Point => [x + Math.cos(turn * TAU) * radius, y + Math.sin(turn * TAU) * radius];
  for (let rib = 0; rib < DOME_RIBS; rib++) pen.detail(top, rimAt(rib / DOME_RIBS), 1.5, 0.6, 0.09);
  for (const share of [0.45, 0.75])
    for (let mark = 0; mark < DOME_ROW_MARKS; mark++) {
      if (!pen.chance(0.75)) continue;
      const at = (rank: number) => pointBetween(top, rimAt(rank / DOME_ROW_MARKS), share);
      pen.detail(at(mark), at(mark + 0.9), 1, 0.5);
    }
}
