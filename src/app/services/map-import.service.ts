/**
 * map-import.service
 * Lit un fichier .json : une carte avec ses plans de ville, ou toutes les cartes exportées d'un coup.
 */
import { appState } from '../core/state.js';
import { fromPlain } from '../models/map-reading.js';
import { newMapId } from '../models/map.model.js';
import type { MapData } from '../models/map.model.js';

/** Contenu d'un fichier : `maps` pour un export de toutes les cartes, sinon une carte et ses plans dans `linked`. */
interface MapFile {
  maps?: unknown[];
  linked?: unknown[];
}

/** Ce qui mène à d'autres cartes, sur une carte ou dans une de ses versions enregistrées. */
interface MapLinks {
  objs?: { link?: string }[];
  zones?: { link: string }[];
}

/** Fait mener les lieux et les régions aux cartes importées ; le lien d'un lieu vers une carte absente du fichier est retiré. */
function renewLinks({ objs, zones }: MapLinks, newIds: Map<string, string>) {
  for (const item of objs ?? []) if (item.link) item.link = newIds.get(item.link) ?? '';
  for (const zone of zones ?? []) zone.link = newIds.get(zone.link) ?? zone.link;
}

/** Le texte d'une version, avec ses liens refaits ; tel quel si la version est illisible. */
function renewVersionLinks(versionText: string, newIds: Map<string, string>): string {
  try {
    const version: MapLinks = JSON.parse(versionText);
    renewLinks(version, newIds);
    return JSON.stringify(version);
  } catch (_) {
    // une version abîmée ne doit pas empêcher d'importer la carte
    return versionText;
  }
}

/** Donne aux cartes de nouveaux identifiants, pour n'écraser aucune carte existante, et refait les liens entre elles. */
function renewIdentifiers(maps: MapData[]) {
  const newIds = new Map(maps.map((map) => [map.id, newMapId()]));
  const isKnown = (id: string) => appState.savedMaps.some((map) => map.id === id);
  for (const map of maps) {
    map.id = newIds.get(map.id);
    map.parent = newIds.get(map.parent) ?? (isKnown(map.parent) ? map.parent : '');
    renewLinks(map, newIds);
    for (const version of map.versions) version.data = renewVersionLinks(version.data, newIds);
  }
}

/** Rend les cartes d'un fichier, prêtes à rejoindre la liste ; la première est à ouvrir. Échoue si aucune n'est valide. */
export function readMapFile(fileText: string): MapData[] {
  const mapFile: MapFile = JSON.parse(fileText);
  const isWholeCollection = Array.isArray(mapFile.maps);
  const linkedMaps = Array.isArray(mapFile.linked) ? mapFile.linked : [];
  const maps: MapData[] = (isWholeCollection ? mapFile.maps : [mapFile, ...linkedMaps]).map(fromPlain);
  if (!isWholeCollection && !maps[0]) throw new Error('Carte illisible');
  const readableMaps = maps.filter(Boolean);
  if (!readableMaps.length) throw new Error('Aucune carte lisible');
  renewIdentifiers(readableMaps);
  for (const map of readableMaps) {
    map.sample = false;
    // un export complet garde ses dates, donc l'ordre de la liste
    if (!isWholeCollection) map.updated = Date.now();
  }
  return readableMaps;
}
