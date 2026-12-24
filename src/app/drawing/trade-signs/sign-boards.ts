/**
 * sign-boards
 * Le support de l'enseigne, un par style de carte : médaillon doré suspendu, écu de fer riveté, cadre de pierre à six
 * pans, cadre d'or à rayons, et planches clouées. Sa silhouette suffit à reconnaître le style, même en tout petit.
 */
import { TAU } from '../../core/constants.js';
import { BONE, CORD, GOLD, IRON, toned, WOOD } from '../heraldry/tools/heraldry-colors.js';
import { circlePoints, type Point, smoothPath, symmetricPath } from '../heraldry/tools/heraldry-shapes.js';
import { repeatAlong } from '../heraldry/tools/trimmings.js';
import { placed, type TradePen } from './tools/trade-pen.js';

/** Un support : son dessin, et où l'objet du métier se pose dessus. */
export interface SignBoard {
  draw: (pen: TradePen, fieldColor: string) => void;
  /** Hauteur du centre de l'objet, et sa taille. */
  objectY: number;
  objectScale: number;
}

/** Cadre de pierre : ses pans, leurs rayons dehors et dedans, et la place de la fissure de chaque pan. */
const STONE_SIDES = 6;
const STONE_OUTER_RADIUS = 48;
const STONE_INNER_RADIUS = 38.5;
const CRACK_PLACES = [0.3, 0.62, 0.45, 0.7, 0.36, 0.55];

/** Cadre d'or : rayon moyen, creux entre ses quatre lobes, et rayons peints derrière l'objet. */
const GOLD_FRAME_RADIUS = 39.5;
const GOLD_FRAME_WAVE = 4.5;
const GOLD_FRAME_POINTS = 96;
const PAINTED_RAYS = 12;

/** Les trois planches de l'enseigne pirate, aux bouts rongés, et leurs clous. */
const PLANKS = [
  '-43,-36 0,-38 42,-35 | 42,-35 39,-27 43,-21 39,-13 | 39,-13 0,-12 -41,-13 | -41,-13 -44,-22 -40,-28 -43,-36',
  '-40,-12 0,-11 44,-12 | 44,-12 41,-3 44,5 42,13 | 42,13 0,14 -44,13 | -44,13 -41,4 -45,-3 -40,-12',
  '-43,14 0,15 40,14 | 40,14 43,22 38,28 41,38 | 41,38 0,40 -40,38 | -40,38 -42,31 -38,24 -43,14',
];
const PLANK_NAILS = [
  [-38.5, -25],
  [38, -24],
  [-39, 1],
  [39.5, 1],
  [-37.5, 27],
  [37.5, 26],
];

/** Médaillon doré, pendu à son anneau. */
function drawGoldMedallion(pen: TradePen, fieldColor: string) {
  const outline = circlePoints(0, 0, 41, 72);
  pen.strip('-13,-39 -11,-49 0,-53 11,-49 13,-39', 3.4, IRON, { outline: 1.6 });
  pen.disc(0, -53, 4, IRON, { outline: 1.6 });
  pen.piece(outline, fieldColor, { outline: 2.4, hatches: 10 });
  pen.border(outline, 0, 6.5, GOLD, 1.6, 2.6);
  repeatAlong(outline, 3.2, 21.4, (x, y) => pen.bead(x, y, 1.7, BONE, 0.8));
}

/** Écu de fer riveté, marqué par les coups. */
function drawRivetedBoard(pen: TradePen, fieldColor: string) {
  const outline = symmetricPath('0,-42 38,-42 | 38,-42 39,-10 32,18 18,37 0,49');
  pen.piece(outline, fieldColor, { outline: 2.8, hatches: 16 });
  pen.border(outline, 0, 7, IRON, 1.6, 3);
  repeatAlong(outline, 3.5, 15.5, (x, y) => pen.bead(x, y, 1.9, toned(IRON, 0.45), 0.9));
  pen.stroke('-34,-22 -29,-17 -27,-11', 1.2, 0.7);
  pen.stroke('28,21 23,23', 1.2, 0.7);
}

/** Sommets du cadre de pierre, pointe en haut. */
const stoneCorners = (radius: number): Point[] =>
  Array.from({ length: STONE_SIDES }, (_, i) => {
    const angle = (i * TAU) / STONE_SIDES;
    return [Math.sin(angle) * radius, -Math.cos(angle) * radius];
  });

