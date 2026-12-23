/**
 * map-saver
 * Enregistre dans la base du navigateur les cartes qui ont changé, et seulement elles.
 *
 * Une carte a changé quand sa date `updated` n'est plus celle de sa dernière version enregistrée. Les
 * enregistrements passent l'un après l'autre. Si un autre onglet a changé la même carte, on garde les deux versions.
 */
import { renderMapList } from '../../components/dialogs/maps-dialog/maps-dialog.component.js';
import { clearSaveFailure, showSaveFailure } from '../../components/save-alert/save-alert.component.js';
import { STORAGE_KEY } from '../../core/constants.js';
import { appState } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { fromPlain } from '../../models/map-reading.js';
import { newMapId } from '../../models/map.model.js';
import { toPlain } from '../../models/map-writing.js';
import type { MapData } from '../../models/map.model.js';
import { toast } from '../../shared/toast.service.js';
import { undoHistoryByMap } from '../history.service.js';
import { deleteStoredMap, writeStoredMaps } from './map-database.js';
import type { StoredMap } from './map-database.js';
import { announceDeletedMap, announceSavedMaps } from './tab-announcements.js';
import { clearJournal } from './unsaved-journal.js';

/** Longueur maximale du nom d'une carte. */
const MAX_NAME_LENGTH = 80;

/** Date de la version enregistrée de chaque carte, telle que cet onglet la connaît. */
export const savedDates = new Map<string, number>();

let lastSave: Promise<unknown> = Promise.resolve();
let persistenceRequested = false;

/** Note que la carte vient de changer. La date avance toujours, même pour deux changements au même instant. */
export function markMapChanged(map: MapData) {
  map.updated = Math.max(Date.now(), map.updated + 1);
  map.sample = false;
}

/** Cartes dont la dernière version n'est pas encore enregistrée. */
export const unsavedMaps = () => appState.savedMaps.filter((map) => savedDates.get(map.id) !== map.updated);

/** Pareil, sans les cartes d'exemple jamais modifiées : les perdre ne perd aucun travail. */
export const unsavedWork = () => unsavedMaps().filter((map) => !map.sample);

/** Relit une carte enregistrée ; rien si elle est illisible. */
export function parseStoredMap(storedMap: StoredMap): MapData | null {
  try {
    return fromPlain(JSON.parse(storedMap.json));
  } catch (_) {
    return null;
  }
}

/** Retient la carte ouverte, pour la rouvrir au prochain démarrage. */
export function rememberOpenedMap() {
  try {
    localStorage.setItem(STORAGE_KEY + '.last', appState.currentMap ? appState.currentMap.id : '');
  } catch (_) {
    // sans gravité : la première carte de la liste s'ouvrira
  }
}

/** Fait de cette carte une copie à part, qui ne partage plus l'enregistrement de l'autre version. */
export function turnIntoCopy(map: MapData, origin: string) {
  const suffix = ` (${origin})`;
  map.id = newMapId();
  map.name = map.name.slice(0, MAX_NAME_LENGTH - suffix.length) + suffix;
}

/** Un autre onglet a enregistré les mêmes cartes : la version d'ici devient une copie, l'autre rejoint la liste. */
function keepBothVersions(conflicts: StoredMap[]) {
  for (const storedMap of conflicts) {
    const localMap = appState.savedMaps.find((map) => map.id === storedMap.id);
    if (!localMap) continue;
    delete undoHistoryByMap[storedMap.id];
    turnIntoCopy(localMap, 'autre onglet');
    const otherMap = parseStoredMap(storedMap);
    if (otherMap) {
      appState.savedMaps.push(otherMap);
      savedDates.set(storedMap.id, storedMap.updated);
    }
    if (localMap === appState.currentMap) {
      $('#mapName').textContent = localMap.name;
      rememberOpenedMap();
    }
  }
  renderMapList();
  toast('Carte aussi modifiée dans un autre onglet : les deux versions sont gardées');
}

/** Écrit les cartes qui ont changé, et rend celles qu'un autre onglet a changées aussi. */
async function writeUnsavedMaps(): Promise<StoredMap[]> {
  const mapWrites = unsavedMaps().map((map) => ({
    id: map.id,
    updated: map.updated,
    json: JSON.stringify(toPlain(map)),
    knownUpdated: savedDates.get(map.id),
  }));
  if (!mapWrites.length) return [];
  const conflicts = await writeStoredMaps(mapWrites);
  const written = mapWrites.filter(({ id }) => !conflicts.some((storedMap) => storedMap.id === id));
  for (const { id, updated } of written) savedDates.set(id, updated);
  if (written.length) announceSavedMaps(written.map(({ id }) => id));
  return conflicts;
}

/** Demande au navigateur de ne pas effacer les cartes quand il manque de place. */
function requestPersistence() {
  if (persistenceRequested) return;
  persistenceRequested = true;
  navigator.storage?.persist?.().catch(() => {});
}

async function saveAndReport(): Promise<boolean> {
  try {
    const conflicts = await writeUnsavedMaps();
    if (conflicts.length) {
      keepBothVersions(conflicts);
      await writeUnsavedMaps();
    }
    if (!unsavedWork().length) clearJournal();
    clearSaveFailure();
    requestPersistence();
    return true;
  } catch (error) {
    showSaveFailure(error);
    return false;
  }
}

/** Enregistre les cartes qui ont changé. Rend `false`, et affiche une alerte, si le navigateur a refusé. */
export function saveLocal(): Promise<boolean> {
  const save = lastSave.then(saveAndReport);
  lastSave = save;
  return save;
}

/** Efface de la base une carte retirée de la liste. */
export function deleteLocal(id: string): Promise<void> {
  const deletion = lastSave.then(async () => {
    try {
      await deleteStoredMap(id);
      savedDates.delete(id);
      announceDeletedMap(id);
    } catch (error) {
      showSaveFailure(error);
    }
  });
  lastSave = deletion;
  return deletion;
}
