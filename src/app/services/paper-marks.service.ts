/**
 * paper-marks.service
 * Pose les marques du papier qui a vécu quand on choisit un niveau d'usure : les taches et accidents
 * pour le niveau des taches, les trous de punaise pour l'état de la feuille.
 * Étapes : retirer les marques que l'ancien niveau avait posées et qu'on n'a pas touchées,
 * puis poser celles du nouveau niveau. Une marque déplacée, tournée ou agrandie reste où on l'a mise.
 * Tout est tiré avec `randomAt` et l'identifiant de la carte : un même niveau pose toujours les mêmes marques.
 */
import { appState } from '../core/state.js';
import { newUniqueId, randomAt } from '../core/utils/math.util.js';
import type { MapItem } from '../models/map.model.js';
import {
  BLOOD_DROPS,
  BURN,
  FINGERPRINT,
  FOXING,
  INK_BLOT,
  MOLD,
  PINHOLE,
  WATER_STAIN,
  WAX_DROPS,
  WINE_RING,
  WORMHOLES,
} from '../drawing/worn-paper/paper-marks/paper-mark-assets.js';
import { seedFromMapId } from '../drawing/worn-paper/worn-paper.js';
import {
  FEW_STAINS,
  HEAVILY_STAINED,
  SHEET_DAMAGED,
  SHEET_IN_TATTERS,
  STAINED,
} from '../drawing/worn-paper/worn-paper-recipes.js';
import { pushUndo } from './history.service.js';
import { requestMapRedraw } from './scene.service.js';
import { markMapModified } from './storage.service.js';

/** Combien de marques de chaque type pose un niveau. */
type MarkCounts = Partial<Record<string, number>>;

/** Marques posées par chaque niveau de taches (`lay.paperStains`). */
const STAIN_LEVEL_MARKS: Record<string, MarkCounts> = {
  [FEW_STAINS]: { [WATER_STAIN]: 2, [FOXING]: 3, [FINGERPRINT]: 1 },
  [STAINED]: { [WATER_STAIN]: 4, [FOXING]: 6, [FINGERPRINT]: 2, [WINE_RING]: 1, [INK_BLOT]: 1, [WAX_DROPS]: 1 },
  [HEAVILY_STAINED]: {
    [WATER_STAIN]: 5,
    [FOXING]: 10,
    [FINGERPRINT]: 3,
    [WINE_RING]: 2,
    [INK_BLOT]: 1,
    [WAX_DROPS]: 2,
    [BURN]: 1,
    [MOLD]: 2,
    [WORMHOLES]: 2,
    [BLOOD_DROPS]: 1,
  },
};

/** Marques posées par chaque état de la feuille (`lay.paperCondition`) : une feuille abîmée a été punaisée au mur. */
const SHEET_LEVEL_MARKS: Record<string, MarkCounts> = {
  [SHEET_DAMAGED]: { [PINHOLE]: 4 },
  [SHEET_IN_TATTERS]: { [PINHOLE]: 4 },
};

/** Les types de marques que pose chaque réglage : changer un réglage ne touche pas aux marques de l'autre. */
const MARKS_OF_SETTING: Record<string, string[]> = {
  paperStains: [WATER_STAIN, FOXING, FINGERPRINT, WINE_RING, INK_BLOT, WAX_DROPS, BURN, MOLD, WORMHOLES, BLOOD_DROPS],
  paperCondition: [PINHOLE],
};

/** Les grandes marques tombent chacune dans une case d'une grille mélangée, pour ne pas s'empiler. */
const PLACEMENT_COLUMNS = 4;
const PLACEMENT_ROWS = 3;
/** Les marques restent à cette distance des bords, en part de la feuille. */
const PLACEMENT_MARGIN = 0.08;
/** Taille d'une tache d'eau : la plus petite et l'écart jusqu'à la plus grande (1 : 60 unités de rayon). */
const WATER_STAIN_SIZE: [number, number] = [0.75, 0.75];
/** Les autres marques varient un peu autour de leur taille normale. */
const MARK_SIZE: [number, number] = [0.85, 0.3];
/** Trous de punaise : distance au coin de la feuille, et écart au hasard autour, en unités de carte. */
const PINHOLE_INSET = 34;
const PINHOLE_JITTER = 10;
/** Les traces de doigts sont près du bord gauche ou droit, là où on tient la carte. */
const FINGERPRINT_EDGE = 0.06;

/** Ce que partagent les marques pendant qu'on pose un niveau. */
interface MarkPlacement {
  width: number;
  height: number;
  seed: number;
  /** Cases de la grille, dans l'ordre mélangé où les grandes marques les prennent. */
  cells: number[];
  placedCount: number;
}

/** Les cases de la grille dans un ordre mélangé, toujours le même pour une carte. */
function shuffledCells(seed: number): number[] {
  const cells = Array.from({ length: PLACEMENT_COLUMNS * PLACEMENT_ROWS }, (_, i) => i);
  return cells.sort((a, b) => randomAt(a, 90, seed) - randomAt(b, 90, seed));
}

