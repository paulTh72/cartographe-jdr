/**
 * placement.service
 * Pose d’éléments, noms automatiques et calage sur rivières/frontières.
 */
import { renderOptionsPanel } from '../components/panel/panel.component.js';
import { addMeasurePoint } from './travel.service.js';
import { WATER_PATHS } from '../models/path.model.js';
import { SETTLE, TOWN_RANK } from '../models/asset.model.js';
import { appState } from '../core/state.js';
import { round1, segmentIntersection, newUniqueId } from '../core/utils/math.util.js';
import { assetDefinition } from '../drawing/assets.js';
import { SHIP_KEYS } from '../drawing/ship-assets.js';
import { smoothPts } from '../drawing/paths.drawing.js';
import { toolOptions } from '../models/editor.model.js';
import { pasteAt } from './clipboard.service.js';
import { currentAssetType } from './editing.service.js';
import { pushUndo } from './history.service.js';
import { nameWithDe, randomName } from './names.service.js';
import { nameForPlacedShip } from './ship-names.service.js';
import { cultureAtPoint } from './realm.service.js';
import { requestMapRedraw } from './scene.service.js';
import { markMapModified } from './storage.service.js';
import { toast } from '../shared/toast.service.js';
import { selectPlacedItem } from '../components/toolbar/toolbar.component.js';
import type { MapItem } from '../models/map.model.js';
import type { MapPoint } from '../models/pointer-gesture.model.js';
import { harborOf } from './harbor.service.js';
import { createRiverBridge, fitBridgeOverRiver, fitBridgeOverStrait } from './bridge-fitting.service.js';
import { BRIDGE_UNIT_LENGTH } from '../models/bridge.model.js';

/** Écart d'angle au hasard (en radians) entre deux bâtiments d'une ville : plus grand, les maisons ont l'air de travers. */
const RANDOM_ANGLE_SPREAD = 0.3;
/** Un texte plus long est coupé à ce nombre de lettres. */
const MAX_TEXT_LENGTH = 80;

export const SNAP_TO_PATHS = { pont: WATER_PATHS, gue: WATER_PATHS, barrage: WATER_PATHS, poste: ['frontiere'] };

export function nearestPointOnPaths(x, y, types) {
  let best = null;
  for (const p of appState.currentMap.paths) {
    if (!types.includes(p.t)) continue;
    const P = p.pts;
    for (let i = 1; i < P.length; i++) {
      const ax = P[i - 1][0],
        ay = P[i - 1][1],
        bx = P[i][0],
        by = P[i][1],
        dx = bx - ax,
        dy = by - ay,
        l = dx * dx + dy * dy;
      let t = l ? ((x - ax) * dx + (y - ay) * dy) / l : 0;
      t = Math.max(0, Math.min(1, t));
      const px = ax + dx * t,
        py = ay + dy * t,
        d = Math.hypot(x - px, y - py);
      if (!best || d < best.d) best = { d, x: px, y: py, ang: Math.atan2(dy, dx), p };
    }
  }
  return best;
}

function crossings(aT, bT) {
  const out = [];
  for (const A of appState.currentMap.paths) {
    if (!aT.includes(A.t)) continue;
    for (const B of appState.currentMap.paths) {
      if (!bT.includes(B.t) || A === B) continue;
      for (let i = 1; i < A.pts.length; i++)
        for (let j = 1; j < B.pts.length; j++) {
          const X = segmentIntersection(A.pts[i - 1], A.pts[i], B.pts[j - 1], B.pts[j]);
          if (X) out.push({ ...X, pair: A.id + '|' + B.id });
        }
    }
  }
  return out;
}

/** Cases d'eau qu'un pont peut enjamber (mer, eaux côtières, lac, récifs). */
const BRIDGEABLE = 'oelr';

/**
 * Traversées d'eau par les routes et chemins : chaque passage d'une rive à l'autre
 * donne son milieu, son angle, sa longueur et ses deux extrémités.
 * Un tracé qui finit dans l'eau ne compte pas.
 */
