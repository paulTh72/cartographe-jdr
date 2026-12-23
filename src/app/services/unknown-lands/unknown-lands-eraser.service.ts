/**
 * unknown-lands-eraser.service
 * Ce qu'effacent les terres inconnues quand on les peint, et leur protection pendant une génération automatique.
 *
 * Étapes de l'effacement, sur les cases qui viennent de devenir inconnues : les lieux et les noms, les décors, les
 * tracés (coupés au bord, le reste est gardé), les champs semés, puis les royaumes et leurs frontières.
 */
import { appState } from '../../core/state.js';
import { newUniqueId } from '../../core/utils/math.util.js';
import { assetDefinition } from '../../drawing/assets.js';
import { isPaperMark } from '../../drawing/worn-paper/paper-marks/paper-mark-assets.js';
import type { PlacedDecoration } from '../../models/deco.model.js';
import type { MapItem, MapPath } from '../../models/map.model.js';
import { UNKNOWN_LAND } from '../../models/terrain.model.js';
import { refreshBorderPaths } from '../realm-borders/border-paths.service.js';
import { keepReshapedRealms } from '../realm.service.js';
import { riverWidthAt } from '../river-width.service.js';
import { textBounds } from '../scene/text-bounds.js';
import { unionOfBoxes } from '../terrain-changes.js';
import { repaintTerrain } from '../terrain-render.service.js';
import type { CellBox } from '../world-decor.js';

/** Un lieu disparaît si l'inconnu entre dans son icône jusqu'à cette part de son rayon. */
const COVERED_ICON_SHARE = 0.45;
/** Un nom disparaît si l'inconnu couvre au moins cette part de sa longueur, ou son milieu. */
const COVERED_NAME_SHARE = 0.5;
/** Points regardés le long d'un nom. */
const NAME_SAMPLES = 9;
/** Un tracé coupé continue de cette longueur sous le parchemin : son bout ne se voit pas dans le fondu du bord. */
const HIDDEN_END_LENGTH = 12;
/** Écart entre deux points regardés le long d'un tracé. */
const PATH_STEP = 4;
/** Un décor ou une rivière effacés changent le terrain peint jusqu'à cette distance, en unités de carte. */
const REPAINT_REACH = 96;
/** Rose des vents : elle appartient à la feuille, pas au pays. */
const COMPASS_ROSE = 'rose';

/** Le point (x, y) est-il dans la zone à effacer ? */
type IsErased = (x: number, y: number) => boolean;

/** Un point d'un tracé : sa place, sa largeur, sa distance depuis le départ, et s'il est un point d'origine du tracé. */
interface PathStep {
  x: number;
  y: number;
  width: number;
  along: number;
  isOriginal: boolean;
}

/** Zone formée des cases pour lesquelles `isErasedCell` est vrai. */
function zoneOf(isErasedCell: (cell: number) => boolean): IsErased {
  const { currentMap, cellSize } = appState;
  return (x, y) => {
    const column = Math.floor(x / cellSize),
      row = Math.floor(y / cellSize);
    if (column < 0 || row < 0 || column >= currentMap.w || row >= currentMap.h) return false;
    return isErasedCell(row * currentMap.w + column);
  };
}

/** Un nom est effacé avec ce qu'il désigne : quand son milieu, ou la moitié de sa longueur, devient inconnu. */
function isNameErased(name: MapItem, isErased: IsErased): boolean {
  if (isErased(name.x, name.y)) return true;
  const { w: length } = textBounds(name),
    angle = name.r || 0;
  let covered = 0;
  for (let i = 0; i < NAME_SAMPLES; i++) {
    const along = (i / (NAME_SAMPLES - 1) - 0.5) * length;
    if (isErased(name.x + Math.cos(angle) * along, name.y + Math.sin(angle) * along)) covered++;
  }
  return covered / NAME_SAMPLES >= COVERED_NAME_SHARE;
}

function isItemErased(item: MapItem, isErased: IsErased): boolean {
  if (item.t === COMPASS_ROSE || isPaperMark(item.t)) return false;
  if (item.t === 'text') return isNameErased(item, isErased);
  const reach = (assetDefinition(item.t)?.r ?? 0) * (item.s || 1) * COVERED_ICON_SHARE;
  return [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => isErased(item.x + dx * reach, item.y + dy * reach)));
}

/** Les points d'un tracé, avec des points ajoutés pour qu'ils ne soient jamais à plus de PATH_STEP l'un de l'autre. */
function walkPath(path: MapPath): PathStep[] {
  const widths = path.pts.map(([x, y], i) =>
      path.wd?.length === path.pts.length ? path.wd[i] : path.t === 'riviere' ? riverWidthAt(path, x, y).w : 0,
    ),
    steps: PathStep[] = [];
  let along = 0;
  path.pts.forEach(([x, y], i) => {
    if (i) {
      const [startX, startY] = path.pts[i - 1],
        length = Math.hypot(x - startX, y - startY),
        count = Math.ceil(length / PATH_STEP);
      for (let k = 1; k < count; k++) {
        const share = k / count;
        steps.push({
          x: startX + (x - startX) * share,
          y: startY + (y - startY) * share,
          width: widths[i - 1] + (widths[i] - widths[i - 1]) * share,
          along: along + length * share,
          isOriginal: false,
        });
      }
      along += length;
    }
    steps.push({ x, y, width: widths[i], along, isOriginal: true });
  });
  return steps;
}

