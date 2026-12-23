/**
 * startup-maps
 * Cartes au démarrage de l'application.
 *
 * 1. `loadStoredMaps` lit la base du navigateur ;
 * 2. il y ajoute les cartes de l'ancienne sauvegarde (tout le localStorage dans un seul texte), qui n'est jamais
 *    effacée, puis les modifications laissées par une page fermée trop vite ;
 * 3. `saveRecoveredMaps`, une fois l'écran prêt, enregistre dans la base ce qui a été repris.
 */
import { showLoadFailure } from '../../components/save-alert/save-alert.component.js';
import { STORAGE_KEY } from '../../core/constants.js';
import { appState } from '../../core/state.js';
import { fromPlain } from '../../models/map-reading.js';
import { toast } from '../../shared/toast.service.js';
import { readDatabase, writeImportedLegacyDates } from './map-database.js';
import type { StoredMap } from './map-database.js';
import { parseStoredMap, saveLocal, savedDates, turnIntoCopy } from './map-saver.js';
import { clearJournal, readJournals } from './unsaved-journal.js';

/** Une carte de l'ancienne sauvegarde, avant vérification. */
type LegacyMap = Record<string, unknown> & { id: string };

let legacyDates: Record<string, number> = {};
let recoveredJournalKeys: string[] = [];
let recoveryPending = false;
let unreadableMapCount = 0;

const updateDateOf = (plainMap: Record<string, unknown>) => Number(plainMap.updated) || 0;

/** Lit l'ancienne sauvegarde. */
function readLegacyMaps(): LegacyMap[] {
  try {
    const savedText = localStorage.getItem(STORAGE_KEY);
    const plainMaps: LegacyMap[] = savedText ? JSON.parse(savedText) : [];
    return plainMaps.filter((plainMap) => typeof plainMap?.id === 'string');
  } catch (_) {
    unreadableMapCount++;
    return [];
  }
}

/** Met dans la liste les cartes de la base. Une carte illisible reste dans la base, sans être affichée. */
function addStoredMaps(storedMaps: StoredMap[]) {
  for (const storedMap of storedMaps) {
    const map = parseStoredMap(storedMap);
    if (!map) {
      unreadableMapCount++;
      continue;
    }
    appState.savedMaps.push(map);
    savedDates.set(storedMap.id, storedMap.updated);
  }
}

/**
 * Ajoute une carte retrouvée hors de la base. `knownUpdated` est la version de la base sur laquelle elle s'appuie :
 * si la base a changé depuis, la carte retrouvée devient une copie, pour ne rien écraser.
 */
function recoverMap(plainMap: Record<string, unknown>, knownUpdated: number | undefined, origin: string) {
  const map = fromPlain(plainMap);
  if (!map) {
    unreadableMapCount++;
    return;
  }
  const index = appState.savedMaps.findIndex((savedMap) => savedMap.id === map.id);
  const storedDate = savedDates.get(map.id);
  if (index < 0) appState.savedMaps.push(map);
  else if (storedDate === updateDateOf(plainMap)) return;
  else if (storedDate === knownUpdated) appState.savedMaps[index] = map;
  else {
    turnIntoCopy(map, origin);
    appState.savedMaps.push(map);
  }
  recoveryPending = true;
}

/** Reprend les cartes de l'ancienne sauvegarde qui sont nouvelles, ou modifiées depuis par un ancien onglet. */
function recoverLegacyMaps(importedLegacyDates: Record<string, number>) {
  for (const legacyMap of readLegacyMaps()) {
    legacyDates[legacyMap.id] = updateDateOf(legacyMap);
    if (importedLegacyDates[legacyMap.id] === legacyDates[legacyMap.id]) continue;
    recoverMap(legacyMap, importedLegacyDates[legacyMap.id], 'ancien onglet');
    recoveryPending = true;
  }
}

/** Reprend les modifications laissées par une page fermée trop vite. */
function recoverJournals() {
  const { journalKeys, entries } = readJournals();
  for (const { map, knownUpdated } of entries) recoverMap(map, knownUpdated, 'récupérée');
  recoveredJournalKeys = journalKeys;
  if (journalKeys.length) recoveryPending = true;
}

/** Base illisible : montre au moins l'ancienne sauvegarde, sans la réenregistrer d'elle-même. */
function showLegacyMapsOnly() {
  for (const legacyMap of readLegacyMaps()) {
    const map = fromPlain(legacyMap);
    if (!map) continue;
    appState.savedMaps.push(map);
    savedDates.set(map.id, map.updated);
  }
}

/** Remplit la liste des cartes. N'échoue jamais : si la base est illisible, une alerte le dit. */
export async function loadStoredMaps(): Promise<void> {
  try {
    const { storedMaps, importedLegacyDates } = await readDatabase();
    addStoredMaps(storedMaps);
    recoverLegacyMaps(importedLegacyDates);
    recoverJournals();
  } catch (_) {
    appState.savedMaps = [];
    savedDates.clear();
    recoveryPending = false;
    showLegacyMapsOnly();
    showLoadFailure();
  }
}

/** Enregistre dans la base ce qui a été repris, puis note que c'est fait. */
export async function saveRecoveredMaps(): Promise<void> {
  if (unreadableMapCount) toast(`${unreadableMapCount} carte(s) illisible(s) : gardée(s) de côté, pas effacée(s)`);
  if (!recoveryPending || !(await saveLocal())) return;
  clearJournal(recoveredJournalKeys);
  try {
    await writeImportedLegacyDates(legacyDates);
  } catch (_) {
    // la reprise recommencera au prochain démarrage, sans créer de double
  }
}