function waterRuns(maxLen = Infinity, minLen = 0) {
  const CS = appState.cellSize,
    W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells;
  const wet = (x, y) => {
    const i = Math.floor(x / CS),
      j = Math.floor(y / CS);
    return i >= 0 && j >= 0 && i < W && j < H && BRIDGEABLE.includes(C[j * W + i]);
  };
  const out = [];
  for (const p of appState.currentMap.paths) {
    if (!['route', 'chemin'].includes(p.t) || !p.pts || p.pts.length < 2) continue;
    // échantillonnage régulier du tracé lissé
    const sm = smoothPts(p.pts),
      S = [];
    for (let i = 1; i < sm.length; i++) {
      const [ax, ay] = sm[i - 1],
        [bx, by] = sm[i],
        n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (CS / 3)));
      for (let k = 0; k < n; k++) S.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
    }
    S.push(sm[sm.length - 1]);
    let start = -1;
    for (let k = 0; k <= S.length; k++) {
      const w = k < S.length && wet(S[k][0], S[k][1]);
      if (w && start < 0) start = k;
      if (!w && start >= 0) {
        if (start > 0 && k < S.length) {
          const a = S[start - 1],
            b = S[k],
            len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (len <= maxLen && len >= minLen)
            out.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, aA: Math.atan2(b[1] - a[1], b[0] - a[0]), len, a, b });
        }
        start = -1;
      }
    }
  }
  return out;
}

/** Distance d'un point au segment [a, b]. */
function distSeg(x, y, a, b) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    L = dx * dx + dy * dy || 1,
    t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
}

/** Pose un pont sur une traversée d'eau : centré, dans l'axe, assez long pour toucher les rives. */
function bridgeOver(o, run) {
  o.x = round1(run.x);
  o.y = round1(run.y);
  o.r = run.aA;
  fitBridgeOverStrait(o, run.len);
}

export function snapItemToPath(o, quiet?) {
  const T = SNAP_TO_PATHS[o.t];
  if (!T || appState.currentMap.kind !== 'world') return false;
  const lim = Math.max(40, 36 / appState.viewport.s);
  if (o.t === 'poste') {
    const X = crossings(['route', 'chemin'], ['frontiere'])
      .filter((q) => Math.hypot(q.x - o.x, q.y - o.y) < lim)
      .sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0];
    if (X) {
      o.x = round1(X.x);
      o.y = round1(X.y);
      o.r = 0;
      return true;
    }
  } else {
    if (o.t === 'pont') {
      // une route qui traverse la mer ou un lac (détroit, bras de mer…)
      const R = waterRuns()
        .map((r) => ({ r, d: distSeg(o.x, o.y, r.a, r.b) }))
        .filter((q) => q.d < lim * 0.8)
        .sort((u, v) => u.d - v.d)[0];
      const Xr = crossings(['route', 'chemin'], WATER_PATHS)
        .map((q) => ({ q, d: Math.hypot(q.x - o.x, q.y - o.y) }))
        .filter((q) => q.d < lim * 0.6)
        .sort((u, v) => u.d - v.d)[0];
      if (R && (!Xr || R.d < Xr.d)) {
        bridgeOver(o, R.r);
        return true;
      }
    }
    delete o.span;
    const X = crossings(['route', 'chemin'], WATER_PATHS)
      .filter((q) => Math.hypot(q.x - o.x, q.y - o.y) < lim * 0.6)
      .sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0];
    if (X && o.t !== 'barrage') {
      o.x = round1(X.x);
      o.y = round1(X.y);
      o.r = X.aA;
      if (o.t === 'pont') fitBridgeOverRiver(o);
      return true;
    }
  }
  const n = nearestPointOnPaths(o.x, o.y, T);
  if (n && n.d < lim) {
    o.x = round1(n.x);
    o.y = round1(n.y);
    o.r = o.t === 'poste' ? 0 : o.t === 'barrage' ? n.ang - Math.PI / 2 : n.ang + Math.PI / 2;
    if (o.t === 'pont') fitBridgeOverRiver(o);
    return true;
  }
  // posé loin de l'eau : le pont reprend son dessin et sa taille ordinaires
  if (o.bridgeKind) {
    delete o.bridgeKind;
    o.s = 1;
  }
  if (!quiet)
    toast(
      o.t === 'poste'
        ? 'Aucune frontière à proximité : tracez-en une avec Tracer → Frontière'
        : o.t === 'pont'
          ? 'Aucune route ne traverse de rivière ou de bras de mer ici : posé librement (tournez-le avec ⟲ ⟳)'
          : 'Aucune rivière à proximité : posé librement',
    );
  return false;
}