/** Les bouts de `steps` qui restent, chacun prolongé un peu sous le parchemin. */
function keptPieces(steps: PathStep[], isErased: IsErased): PathStep[][] {
  const isKnown = steps.map(({ x, y }) => !isErased(x, y)),
    toKnown = steps.map(() => Infinity);
  const measureFrom = (order: number[]) => {
    let lastKnown = -Infinity;
    for (const i of order) {
      if (isKnown[i]) lastKnown = steps[i].along;
      toKnown[i] = Math.min(toKnown[i], Math.abs(steps[i].along - lastKnown));
    }
  };
  const forward = steps.map((_, i) => i);
  measureFrom(forward);
  measureFrom([...forward].reverse());
  const pieces: PathStep[][] = [[]];
  steps.forEach((step, i) => {
    if (toKnown[i] <= HIDDEN_END_LENGTH) pieces[pieces.length - 1].push(step);
    else if (pieces[pieces.length - 1].length) pieces.push([]);
  });
  return pieces.filter((piece) => piece.length > 1);
}

/** Le tracé, ou les bouts qui en restent une fois l'inconnu passé dessus. */
function cutPath(path: MapPath, isErased: IsErased): MapPath[] {
  if (!path.pts || path.pts.length < 2) return [path];
  const steps = walkPath(path);
  if (!steps.some(({ x, y }) => isErased(x, y))) return [path];
  const pieces = keptPieces(steps, isErased);
  if (pieces.length === 1 && pieces[0].length === steps.length) return [path];
  return pieces.map((piece) => {
    const kept = piece.filter(({ isOriginal }, i) => isOriginal || i === 0 || i === piece.length - 1),
      { into, ...rest } = path,
      reachesMouth = kept[kept.length - 1].along === steps[steps.length - 1].along;
    return {
      ...rest,
      id: newUniqueId(),
      pts: kept.map(({ x, y }) => [x, y]),
      ...(path.t === 'riviere' ? { wd: kept.map(({ width }) => width) } : {}),
      // seul le bout aval se jette encore quelque part
      ...(into && reachesMouth ? { into } : {}),
    };
  });
}

/** Les cases effacées ne sont plus à aucun royaume ; les frontières automatiques sont retracées. */
function eraseRealms(isErasedCell: (cell: number) => boolean) {
  const { currentMap } = appState,
    realmBefore = currentMap.realm;
  if (!realmBefore?.some((code, cell) => code !== '0' && isErasedCell(cell))) return;
  currentMap.realm = realmBefore.map((code, cell) => (isErasedCell(cell) ? '0' : code));
  keepReshapedRealms(realmBefore);
  refreshBorderPaths();
}

/** Efface tout ce qui se trouve dans la zone, sauf les éléments de `spared`. */
function eraseZone(isErasedCell: (cell: number) => boolean, spared: Set<unknown> = new Set()) {
  const { currentMap } = appState,
    isErased = zoneOf(isErasedCell);
  currentMap.objs = currentMap.objs.filter((item) => spared.has(item) || !isItemErased(item, isErased));
  currentMap.paths = currentMap.paths.flatMap((path) => (spared.has(path) ? [path] : cutPath(path, isErased)));
  if (currentMap.deco)
    currentMap.deco = (currentMap.deco as PlacedDecoration[]).filter(
      (decoration) => spared.has(decoration) || !isErased(decoration[1], decoration[2]),
    );
  if (currentMap.terrainUnderFields)
    currentMap.terrainUnderFields = currentMap.terrainUnderFields.map((letter, cell) =>
      isErasedCell(cell) ? '0' : letter,
    );
  eraseRealms(isErasedCell);
  const { selectedItem } = appState;
  if (selectedItem?.kind === 'obj' && !currentMap.objs.includes(selectedItem.item)) appState.selectedItem = null;
  if (selectedItem?.kind === 'path' && !currentMap.paths.includes(selectedItem.path)) appState.selectedItem = null;
}

/** Efface ce que recouvrent les cases devenues inconnues depuis `cellsBefore`, et repeint le terrain à cet endroit. */
export function eraseUnderNewUnknownLands(cellsBefore: string[]) {
  const { cells, kind, w: width } = appState.currentMap,
    isNew = (cell: number) => cells[cell] === UNKNOWN_LAND && cellsBefore[cell] !== UNKNOWN_LAND,
    margin = Math.ceil(REPAINT_REACH / appState.cellSize);
  let box: CellBox | null = null;
  if (kind === 'world')
    cells.forEach((_, cell) => {
      if (!isNew(cell)) return;
      const x = cell % width,
        y = Math.floor(cell / width);
      box = unionOfBoxes(box, { x0: x - margin, y0: y - margin, x1: x + margin, y1: y + margin });
    });
  if (!box) return;
  eraseZone(isNew);
  repaintTerrain(box);
}

/**
 * Lance une génération automatique sans qu'elle touche aux terres inconnues : ce qu'elle y peint ou y pose est ôté.
 * Ce que l'utilisateur y avait posé lui-même reste.
 */
export function withUnknownLandsProtected<Outcome>(generate: () => Outcome): Outcome {
  const { currentMap } = appState;
  if (currentMap.kind !== 'world' || !currentMap.cells.includes(UNKNOWN_LAND)) return generate();
  const cellsBefore = currentMap.cells.slice(),
    spared = new Set<unknown>([...currentMap.objs, ...currentMap.paths, ...(currentMap.deco ?? [])]),
    outcome = generate(),
    { cells } = currentMap;
  cellsBefore.forEach((terrain, cell) => {
    // l'inconnu ne recule pas, et ne gagne pas non plus de terrain (côtes adoucies)
    if ((terrain === UNKNOWN_LAND) !== (cells[cell] === UNKNOWN_LAND)) cells[cell] = terrain;
  });
  eraseZone((cell) => cells[cell] === UNKNOWN_LAND, spared);
  return outcome;
}
