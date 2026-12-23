/**
 * map-database
 * Base IndexedDB du navigateur, où chaque carte est enregistrée à part.
 *
 * On y lit toutes les cartes au démarrage, puis on n'écrit que celles qui ont changé. Une carte n'est jamais
 * écrasée si un autre onglet l'a enregistrée entre-temps : `writeStoredMaps` la rend à l'appelant.
 */

/** Une carte telle qu'elle est enregistrée : son texte JSON, et la date qui dit de quelle version il s'agit. */
export interface StoredMap {
  id: string;
  updated: number;
  json: string;
}

/** Une carte à enregistrer, avec la date de la version que cet onglet connaissait (aucune : jamais enregistrée). */
export interface MapWrite extends StoredMap {
  knownUpdated?: number;
}

const DATABASE_NAME = 'cartographe';
const DATABASE_VERSION = 1;
const MAP_STORE = 'maps';
const NOTE_STORE = 'notes';

/** Note qui garde la date des cartes déjà reprises de l'ancienne sauvegarde. */
const LEGACY_DATES_KEY = 'importedLegacyDates';

/** Certains navigateurs ne répondent jamais à l'ouverture : on abandonne après ce temps (ms). */
const OPEN_TIMEOUT_MS = 5000;

let openedDatabase: Promise<IDBDatabase> | null = null;

/** Attend la réponse d'une demande IndexedDB. */
function requestAnswer<Answer>(request: IDBRequest<Answer>): Promise<Answer> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Demande l'ouverture de la base, et la crée la première fois. */
function requestDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(MAP_STORE, { keyPath: 'id' });
      request.result.createObjectStore(NOTE_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    setTimeout(() => reject(new Error('La base des cartes ne répond pas')), OPEN_TIMEOUT_MS);
  });
}

/** Rend la base ouverte. Après un échec ou une fermeture, l'appel suivant la rouvre. */
function openDatabase(): Promise<IDBDatabase> {
  if (openedDatabase) return openedDatabase;
  const forgetDatabase = () => (openedDatabase = null);
  openedDatabase = requestDatabase().then((database) => {
    database.onclose = forgetDatabase;
    // une version plus récente de l'application, dans un autre onglet, a besoin de changer la base
    database.onversionchange = () => {
      database.close();
      forgetDatabase();
    };
    return database;
  });
  openedDatabase.catch(forgetDatabase);
  return openedDatabase;
}

/** Fait un travail dans une transaction : tout est enregistré, ou rien ne l'est. */
async function runTransaction<Answer>(
  mode: IDBTransactionMode,
  work: (transaction: IDBTransaction) => Promise<Answer>,
): Promise<Answer> {
  const database = await openDatabase();
  const transaction = database.transaction([MAP_STORE, NOTE_STORE], mode, { durability: 'strict' });
  const completion = new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('Enregistrement interrompu'));
  });
  completion.catch(() => {});
  try {
    const answer = await work(transaction);
    await completion;
    return answer;
  } catch (error) {
    try {
      transaction.abort();
    } catch (_) {
      // déjà annulée par le navigateur
    }
    throw error;
  }
}

/** Lit toutes les cartes enregistrées, et la date des cartes déjà reprises de l'ancienne sauvegarde. */
export function readDatabase(): Promise<{ storedMaps: StoredMap[]; importedLegacyDates: Record<string, number> }> {
  return runTransaction('readonly', async (transaction) => {
    const [storedMaps, importedLegacyDates] = await Promise.all([
      requestAnswer<StoredMap[]>(transaction.objectStore(MAP_STORE).getAll()),
      requestAnswer<Record<string, number> | undefined>(transaction.objectStore(NOTE_STORE).get(LEGACY_DATES_KEY)),
    ]);
    return { storedMaps, importedLegacyDates: importedLegacyDates ?? {} };
  });
}

/** Lit une seule carte, ou rien si elle n'est pas enregistrée. */
export function readStoredMap(id: string): Promise<StoredMap | undefined> {
  return runTransaction('readonly', (transaction) => requestAnswer(transaction.objectStore(MAP_STORE).get(id)));
}

/**
 * Enregistre les cartes données. Celles qu'un autre onglet a changées depuis ne sont pas écrites :
 * la version de l'autre onglet est rendue, pour que l'appelant garde les deux.
 */
export function writeStoredMaps(mapWrites: MapWrite[]): Promise<StoredMap[]> {
  return runTransaction('readwrite', async (transaction) => {
    const mapStore = transaction.objectStore(MAP_STORE);
    const conflicts: StoredMap[] = [];
    for (const { id, updated, json, knownUpdated } of mapWrites) {
      const existing = await requestAnswer<StoredMap | undefined>(mapStore.get(id));
      if (existing && existing.updated !== knownUpdated && existing.updated !== updated) conflicts.push(existing);
      else await requestAnswer(mapStore.put({ id, updated, json }));
    }
    return conflicts;
  });
}

/** Supprime une carte enregistrée. */
export function deleteStoredMap(id: string): Promise<void> {
  return runTransaction('readwrite', (transaction) => requestAnswer(transaction.objectStore(MAP_STORE).delete(id)));
}

/** Note quelles cartes de l'ancienne sauvegarde ont été reprises, et leur date à ce moment-là. */
export async function writeImportedLegacyDates(importedLegacyDates: Record<string, number>): Promise<void> {
  await runTransaction('readwrite', (transaction) =>
    requestAnswer(transaction.objectStore(NOTE_STORE).put(importedLegacyDates, LEGACY_DATES_KEY)),
  );
}
