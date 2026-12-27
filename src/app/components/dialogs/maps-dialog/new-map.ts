/**
 * new-map
 * Création de la carte demandée dans « Nouvelle carte » : lit les choix, fabrique la carte, puis l'ouvre.
 */
import { appState } from '../../../core/state.js';
import { $ } from '../../../core/utils/dom.util.js';
import { toolOptions } from '../../../models/editor.model.js';
import { type MapData, newMap } from '../../../models/map.model.js';
import { genCity } from '../../../services/generators/city-generator.service.js';
import { generateRealms } from '../../../services/generators/realm-generator.service.js';
import { genWorld } from '../../../services/generators/world-generator.service.js';
import { openMap } from '../../../services/maps.service.js';
import { withTemporaryMap } from '../../../services/rivers.service.js';
import { saveLocal } from '../../../services/storage.service.js';
import { styleOf } from '../../../services/style.service.js';
import { frameNewMap } from '../../../services/style-frame.service.js';
import { runBehindLoadingScreen } from '../../../shared/loading-screen.service.js';
import { toast } from '../../../shared/toast.service.js';

/** Petite, moyenne et grande carte : nombre de cases en largeur et en hauteur. */
const MAP_SIZES: Record<MapData['kind'], [number, number][]> = {
  world: [
    [128, 88],
    [192, 128],
    [256, 176],
  ],
  city: [
    [48, 36],
    [72, 54],
    [96, 72],
  ],
};
/** Côté d'une case, en unités de carte. */
const CELL_SIZE = 8;
const LONGEST_NAME = 80;

/** Un monde tiré au hasard, avec le relief et les royaumes choisis. */
function generateWorld(width: number, height: number): MapData {
  const realmCount = +appState.newWorldRealmCount();
  // le curseur « Montagnes » de l'étape Relief suit, pour que « Remplir le relief » garde la même quantité
  toolOptions.mountainAmount = +appState.newWorldMountainAmount();
  const world = genWorld(width, height, CELL_SIZE, appState.newWorldLandform(), realmCount > 0);
  if (realmCount > 1) withTemporaryMap(world, () => generateRealms(realmCount));
  return world;
}

/** Un plan de ville tiré au hasard, avec la forme, l'eau, les habitants, le bâti et le terrain choisis. */
const generateCity = (width: number, height: number): MapData =>
  genCity(width, height, undefined, {
    shape: appState.newCityShape(),
    water: appState.newCityWater(),
    population: appState.newCityPopulation(),
    fabric: appState.newCityFabric(),
    terrain: appState.newCityTerrain(),
  });

/** Fabrique la carte demandée, l'ouvre et l'enregistre. */
function createMap(kind: MapData['kind'], isGenerated: boolean) {
  const [width, height] = MAP_SIZES[kind][+appState.newMapSize()],
    isWorld = kind === 'world',
    generate = isWorld ? generateWorld : generateCity,
    map = isGenerated
      ? generate(width, height)
      : newMap(kind, width, height, isWorld ? 'Nouveau monde' : 'Nouvelle ville', CELL_SIZE),
    chosenName = $('#nName').value.trim();
  if (chosenName) map.name = chosenName.slice(0, LONGEST_NAME);
  frameNewMap(map, styleOf(map));
  appState.savedMaps.push(map);
  openMap(map);
  saveLocal();
  $('#nName').value = '';
  toast(isGenerated ? 'Carte générée : retouchez-la à votre goût' : 'Carte vierge créée');
}

/** Bouton « Créer la carte ». */
export function createRequestedMap() {
  const kind = appState.newMapKind() as MapData['kind'],
    isGenerated = appState.newMapGenerate() === '1';
  // fermées avant le calcul : on voit la carte ouverte sous l'écran de chargement
  $('#dNewMap').hidden = $('#dMaps').hidden = true;
  return runBehindLoadingScreen(isGenerated ? 'Génération de la carte…' : 'Création de la carte…', () =>
    createMap(kind, isGenerated),
  );
}
