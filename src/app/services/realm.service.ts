/**
 * realm.service
 * Royaumes : peinture, frontières, noms, cultures.
 */
import { labelCurveFor, zoneMainAxis } from './labels.service.js';
import { appState } from '../core/state.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import { round1, newUniqueId } from '../core/utils/math.util.js';
import { toolOptions } from '../models/editor.model.js';
import type { MapData, MapItem, Realm } from '../models/map.model.js';
import { RCODES, REALM_COLORS } from '../models/realm.model.js';
import { isKnownLand } from '../models/terrain.model.js';
import { brushLine } from './editing/brush.service.js';
import { cultureName, nameWithDe } from './names.service.js';
import { NAME_BY_TYPE, generateInfrastructure } from './placement.service.js';
import { repaintTerrainSinceUndoStep } from './history.service.js';
import { requestMapRedraw } from './scene.service.js';
import { refreshBorderPaths, traceBorderPaths } from './realm-borders/border-paths.service.js';
import { boxAroundCells } from './terrain-changes.js';
import { repaintTerrain } from './terrain-render.service.js';
import { markMapModified } from './storage.service.js';
import { toast } from '../shared/toast.service.js';

/** Marque des noms de royaumes écrits sur la carte. Enregistrée dans les cartes : ne pas la changer. */
export const REALM_NAME_MARK = 'realm';
/** Taille d'un nom de royaume : une part de la largeur de ses terres, entre ces deux bornes. */
const NAME_SIZE_PER_REALM_WIDTH = 0.09;
const MIN_NAME_SIZE = 16;
const MAX_NAME_SIZE = 54;
/** Le nom penche un peu moins que les terres qu'il suit. */
const NAME_TILT = 0.8;
/** Le nom est écrit dans la couleur du royaume, assombrie de cette part. */
const NAME_DARKENING = -0.45;

export const realmByColor = (c) => (appState.currentMap.realms || []).find((r) => r.c === c);

export function cultureAtPoint(w) {
  if (appState.currentMap.realm) {
    const x = Math.floor(w.x / appState.cellSize),
      y = Math.floor(w.y / appState.cellSize);
    if (x >= 0 && y >= 0 && x < appState.currentMap.w && y < appState.currentMap.h) {
      const r = realmByColor(appState.currentMap.realm[y * appState.currentMap.w + x]);
      if (r && r.cul) return r.cul;
    }
  }
  return appState.currentMap.culture || 'generique';
}

/** Prépare la carte à recevoir des royaumes, si elle n'en a pas encore. */
export function ensureRealm() {
  if (!appState.currentMap.realm) appState.currentMap.realm = Array(appState.currentMap.w * appState.currentMap.h).fill('0');
  if (!appState.currentMap.realms) appState.currentMap.realms = [];
}

export function addRealm() {
  ensureRealm();
  const used = new Set(appState.currentMap.realms.map((r) => r.c)),
    c = [...RCODES].find((k) => !used.has(k));
  if (!c) {
    toast('15 royaumes au maximum');
    return null;
  }
  const cul = toolOptions.newRealmCulture || 'generique',
    pc = appState.nameCulture;
  appState.nameCulture = cul;
  const r = { c, name: 'Royaume ' + nameWithDe(cultureName()), col: REALM_COLORS[appState.currentMap.realms.length % REALM_COLORS.length], cul };
  appState.nameCulture = pc;
  appState.currentMap.realms.push(r);
  toolOptions.realmCode = c;
  return r;
}

export function realmLine(a, b) {
  ensureRealm();
  const v = toolOptions.realmEraseMode ? '0' : toolOptions.realmCode;
  if (!v) return;
  brushLine(
    a,
    b,
    toolOptions.brushSize,
    appState.currentMap.realm,
    (o) => v,
    (k) => isKnownLand(appState.currentMap.cells[k]),
  );
}

export function realmFill(w) {
  ensureRealm();
  const v = toolOptions.realmEraseMode ? '0' : toolOptions.realmCode,
    W = appState.currentMap.w,
    H = appState.currentMap.h,
    x = Math.floor(w.x / appState.cellSize),
    y = Math.floor(w.y / appState.cellSize);
  if (!v || x < 0 || y < 0 || x >= W || y >= H || !isKnownLand(appState.currentMap.cells[y * W + x])) return false;
  const R = appState.currentMap.realm,
    realmBefore = R.slice(),
    from = R[y * W + x];
  if (from === v) return false;
  const stack = [y * W + x];
  R[y * W + x] = v;
  while (stack.length) {
    const k = stack.pop(),
      cx = k % W,
      cy = (k / W) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = cx + dx,
        ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (R[j] === from && isKnownLand(appState.currentMap.cells[j])) {
        R[j] = v;
        stack.push(j);
      }
    }
  }
  keepReshapedRealms(realmBefore);
  refreshBorderPaths();
  repaintTerrainSinceUndoStep();
  requestMapRedraw();
  return true;
}