/** Cadre de pierre à six pans, fendu par endroits. */
function drawStoneFrame(pen: TradePen, fieldColor: string) {
  const outer = stoneCorners(STONE_OUTER_RADIUS),
    inner = stoneCorners(STONE_INNER_RADIUS);
  pen.piece(outer, '#c4b99f', { outline: 2.7, hatches: 10 });
  outer.forEach((corner, i) => pen.stroke([corner, inner[i]], 1.6, 0.9));
  CRACK_PLACES.forEach((share, i) => {
    const next = (i + 1) % STONE_SIDES,
      along = (corners: Point[]): Point => [
        corners[i][0] + (corners[next][0] - corners[i][0]) * share,
        corners[i][1] + (corners[next][1] - corners[i][1]) * share,
      ],
      start = along(outer),
      end = along(inner);
    pen.stroke([start, [(start[0] + end[0]) / 2 + 0.8, (start[1] + end[1]) / 2 - 0.6], end], 1.1, 0.65);
  });
  pen.piece(inner, fieldColor, { outline: 2, hatches: 8 });
}

/** Cadre d'or à quatre lobes, avec une pointe entre chacun. */
function drawGoldFrame(pen: TradePen, fieldColor: string) {
  const outline = Array.from({ length: GOLD_FRAME_POINTS }, (_, i): Point => {
    const angle = (i / GOLD_FRAME_POINTS) * TAU,
      radius = GOLD_FRAME_RADIUS + GOLD_FRAME_WAVE * Math.cos(4 * angle);
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  for (let i = 0; i < 4; i++)
    pen.piece(
      placed('-7,-30 -4,-46 0,-55 | 0,-55 4,-46 7,-30', 0, 0, 0.94, TAU / 8 + (i * TAU) / 4),
      toned(GOLD, 0.1),
      { outline: 1.9 },
    );
  pen.piece(outline, fieldColor, { outline: 2.4 });
  pen.clipTo(outline, () => {
    for (let i = 0; i < PAINTED_RAYS; i++) {
      const ray = placed('0,0 -3.4,-44 | -3.4,-44 3.4,-44 | 3.4,-44 0,0', 0, 0, 1, (i * TAU) / PAINTED_RAYS);
      pen.faded(0.2, () => pen.flatFill(ray, toned(fieldColor, 0.5)));
    }
  });
  pen.border(outline, 0, 6.5, GOLD, 1.6, 2.5);
  for (const [x, y] of [
    [0, -40.6],
    [40.6, 0],
    [0, 40.6],
    [-40.6, 0],
  ])
    pen.bead(x, y, 3.6, toned(GOLD, 0.3), 1.7);
}

/** Planches clouées, à la peinture usée, pendues à une corde. */
function drawNailedPlanks(pen: TradePen, fieldColor: string) {
  pen.strip('-24,-34 -15,-47 0,-53 15,-47 24,-34', 3, CORD, { outline: 1.6 });
  PLANKS.forEach((plank, i) => pen.piece(plank, toned(WOOD, i === 1 ? 0.12 : 0.02), { outline: 2.2, hatches: 5 }));
  const paint = smoothPath(
    '-34,-31 -8,-34 20,-31 34,-32 35,-10 33,8 36,31 | 36,31 12,34 -14,31 -34,33 -36,10 -33,-9 -34,-31',
  );
  pen.faded(0.86, () => pen.flatFill(paint, fieldColor));
  for (const y of [-12.5, 13.6]) pen.stroke(`-42,${y} 0,${y + 1} 42,${y}`, 1.7);
  for (const grain of ['-32,-24 -14,-23 -4,-25', '10,26 22,24 34,26', '14,-6 26,-4 38,-6']) pen.stroke(grain, 0.9, 0.5);
  for (const [x, y] of PLANK_NAILS) pen.bead(x, y, 1.9, IRON, 1);
}

/** Le support de chaque style. */
export const SIGN_BOARDS: Record<string, SignBoard> = {
  aquarelle: { draw: drawGoldMedallion, objectY: 0, objectScale: 1 },
  brigandine: { draw: drawRivetedBoard, objectY: -3, objectScale: 0.97 },
  dnd_encre: { draw: drawStoneFrame, objectY: 0, objectScale: 0.96 },
  dnd_atlas: { draw: drawGoldFrame, objectY: 0, objectScale: 0.98 },
  pirate: { draw: drawNailedPlanks, objectY: 1, objectScale: 1 },
};