export function generateInfrastructure(kind, quiet?) {
  let n = 0;
  const near = (t, x, y) => appState.currentMap.objs.some((o) => o.t === t && Math.hypot(o.x - x, o.y - y) < 24);
  if (kind === 'pont') {
    appState.currentMap.objs = appState.currentMap.objs.filter((o) => !(o.auto && o.t === 'pont'));
    // un lieu habité cache déjà la traversée : pas de pont dessiné sur son icône
    const onTown = (x, y) =>
      appState.currentMap.kind === 'world' &&
      appState.currentMap.objs.some((o) => (TOWN_RANK[o.t] ?? -1) >= 1 && Math.hypot(o.x - x, o.y - y) < 13 + 2 * TOWN_RANK[o.t]);
    const made: { x: number; y: number; pair: string }[] = [];
    for (const X of crossings(['route', 'chemin'], WATER_PATHS)) {
      if (near('pont', X.x, X.y)) continue;
      // la même route qui recoupe la même rivière tout près (elle serpente le long de l'eau) :
      // un seul pont
      if (made.some((b) => b.pair === X.pair && Math.hypot(b.x - X.x, b.y - X.y) < BRIDGE_UNIT_LENGTH * 1.6)) continue;
      if (onTown(X.x, X.y)) continue;
      made.push({ x: X.x, y: X.y, pair: X.pair });
      appState.currentMap.objs.push(createRiverBridge(X.x, X.y, X.aA));
      n++;
    }
    // détroits et lacs traversés par une route (jusqu'à 12 cases de large)
    for (const R of waterRuns(appState.cellSize * 12, appState.cellSize * 1.5)) {
      if (near('pont', R.x, R.y) || onTown(R.x, R.y)) continue;
      const o = { id: newUniqueId(), t: 'pont', x: 0, y: 0, r: 0, s: 1, v: Math.random(), label: '', note: '', auto: true };
      bridgeOver(o, R);
      appState.currentMap.objs.push(o);
      n++;
    }
  } else {
    for (const X of crossings(['route', 'chemin'], ['frontiere'])) {
      if (near('poste', X.x, X.y)) continue;
      appState.currentMap.objs.push({
        id: newUniqueId(),
        t: 'poste',
        x: round1(X.x),
        y: round1(X.y),
        r: 0,
        s: 1,
        v: Math.random(),
        label: NAME_BY_TYPE.poste(),
        note: '',
      });
      n++;
    }
  }
  if (!quiet)
    toast(
      n
        ? n +
            (kind === 'pont'
              ? ' pont' + (n > 1 ? 's' : '') + ' posé' + (n > 1 ? 's' : '')
              : ' poste' + (n > 1 ? 's' : '') + '-frontière posé' + (n > 1 ? 's' : ''))
        : kind === 'pont'
          ? 'Aucune route ne traverse de rivière ni de bras de mer'
          : 'Aucune route ne croise de frontière (Tracer → Frontière)',
    );
  return n > 0;
}

/** Nom de l'élément qu'on pose : celui du panneau, sinon un nom au hasard. Un navire suit son propre réglage. */
function nameForPlacedItem(type: string, isCity: boolean): string {
  const writtenName = toolOptions.placeName.trim();
  if (!isCity && SHIP_KEYS.includes(type)) return nameForPlacedShip(toolOptions.shipNaming, writtenName);
  if (writtenName || isCity || !NAME_BY_TYPE[type]) return writtenName;
  return NAME_BY_TYPE[type]();
}

export const NAME_BY_TYPE = {
  hameau: () => randomName(2),
  village: () => randomName(2),
  bourg: () => randomName(2),
  ville: () => randomName(2),
  grandeville: () => randomName(2),
  capitale: () => randomName(2),
  ruine: () => 'Ruines ' + nameWithDe(randomName(2)),
  grotte: () => 'Antre ' + nameWithDe(randomName(2)),
  chateau: () => 'Fort ' + randomName(2),
  tour: () => 'Tour ' + nameWithDe(randomName(2)),
  temple: () => 'Temple ' + nameWithDe(randomName(2)),
  mine: () => 'Mine ' + nameWithDe(randomName(2)),
  port: () => 'Port-' + randomName(2),
  barrage: () => 'Barrage ' + nameWithDe(randomName(2)),
  poste: () => 'Poste ' + nameWithDe(randomName(2)),
  phare: () => 'Phare ' + nameWithDe(randomName(2)),
  ecueil: () => 'Écueils ' + nameWithDe(randomName(2)),
  corail: () => 'Récif ' + nameWithDe(randomName(2)),
  epave: () => 'Épave ' + nameWithDe(randomName(2)),
  tourbillon: () => 'Gouffre ' + nameWithDe(randomName(2)),
  arche: () => 'Arche ' + nameWithDe(randomName(2)),
  ilot: () => 'Îlot ' + nameWithDe(randomName(2)),
};

