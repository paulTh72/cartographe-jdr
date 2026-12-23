/**
 * unsaved-journal
 * Filet de sécurité à la fermeture de la page.
 *
 * La base IndexedDB n'a pas le temps d'écrire quand la page se ferme. Les cartes pas encore enregistrées sont donc
 * copiées d'un coup dans le localStorage, puis reprises au démarrage suivant. Chaque onglet a son propre journal.
 */
import { STORAGE_KEY } from '../../core/constants.js';
import { newUniqueId } from '../../core/utils/math.util.js';
import { toPlain } from '../../models/map-writing.js';
import type { MapData } from '../../models/map.model.js';

/** Une carte du journal, et la date de la version enregistrée sur laquelle elle s'appuie. */
export interface JournalEntry {
  map: Record<string, unknown>;
  knownUpdated?: number;
}

const JOURNAL_PREFIX = STORAGE_KEY + '.unsaved.';
const TAB_JOURNAL_KEY = JOURNAL_PREFIX + newUniqueId();

/** Écrit le journal de cet onglet. Rend `false` si le navigateur n'a plus de place. */
export function writeJournal(maps: MapData[], savedDates: Map<string, number>): boolean {
  const entries = maps.map((map) => ({ map: toPlain(map), knownUpdated: savedDates.get(map.id) }));
  try {
    localStorage.setItem(TAB_JOURNAL_KEY, JSON.stringify(entries));
    return true;
  } catch (_) {
    return false;
  }
}

/** Efface les journaux donnés ; sans précision, celui de cet onglet. */
export function clearJournal(journalKeys = [TAB_JOURNAL_KEY]) {
  try {
    for (const journalKey of journalKeys) localStorage.removeItem(journalKey);
  } catch (_) {
    // un journal qui reste est sans danger : ses cartes sont déjà enregistrées
  }
}

/** Lit les journaux laissés par des pages fermées trop vite. */
export function readJournals(): { journalKeys: string[]; entries: JournalEntry[] } {
  const journalKeys: string[] = [];
  const entries: JournalEntry[] = [];
  try {
    for (const key of Object.keys(localStorage).filter((name) => name.startsWith(JOURNAL_PREFIX))) {
      entries.push(...JSON.parse(localStorage.getItem(key)));
      journalKeys.push(key);
    }
  } catch (_) {
    // un journal illisible est laissé en place
  }
  return { journalKeys, entries };
}