/** Trace les frontières des royaumes et pose des postes là où une route les franchit. */
export function realmBorders() {
  if (!appState.currentMap.realm) {
    toast("Peignez d'abord des royaumes");
    return false;
  }
  const borderCount = traceBorderPaths(),
    postCount = generateInfrastructure('poste', true);
  toast(
    borderCount
      ? 'Frontières tracées' + (postCount ? ' et postes posés aux routes' : '')
      : 'Aucune limite entre royaumes',
  );
  return borderCount > 0;
}

/** Bouton « Écrire les noms des royaumes ». Renvoie faux si aucun nom n'a été écrit. */
export function realmNames() {
  if (!appState.currentMap.realm || !appState.currentMap.realms || !appState.currentMap.realms.length) {
    toast("Créez d'abord un royaume");
    return false;
  }
  const nameCount = writeRealmNames(),
    plural = nameCount > 1 ? 's' : '';
  toast(`${nameCount} nom${plural} de royaume posé${plural}`);
  return nameCount > 0;
}

/** Écrit le nom de chaque royaume au milieu de ses terres, à la place des précédents. Renvoie leur nombre. */
export function writeRealmNames(): number {
  const worldMap: MapData = appState.currentMap,
    names = worldMap.realms.flatMap((realm) => {
      const cells = worldMap.realm.flatMap((code, cell) =>
        code === realm.c && isKnownLand(worldMap.cells[cell]) ? [cell] : [],
      );
      return cells.length ? [realmNameItem(realm, cells)] : [];
    });
  worldMap.objs = [...worldMap.objs.filter((item) => item.auto !== REALM_NAME_MARK), ...names];
  return names.length;
}

/** Le nom d'un royaume : il suit l'axe de ses terres, un peu courbé si elles sont allongées. */
function realmNameItem(realm: Realm, cells: number[]): MapItem {
  const axis = zoneMainAxis(cells),
    size = Math.sqrt(cells.length) * appState.cellSize * NAME_SIZE_PER_REALM_WIDTH;
  return {
    id: newUniqueId(),
    t: 'text',
    x: round1(axis.x),
    y: round1(axis.y),
    r: Math.round(axis.angle * NAME_TILT * 100) / 100,
    text: realm.name.replace(/^Royaume (de |d')/i, '').toUpperCase(),
    size: Math.round(Math.max(MIN_NAME_SIZE, Math.min(MAX_NAME_SIZE, size))),
    font: 'titre',
    col: lightenOrDarken(realm.col, NAME_DARKENING),
    curve: labelCurveFor(axis.elong),
    auto: REALM_NAME_MARK,
  };
}

/** Un royaume généré qu'on retouche à la main n'est plus automatique : la génération suivante le garde. */
export function keepRealm(realm: Realm) {
  delete realm.auto;
}

/** Garde les royaumes dont le territoire n'est plus celui de `realmBefore` (un code par case). */
export function keepReshapedRealms(realmBefore: string[]) {
  const reshapedCodes = new Set<string>();
  (appState.currentMap.realm as string[]).forEach((code, cell) => {
    if (code !== realmBefore[cell]) reshapedCodes.add(code).add(realmBefore[cell]);
  });
  for (const realm of appState.currentMap.realms) if (reshapedCodes.has(realm.c)) keepRealm(realm);
}

export function realmRename() {
  if (!appState.currentMap.realm) {
    toast("Créez d'abord des royaumes");
    return false;
  }
  let n = 0;
  for (const o of appState.currentMap.objs) {
    if (o.t === 'text' || !NAME_BY_TYPE[o.t]) continue;
    const x = Math.floor(o.x / appState.cellSize),
      y = Math.floor(o.y / appState.cellSize);
    if (x < 0 || y < 0 || x >= appState.currentMap.w || y >= appState.currentMap.h) continue;
    const r = realmByColor(appState.currentMap.realm[y * appState.currentMap.w + x]);
    if (!r) continue;
    appState.nameCulture = r.cul || 'generique';
    o.label = NAME_BY_TYPE[o.t]();
    n++;
  }
  appState.nameCulture = 'generique';
  toast(
    n
      ? n +
          ' lieu' +
          (n > 1 ? 'x' : '') +
          ' renommé' +
          (n > 1 ? 's' : '') +
          ' selon la culture de leur royaume'
      : 'Aucun lieu dans un royaume',
  );
  return n > 0;
}

/** Change la couleur d'un royaume : sa teinte sur la carte et ses fanions sont redessinés. */
export function setRealmColor(realmCode: string, color: string): void {
  const realm = realmByColor(realmCode);
  if (!realm) return;
  realm.col = color;
  keepRealm(realm);
  markMapModified();
  repaintTerrain(boxAroundCells((cell) => appState.currentMap.realm?.[cell] === realmCode));
  requestMapRedraw();
}