/** Un toucher sur la carte : colle, mesure, ou pose une note, un élément ou un texte selon l'outil actif. */
export function handleMapTap(w: MapPoint) {
  if (w.x < 0 || w.y < 0 || w.x > appState.currentMap.w * appState.cellSize || w.y > appState.currentMap.h * appState.cellSize) return;
  if (toolOptions.pasteMode) {
    pasteAt(w);
    return;
  }
  if (appState.activeTool === 'measure') {
    addMeasurePoint(w);
    renderOptionsPanel();
    requestMapRedraw();
    return;
  }
  if (appState.activeTool === 'annot' && toolOptions.annotationType === 'note') {
    const t = toolOptions.annotationText.trim();
    if (!t) {
      toast("Écrivez d'abord le texte de la note dans le panneau");
      return;
    }
    pushUndo();
    if (!appState.currentMap.notes) appState.currentMap.notes = [];
    appState.currentMap.notes.push({ id: newUniqueId(), t: 'note', x: round1(w.x), y: round1(w.y), text: t.slice(0, 140), col: toolOptions.annotationColor });
    markMapModified();
    requestMapRedraw();
    return;
  }
  if (appState.activeTool === 'place') placeItemAt(w);
  else if (appState.activeTool === 'text') placeTextAt(w);
}

/** Pose l'élément choisi dans le panneau, puis le laisse sélectionné, sauf si on en pose plusieurs à la suite. */
function placeItemAt(w: MapPoint) {
  pushUndo();
  const isCity = appState.currentMap.kind === 'city',
    type = currentAssetType(),
    randomAngle = isCity && toolOptions.placeRandomAngle ? (Math.random() - 0.5) * RANDOM_ANGLE_SPREAD : 0;
  appState.nameCulture = toolOptions.placeNameCulture === 'auto' ? cultureAtPoint(w) : toolOptions.placeNameCulture;
  const label = nameForPlacedItem(type, isCity);
  appState.nameCulture = 'generique';
  const placedItem: MapItem = {
    id: newUniqueId(),
    t: type,
    x: round1(w.x),
    y: round1(w.y),
    r: (toolOptions.placeRotation * Math.PI) / 180 + randomAngle,
    s: toolOptions.placeScale,
    v: Math.random(),
    label,
    note: '',
  };
  if (SNAP_TO_PATHS[type]) snapItemToPath(placedItem);
  appState.currentMap.objs.push(placedItem);
  appState.lastPlacedItem = placedItem;
  toolOptions.placeName = ''; // le nom écrit ne sert que pour un seul élément
  markMapModified();
  if (toolOptions.placeSeveral) renderOptionsPanel();
  else selectPlacedItem(placedItem);
  requestMapRedraw();
  announcePlacedItem(placedItem);
}

/** Dit ce qui vient d'être posé, et si le lieu a reçu un port. */
function announcePlacedItem(item: MapItem) {
  const isSettlement = appState.currentMap.kind !== 'city' && SETTLE.includes(item.t),
    harbor = isSettlement ? harborOf(item, assetDefinition(item.t).r) : null;
  toast(
    assetDefinition(item.t).n +
      (item.label ? ' « ' + item.label + ' »' : '') +
      ' ajouté' +
      (harbor ? (harbor.sea ? ', avec son port de mer' : ', avec son port de lac ou de rivière') : ''),
  );
}

/** Pose le texte écrit dans le panneau, puis le laisse sélectionné. */
function placeTextAt(w: MapPoint) {
  const text = toolOptions.textToPlace.trim();
  if (!text) {
    toast("Écrivez d'abord le texte dans le panneau");
    return;
  }
  pushUndo();
  const placedText: MapItem = {
    id: newUniqueId(),
    t: 'text',
    x: round1(w.x),
    y: round1(w.y),
    r: 0,
    text: text.slice(0, MAX_TEXT_LENGTH),
    size: toolOptions.textSize,
    font: toolOptions.textFont,
    col: toolOptions.textColor,
    curve: toolOptions.textCurve || 0,
  };
  appState.currentMap.objs.push(placedText);
  markMapModified();
  selectPlacedItem(placedText);
  toast('Texte posé : faites-le glisser pour ajuster sa place');
}
