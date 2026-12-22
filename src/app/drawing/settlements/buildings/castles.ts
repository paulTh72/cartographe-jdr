/**
 * castles
 * Châteaux et tours isolées : un donjon et des tours derrière une courtine, une porte au milieu.
 * Le modèle de tour (ronde, carrée, à flèche…) et les couleurs changent d'une architecture à l'autre.
 */
import type { SettlementDrawing, SettlementPen } from '../tools/settlement-pen.js';
import { drawHouse } from './houses.js';
import { drawRoundTower } from './round-towers.js';
import { drawSquareTower } from './square-towers.js';
import { drawGate, drawWall } from './walls.js';

/** Modèle d'une tour : ronde à toit conique ou à créneaux, carrée à créneaux ou à flèche. */
export type TowerModel = 'cone' | 'round' | 'square' | 'spire';

/** Matières communes d'une fortification. */
export interface FortressColors {
  wall: string;
  roof: string;
  flag: string;
  /** Fenêtres en arc (vrai si absent). */
  arched?: boolean;
}

/** Réglages d'un château. */
export interface CastleLook extends FortressColors {
  tower: TowerModel;
  /** Modèle du donjon, s'il n'est pas celui des tours. */
  keep?: TowerModel;
  hasHall?: boolean;
  /** Seulement la courtine et ses tours : le fond est dessiné à part. */
  isFrontOnly?: boolean;
  /** Sans donjon au milieu : un autre bâtiment prend sa place. */
  isKeepless?: boolean;
}

/** Dessine une tour, son pied centré en (x, y). */
export type TowerDrawing = (
  pen: SettlementPen,
  x: number,
  y: number,
  radius: number,
  height: number,
  flag?: string,
) => void;

/** Une tour du fond : pied, demi-largeur, hauteur, et drapeau ou non. */
interface BackTower {
  x: number;
  y: number;
  radius: number;
  height: number;
  hasFlag?: boolean;
}

/** Un plan de château : ses tours du fond et la demi-largeur de sa courtine. */
interface CastlePlan {
  back: BackTower[];
  halfWidth: number;
}

/** Trois silhouettes : donjon au centre, donjon à gauche, donjon effacé entre deux tours. */
const CASTLE_PLANS: CastlePlan[] = [
  {
    halfWidth: 27,
    back: [
      { x: -17, y: -20, radius: 5.4, height: 34 },
      { x: 18, y: -20, radius: 5.4, height: 30 },
      { x: 0, y: -16, radius: 9, height: 40, hasFlag: true },
    ],
  },
  {
    halfWidth: 26,
    back: [
      { x: 12, y: -20, radius: 6, height: 44, hasFlag: true },
      { x: -10, y: -17, radius: 9.5, height: 27 },
      { x: 22, y: -15, radius: 4.6, height: 24 },
    ],
  },
  {
    halfWidth: 28,
    back: [
      { x: -14, y: -20, radius: 7, height: 42, hasFlag: true },
      { x: 2, y: -17, radius: 7.6, height: 30 },
      { x: 18, y: -18, radius: 5.4, height: 36 },
    ],
  },
];
/** Au-delà de cette demi-largeur, une tour prend le modèle du donjon. */
const KEEP_MIN_RADIUS = 6.5;
/** Au-delà de cette hauteur, une tour a deux rangs de fenêtres. */
const TALL_TOWER = 26;
/** Une tour carrée est un peu plus étroite que la ronde de même rayon. */
const SQUARE_WIDTH = 1.8;
const SQUARE_DEPTH = 1.15;
const SQUARE_OFFSET = 1.2;
const CONE_HEIGHT = 2.7;
const SPIRE_HEIGHT = 3.2;
const CURTAIN_HEIGHT = 12;

/** Prépare le dessin d'une tour du modèle voulu. */
export function towerDrawing(model: TowerModel, { wall, roof, arched = true }: FortressColors): TowerDrawing {
  return (pen, x, y, radius, height, flag) => {
    const windows = height > TALL_TOWER ? 2 : 1;
    if (model === 'cone')
      return drawRoundTower(pen, x, y, radius, height, {
        wall,
        roof,
        roofHeight: radius * CONE_HEIGHT,
        flag,
        slits: windows,
      });
    if (model === 'round') {
      const merlons = radius > 6 ? 6 : 4;
      return drawRoundTower(pen, x, y, radius, height, { wall, top: 'crenel', merlons, flag, slits: windows });
    }
    const roofLook =
      model === 'spire' ? { top: 'spire' as const, roof, roofHeight: radius * SPIRE_HEIGHT } : { arched };
    drawSquareTower(pen, x - radius * SQUARE_OFFSET, y, radius * SQUARE_WIDTH, height, {
      depth: radius * SQUARE_DEPTH,
      wall,
      windows,
      flag,
      ...roofLook,
    });
  };
}

/** Prépare le dessin d'un château selon l'un des trois plans. */
export function castleDrawing(look: CastleLook, planIndex: number): SettlementDrawing {
  const { back, halfWidth } = CASTLE_PLANS[planIndex],
    drawTower = towerDrawing(look.tower, look),
    drawKeep = towerDrawing(look.keep ?? look.tower, look);
  return (pen) => {
    for (const { x, y, radius, height, hasFlag } of look.isFrontOnly ? [] : back) {
      const isKeep = radius > KEEP_MIN_RADIUS;
      if (isKeep && look.isKeepless) continue;
      (isKeep ? drawKeep : drawTower)(pen, x, y, radius, height, hasFlag ? look.flag : undefined);
    }
    if (look.hasHall) drawGreatHall(pen, look);
    const { wall } = look;
    drawWall(
      pen,
      [
        [-halfWidth, -7],
        [-halfWidth * 0.6, -1],
        [-6, 1.5],
      ],
      CURTAIN_HEIGHT,
      { color: wall },
    );
    drawWall(
      pen,
      [
        [6, 1.5],
        [halfWidth * 0.6, -1],
        [halfWidth, -7],
      ],
      CURTAIN_HEIGHT,
      { color: wall, dark: 0.2 },
    );
    drawTower(pen, -halfWidth, -5, 5, 21);
    drawTower(pen, halfWidth, -5, 5, 21);
    drawGate(pen, -1.5, 2.5, 13, 18, wall);
  };
}

/** Prépare le dessin d'une tour seule, avec son drapeau. */
export function keepDrawing(
  model: TowerModel,
  colors: FortressColors,
  radius: number,
  height: number,
): SettlementDrawing {
  const drawTower = towerDrawing(model, colors);
  return (pen) => drawTower(pen, 0, 0, radius, height, colors.flag);
}

/** Grande salle du château, dont le toit dépasse derrière la courtine. */
function drawGreatHall(pen: SettlementPen, { wall, roof }: FortressColors) {
  const look = { wall, roof, hasDoor: false, hasChimney: false, arched: true, floors: 1 };
  drawHouse(pen, ['eave', -12, -10, 20, 11, 8], look);
}
