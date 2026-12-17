/**
 * city-relief
 * Génération d'une ville : le relief sous la ville (#125). Une ville sur trois reste plate ; les autres sont
 * sur une colline (le château au sommet), sur une pente (qui descend vers l'eau), coupées par une falaise
 * (ville haute et ville basse) ou bordées d'un ravin (voir city-ravine).
 * Étapes, dans l'ordre de la génération : choisir le relief (après l'étang), couper les rues au bord de la
 * falaise (après les rues, voir city-cliff-streets), puis tout à la fin finir le relief : chemins des faubourgs coupés à la falaise,
 * éléments ôtés de la paroi et du ravin, escaliers sans chemin le long de la falaise.
 */
import { appState } from '../../../core/state.js';
import { densify, round1 } from '../../../core/utils/math.util.js';
import { CLIFF, HILL, RAVINE, SLOPE, type CityRelief, type CityReliefKind } from '../../../models/city-relief.model.js';
import { findCliffStairs } from '../../city-relief/cliff-stairs.js';
import { isOnReliefObstacle } from '../../city-relief/relief-geometry.js';
import type { CityGen } from './city-context.js';
import { cutOutskirtPathsAtCliff } from './city-cliff-streets.js';
import { bridgeRavineCrossings, longestPieceOffWater, RAVINE_WIDTH, smoothLine } from './city-ravine.js';

/** Part des villes qui restent plates quand le terrain est tiré au hasard. */
const FLAT_SHARE = 1 / 3;
/** Colline : le sommet est du côté du château, à cette part du rayon ; rayon de la colline (part du rayon). */
const HILL_SUMMIT_ANGLE = -2.3;
const HILL_SUMMIT_DISTANCE = 0.55;
const HILL_SIZE = 0.9;
/** Pente : elle s'étend sur cette part du rayon de chaque côté du centre, et tourne au plus de cet angle. */
const SLOPE_REACH = 1.3;
const SLOPE_TURN = 0.8;
/** Falaise : largeur de la paroi (au moins, et en plus au hasard). */
const CLIFF_FACE_WIDTH = [22, 4];
/** Falaise : elle passe au moins à cette distance de la grande place, et s'en écarte au plus de cette part du rayon en plus. */
const CLIFF_PLAZA_CLEARANCE = 70;
const CLIFF_EXTRA_OFFSET = 0.35;
/** Falaise : nombre de points de contrôle, et écart au hasard de chacun (haut / bas). */
const CLIFF_CONTROL_POINTS = 7;
const CLIFF_WOBBLE = 130;
/** Falaise : penche au plus de cet angle (radians). */
const CLIFF_TILT = 0.3;
/** Écart entre deux points des lignes de relief enregistrées. */
const RELIEF_LINE_STEP = 12;
/** Marge autour de la paroi et du ravin où l'on n'a laissé aucun élément. */
const ITEM_MARGIN = 4;
/** Escaliers sans chemin : un tous les ce nombre de points de la crête, loin des autres escaliers et des murs. */
const FREE_STAIR_SPACING = 12;
const FREE_STAIR_GAP = 90;
const FREE_STAIR_WALL_MARGIN = 20;
const FREE_STAIR_CLEARANCE = 4;
/** Longueur de l'escalier dessiné à l'échelle 1 (voir FREE_STAIR_LENGTH dans le dessin). */
const DRAWN_STAIR_LENGTH = 28;

/** Choisit le relief sous la ville : demandé dans la fenêtre « Nouvelle carte », dit par la carte du monde, ou au hasard. */
export function chooseRelief(c: CityGen) {
  const kind = chooseReliefKind(c);
  c.relief = null;
  if (kind === HILL) c.relief = hillRelief(c);
  if (kind === SLOPE) c.relief = slopeRelief(c);
  if (kind === CLIFF) c.relief = cliffRelief(c);
  // Le ravin longe le rempart : sa ligne se trace une fois le rempart posé (city-ravine).
  if (kind === RAVINE) c.relief = { kind: RAVINE, line: [], size: RAVINE_WIDTH };
}

/** La sorte de relief, ou null pour une ville plate. */
function chooseReliefKind(c: CityGen): CityReliefKind | null {
  const terrain = c.opts.terrain || 'hasard',
    flatDraw = c.rand(),
    kindDraw = c.rand();
  if (terrain === 'plat') return null;
  if (terrain !== 'hasard') return terrain;
  if (flatDraw < FLAT_SHARE) return null;
  // Une falaise ne coupe pas une rivière : il faudrait une cascade.
  const kinds = c.water === 'riviere' ? [HILL, SLOPE, RAVINE] : [HILL, SLOPE, CLIFF, RAVINE];
  return kinds[Math.floor(kindDraw * kinds.length)];
}

/** Colline : le sommet du côté du château. */
function hillRelief(c: CityGen): CityRelief {
  const distance = c.radius * HILL_SUMMIT_DISTANCE;
  return {
    kind: HILL,
    line: [
      [
        round1(c.centerX + Math.cos(HILL_SUMMIT_ANGLE) * distance),
        round1(c.centerY + Math.sin(HILL_SUMMIT_ANGLE) * distance),
      ],
    ],
    size: round1(c.radius * HILL_SIZE),
  };
}