/** Position d'une grande marque : dans la case suivante de la grille, un peu au hasard. */
function nextCellPosition(placement: MarkPlacement): [number, number] {
  const index = placement.placedCount++,
    cell = placement.cells[index % placement.cells.length],
    usable = 1 - PLACEMENT_MARGIN * 2;
  const column = (cell % PLACEMENT_COLUMNS) + 0.15 + randomAt(index, 91, placement.seed) * 0.7,
    row = Math.floor(cell / PLACEMENT_COLUMNS) + 0.15 + randomAt(index, 92, placement.seed) * 0.7;
  return [
    placement.width * (PLACEMENT_MARGIN + (column / PLACEMENT_COLUMNS) * usable),
    placement.height * (PLACEMENT_MARGIN + (row / PLACEMENT_ROWS) * usable),
  ];
}

/** Position de la marque numéro `index` de type `type`, selon où ce type se trouve sur une vraie carte. */
function markPosition(type: string, index: number, placement: MarkPlacement): [number, number] {
  const { width, height, seed } = placement;
  if (type === PINHOLE) {
    const jitter = (salt: number) => (randomAt(index, salt, seed) - 0.5) * 2 * PINHOLE_JITTER;
    return [
      (index % 2 ? width - PINHOLE_INSET : PINHOLE_INSET) + jitter(1),
      (index < 2 ? PINHOLE_INSET : height - PINHOLE_INSET) + jitter(2),
    ];
  }
  if (type === FINGERPRINT)
    return [
      width * (index % 2 ? 1 - FINGERPRINT_EDGE : FINGERPRINT_EDGE),
      height * (0.3 + randomAt(index, 22, seed) * 0.5),
    ];
  if (type === FOXING)
    return [
      width * (PLACEMENT_MARGIN + randomAt(index, 7, seed) * (1 - PLACEMENT_MARGIN * 2)),
      height * (PLACEMENT_MARGIN + randomAt(index, 8, seed) * (1 - PLACEMENT_MARGIN * 2)),
    ];
  return nextCellPosition(placement);
}

/** Crée la marque numéro `index` de type `type`, en notant où elle a été posée. */
function createMark(type: string, index: number, placement: MarkPlacement): MapItem {
  const salt = type.length * 101 + index,
    [x, y] = markPosition(type, index, placement),
    [smallest, range] = type === WATER_STAIN ? WATER_STAIN_SIZE : MARK_SIZE;
  const rotation = type === PINHOLE ? 0 : randomAt(salt, 5, placement.seed) * Math.PI * 2,
    size = Math.round((smallest + randomAt(salt, 3, placement.seed) * range) * 100) / 100;
  return {
    id: newUniqueId(),
    t: type,
    x,
    y,
    r: rotation,
    s: size,
    v: randomAt(salt, 4, placement.seed),
    label: '',
    auto: 'paperWear',
    autoPlacement: { x, y, r: rotation, s: size },
  };
}

/** La marque est-elle encore là où son niveau l'a posée ? */
function isUntouched(item: MapItem): boolean {
  const placed = item.autoPlacement;
  return (
    !!placed && placed.x === item.x && placed.y === item.y && placed.r === (item.r || 0) && placed.s === (item.s || 1)
  );
}

/** Retire les marques non touchées du réglage `setting`, puis pose celles du niveau `level`. */
function replaceLevelMarks(setting: string, level: string) {
  const map = appState.currentMap,
    types = MARKS_OF_SETTING[setting];
  map.objs = map.objs.filter((item: MapItem) => !(types.includes(item.t) && isUntouched(item)));
  const counts = (setting === 'paperStains' ? STAIN_LEVEL_MARKS : SHEET_LEVEL_MARKS)[level] || {};
  const placement: MarkPlacement = {
    width: map.w * appState.cellSize,
    height: map.h * appState.cellSize,
    seed: seedFromMapId(map.id),
    cells: shuffledCells(seedFromMapId(map.id)),
    placedCount: 0,
  };
  for (const type of types) for (let i = 0; i < (counts[type] || 0); i++) map.objs.push(createMark(type, i, placement));
}

/**
 * Choisit le niveau `level` du réglage d'usure `setting` (`paperStains` ou `paperCondition`), en une seule
 * étape d'annulation, et remplace les marques que posait l'ancien niveau.
 */
export function setPaperWearLevel(setting: string, level: string) {
  const map = appState.currentMap;
  if (!map.lay) map.lay = {};
  pushUndo();
  map.lay[setting] = level;
  // les taches sont désormais des éléments : plus de taches dessinées d'office (voir worn-paper-recipes)
  if (setting === 'paperStains') map.lay.paperStainMarks = true;
  replaceLevelMarks(setting, level);
  markMapModified();
  requestMapRedraw();
}
