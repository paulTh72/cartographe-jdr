/**
 * sample-maps.service
 * Cartes d'exemple de la première visite : un monde, créé tout de suite, et une ville, créée quand on l'ouvre.
 *
 * Créer une ville prend plusieurs secondes sur un téléphone : la faire d'avance retarderait l'ouverture du site
 * pour une carte que l'on ne regarde pas encore. En attendant, « Mes cartes » montre une ligne à sa place.
 */
import { STORAGE_KEY } from '../core/constants.js';
import { appState } from '../core/state.js';
import type { MapData } from '../models/map.model.js';
import { genCity } from './generators/city-generator.service.js';
import { genWorld } from './generators/world-generator.service.js';

/** Présente dans le `localStorage` tant que la ville d'exemple est proposée sans avoir été créée. */
const SAMPLE_CITY_STORAGE_KEY = STORAGE_KEY + '.sampleCity';

/** Taille des cartes d'exemple, en cases : la taille « Moyenne » de « Nouvelle carte ». */
const SAMPLE_WORLD_WIDTH = 192;
const SAMPLE_WORLD_HEIGHT = 128;
const SAMPLE_CITY_WIDTH = 72;
const SAMPLE_CITY_HEIGHT = 54;

/** Taille d'une case du monde d'exemple, en unités de dessin. */
const SAMPLE_WORLD_CELL_SIZE = 8;

let sampleCityOffered = false;

/** Vrai si la ville d'exemple est proposée dans « Mes cartes » sans avoir encore été créée. */
export const isSampleCityOffered = () => sampleCityOffered;

/** Propose la ville d'exemple, ou cesse de la proposer, et le retient pour la prochaine visite. */
export function offerSampleCity(offered: boolean) {
  sampleCityOffered = offered;
  try {
    if (offered) localStorage.setItem(SAMPLE_CITY_STORAGE_KEY, '1');
    else localStorage.removeItem(SAMPLE_CITY_STORAGE_KEY);
  } catch (_) {
    // sans gravité : la ligne ne sera pas retenue d'une visite à l'autre
  }
}

/** Marque une carte générée comme exemple : tant qu'elle n'est pas modifiée, la perdre ne perd aucun travail. */
function markAsSample(map: MapData): MapData {
  map.name = 'Exemple : ' + map.name;
  map.sample = true;
  return map;
}

/** Au démarrage : crée le monde d'exemple s'il n'y a aucune carte, et retrouve si la ville reste proposée. */
export function prepareSampleMaps() {
  if (!appState.savedMaps.length) {
    appState.savedMaps = [markAsSample(genWorld(SAMPLE_WORLD_WIDTH, SAMPLE_WORLD_HEIGHT, SAMPLE_WORLD_CELL_SIZE))];
    offerSampleCity(true);
    return;
  }
  try {
    sampleCityOffered = localStorage.getItem(SAMPLE_CITY_STORAGE_KEY) !== null;
  } catch (_) {
    sampleCityOffered = false;
  }
}

/** Crée la ville d'exemple, l'ajoute aux cartes et la rend. */
export function createSampleCity(): MapData {
  const sampleCity = markAsSample(genCity(SAMPLE_CITY_WIDTH, SAMPLE_CITY_HEIGHT));
  appState.savedMaps.push(sampleCity);
  offerSampleCity(false);
  return sampleCity;
}