/** Pente : elle descend vers l'eau (à l'est sur la carte de travail), ou dans un sens au hasard sans eau. */
function slopeRelief(c: CityGen): CityRelief {
  const turn = (c.rand() - 0.5) * SLOPE_TURN,
    angle = c.water === 'aucune' ? c.rand() * Math.PI * 2 : turn,
    reach = c.radius * SLOPE_REACH,
    dx = Math.cos(angle) * reach,
    dy = Math.sin(angle) * reach;
  return {
    kind: SLOPE,
    line: [
      [round1(c.centerX + dx), round1(c.centerY + dy)],
      [round1(c.centerX - dx), round1(c.centerY - dy)],
    ],
    size: 0,
  };
}

/** Falaise : une crête d'un bord à l'autre de la carte, au-dessus ou en dessous de la grande place. */
function cliffRelief(c: CityGen): CityRelief | null {
  const { centerX, plaza, rand, widthPx } = c,
    plazaMiddleY = (plaza.y0 + plaza.y1) / 2,
    side = rand() < 0.5 ? -1 : 1,
    offset = (plaza.y1 - plaza.y0) / 2 + CLIFF_PLAZA_CLEARANCE + rand() * c.radius * CLIFF_EXTRA_OFFSET,
    tilt = Math.tan((rand() - 0.5) * CLIFF_TILT * 2),
    faceWidth = CLIFF_FACE_WIDTH[0] + rand() * CLIFF_FACE_WIDTH[1],
    lowSide = rand() < 0.5 ? -1 : 1,
    controls: number[][] = [];
  for (let i = 0; i < CLIFF_CONTROL_POINTS; i++) {
    const x = -2 * appState.cellSize + ((widthPx + 4 * appState.cellSize) * i) / (CLIFF_CONTROL_POINTS - 1);
    controls.push([x, plazaMiddleY + side * offset + tilt * (x - centerX) + (rand() - 0.5) * CLIFF_WOBBLE]);
  }
  // La falaise s'arrête au bord de l'eau ; s'il n'en reste presque rien, la ville reste plate.
  const line = longestPieceOffWater(c, densify(smoothLine(controls), RELIEF_LINE_STEP), faceWidth, lowSide);
  if (!line) return null;
  const middle = line[Math.floor(line.length / 2)];
  // Le bas de la paroi : d'un côté ou de l'autre de la crête, au hasard.
  return { kind: CLIFF, line, size: round1(faceWidth), low: [middle[0], round1(middle[1] + lowSide * c.radius)] };
}

/** Dernière étape du relief : chemins des faubourgs, ponts du ravin, éléments ôtés, escaliers sans chemin. */
export function finishRelief(c: CityGen) {
  const relief = c.relief;
  if (!relief) return;
  if (relief.kind === CLIFF) cutOutskirtPathsAtCliff(c, relief);
  if (relief.kind === RAVINE) bridgeRavineCrossings(c, relief);
  // Les ponts du ravin sont posés exprès au-dessus du ravin.
  const kept = c.cityMap.objs.filter(
    (item) => item.t === 'pont' || !isOnReliefObstacle(relief, item.x, item.y, ITEM_MARGIN),
  );
  c.cityMap.objs.splice(0, c.cityMap.objs.length, ...kept);
  if (relief.kind === CLIFF) placeFreeStairs(c, relief);
  c.cityMap.cityRelief = relief;
}

/** Escaliers sans chemin le long de la falaise, dans la ville, loin des murs et des escaliers des rues. */
function placeFreeStairs(c: CityGen, relief: CityRelief) {
  const automaticStairs = findCliffStairs(relief, c.paths),
    placed: number[][] = automaticStairs.map((flight) => [flight.x, flight.y]);
  for (let i = 0; i < relief.line.length - 1; i += FREE_STAIR_SPACING) {
    const flight = findCliffStairs(relief, [{ t: 'chemin', pts: [relief.line[i], relief.line[i + 1]] }])[0];
    if (!flight) continue;
    const top = [flight.x, flight.y],
      bottom = [flight.x + flight.directionX * flight.length, flight.y + flight.directionY * flight.length];
    if (placed.some(([x, y]) => Math.hypot(x - top[0], y - top[1]) < FREE_STAIR_GAP)) continue;
    if (!c.insideWalls(top[0], top[1], FREE_STAIR_WALL_MARGIN)) continue;
    if (!c.insideWalls(bottom[0], bottom[1], FREE_STAIR_WALL_MARGIN)) continue;
    if (isNearWallOrBuilding(c, top) || isNearWallOrBuilding(c, bottom)) continue;
    placed.push(top);
    c.addItem(
      'escalier',
      (top[0] + bottom[0]) / 2,
      (top[1] + bottom[1]) / 2,
      Math.atan2(flight.directionY, flight.directionX),
      round1(flight.length / DRAWN_STAIR_LENGTH),
      0,
    );
  }
}

/** Un bout d'escalier touche-t-il un bâtiment, une tour ou une muraille ? */
function isNearWallOrBuilding(c: CityGen, [x, y]: number[]): boolean {
  if (
    c.footprints.some(
      ([itemX, itemY, footprint]) => Math.hypot(itemX - x, itemY - y) < footprint + FREE_STAIR_CLEARANCE,
    )
  )
    return true;
  return c.paths.some(
    (path) =>
      (path.t === 'rempart' || path.t === 'palissade') &&
      densify(path.pts, 4).some(([wallX, wallY]) => Math.hypot(wallX - x, wallY - y) < FREE_STAIR_WALL_MARGIN),
  );
}
