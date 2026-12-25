/**
 * map-inputs
 * Réglages qui changent tout de suite la carte ouverte : royaumes, ombrage, brouillard du groupe,
 * rivières et routes automatiques.
 */
import { appState } from '../../../core/state.js';
import { toolOptions } from '../../../models/editor.model.js';
import type { Realm } from '../../../models/map.model.js';
import { editMapWithUndo } from '../../../services/editing/map-edit.service.js';
import { pushUndo } from '../../../services/history.service.js';
import { keepRealm, realmByColor } from '../../../services/realm.service.js';
import { autoRivers } from '../../../services/rivers.service.js';
import { autoRoads } from '../../../services/roads.service.js';
import { markMapModified } from '../../../services/storage.service.js';
import { renderRegion } from '../../../services/terrain-render.service.js';
import { runWithLoadingBadge } from '../../../shared/loading-badge.service.js';
import { renderOptionsPanel } from '../panel.component.js';
import type { PanelInputTable } from './panel-input.js';
import { setPartyFogRadius, togglePartyFog } from './party-actions.js';

/** Attente avant de retracer les rivières ou les routes quand on fait glisser un curseur, en millisecondes. */
const RETRACE_DELAY_MS = 180;
/** Longueur maximale du nom d'un royaume. */
const MAX_REALM_NAME_LENGTH = 50;

let riverRetraceTimer: ReturnType<typeof setTimeout> | undefined;
let roadRetraceTimer: ReturnType<typeof setTimeout> | undefined;

export const MAP_INPUTS: PanelInputTable = {
  rname: ({ text, realmCode }) => editRealm(realmCode, (realm) => (realm.name = text.slice(0, MAX_REALM_NAME_LENGTH))),
  rcul: ({ text, realmCode }) => editRealm(realmCode, (realm) => (realm.cul = text)),
  shade: ({ checked }) => runWithLoadingBadge(() => setReliefShading(checked)),
  'party-fog': ({ checked }) => {
    togglePartyFog(checked);
    renderOptionsPanel();
  },
  'party-fog-radius': ({ number }) => setPartyFogRadius(number),
  rivdens: ({ number }) => {
    toolOptions.riverAmount = number;
    retraceRivers();
  },
  rivlen: ({ number }) => {
    toolOptions.riverLength = number;
    retraceRivers();
  },
  rivsin: ({ number }) => {
    toolOptions.riverWindiness = number;
    retraceRivers();
  },
  rivmerge: ({ checked }) => {
    toolOptions.mergeCloseRivers = checked;
    retraceRivers();
  },
  roadsin: ({ number }) => {
    toolOptions.roadWindiness = number;
    retraceRoads();
  },
};

/** Modifie un royaume de la liste ; il compte alors comme retouché, et une nouvelle génération le garde. */
function editRealm(realmCode: string, change: (realm: Realm) => void) {
  const realm = realmByColor(realmCode);
  if (!realm) return;
  change(realm);
  keepRealm(realm);
  markMapModified();
}

/** Met ou enlève l'ombrage du relief, sur toute la carte. */
function setReliefShading(isShaded: boolean) {
  pushUndo();
  const map = appState.currentMap;
  map.shade = isShaded;
  renderRegion(0, 0, map.w - 1, map.h - 1);
  markMapModified();
}

/** Retrace le même réseau (même graine) avec les nouveaux réglages, si des rivières automatiques existent déjà. */
function retraceRivers() {
  if (!appState.currentMap.paths.some((path) => path.auto === 'river')) return;
  clearTimeout(riverRetraceTimer);
  riverRetraceTimer = setTimeout(
    () => runWithLoadingBadge(() => editMapWithUndo(() => autoRivers(true, true), null)),
    RETRACE_DELAY_MS,
  );
}

/** Retrace les routes automatiques déjà posées avec les nouveaux réglages. */
function retraceRoads() {
  if (!appState.currentMap.paths.some((path) => path.auto === true)) return;
  clearTimeout(roadRetraceTimer);
  roadRetraceTimer = setTimeout(
    () => runWithLoadingBadge(() => editMapWithUndo(() => autoRoads(true), null)),
    RETRACE_DELAY_MS,
  );
}
