/**
 * realm-generator.service
 * Génération automatique des royaumes d'une carte du monde, dessinée ou générée. generateRealms appelle les étapes :
 *  0. clearAutomaticRealms  les royaumes automatiques d'avant disparaissent ; ceux retouchés à la main sont gardés
 *  1. chooseSeats           un siège par royaume : le lieu habité le plus important de chaque zone (realm-seats)
 *  2. growTerritories       les territoires s'étendent jusqu'à se rencontrer, surtout aux fleuves et aux montagnes (realm-growth)
 *     absorbCrumbs          les miettes coupées de leur royaume reviennent au voisin (realm-fragments)
 *  3. createRealms          nom, couleur et culture (realm-identity)
 *  4. paintTerritories      chaque case de terre reçoit le code de son royaume
 *  5. drawBordersAndNames   frontières, postes aux routes et noms en grand
 */
import { appState } from '../../core/state.js';
import type { MapData } from '../../models/map.model.js';
import { RCODES } from '../../models/realm.model.js';
import { isKnownLand } from '../../models/terrain.model.js';
import { spreadNamesApart } from '../label-spacing.service.js';
import { generateInfrastructure } from '../placement.service.js';
import { refreshBorderPaths, traceBorderPaths } from '../realm-borders/border-paths.service.js';
import { currentRealmGrid, NO_REALM } from '../realm-borders/realm-lattice.js';
import { ensureRealm, REALM_NAME_MARK, writeRealmNames } from '../realm.service.js';
import type { RealmGen } from './realms/realm-context.js';
import { absorbCrumbs } from './realms/realm-fragments.js';
import { growTerritories } from './realms/realm-growth.js';
import { createRealms } from './realms/realm-identity.js';
import { chooseSeats } from './realms/realm-seats.js';

/** Taille de la case « de référence » sur laquelle les distances de la génération sont réglées. */
const REFERENCE_CELL_SIZE = 16;
/** Marque des postes-frontière posés par cette génération. Enregistrée dans les cartes : ne pas la changer. */
const BORDER_POST_MARK = 'borderpost';
/** Étendue des graines des irrégularités. */
const SEED_RANGE = 1e5;

/**
 * Partage les terres de la carte ouverte pour qu'elle ait `realmCount` royaumes, en comptant ceux qui sont gardés.
 * Renvoie le nombre de royaumes créés.
 */
export function generateRealms(realmCount: number, random: () => number = Math.random): number {
  ensureRealm();
  clearAutomaticRealms();
  const c = startRealmGeneration(random),
    keptCount = c.worldMap.realms.length;
  chooseSeats(c, Math.min(realmCount, RCODES.length) - keptCount);
  if (!c.seats.length) return 0;
  const owner = growTerritories(c);
  absorbCrumbs(c, owner);
  createRealms(c);
  paintTerritories(c, owner);
  drawBordersAndNames(c.worldMap);
  return c.realms.length;
}

/** Ôte les royaumes automatiques, leurs noms, leurs frontières et leurs postes. Renvoie faux s'il n'y en avait pas. */
export function clearAutomaticRealms(): boolean {
  const worldMap: MapData = appState.currentMap,
    automaticCodes = new Set((worldMap.realms || []).filter((realm) => realm.auto).map((realm) => realm.c));
  if (!automaticCodes.size) return false;
  worldMap.realms = worldMap.realms.filter((realm) => !automaticCodes.has(realm.c));
  worldMap.realm = worldMap.realm.map((code) => (automaticCodes.has(code) ? NO_REALM : code));
  const hadNames = worldMap.objs.some((item) => item.auto === REALM_NAME_MARK);
  worldMap.objs = worldMap.objs.filter((item) => item.auto !== BORDER_POST_MARK);
  // les royaumes gardés retrouvent leurs noms et leurs frontières
  if (hadNames) writeRealmNames();
  refreshBorderPaths();
  return true;
}

function startRealmGeneration(random: () => number): RealmGen {
  const grid = currentRealmGrid();
  return {
    worldMap: appState.currentMap,
    grid,
    scale: REFERENCE_CELL_SIZE / grid.cellSize,
    seed: Math.floor(random() * SEED_RANGE),
    random,
    freeLand: grid.cells.flatMap((terrain, cell) =>
      isKnownLand(terrain) && grid.realm[cell] === NO_REALM ? [cell] : [],
    ),
    seats: [],
    realms: [],
  };
}

/** Donne à chaque case de terre libre le royaume qui l'a atteinte. */
function paintTerritories(c: RealmGen, owner: Int8Array) {
  for (const cell of c.freeLand) if (owner[cell] >= 0) c.grid.realm[cell] = c.realms[owner[cell]].c;
}

/** Trace les frontières, pose un poste là où une route les franchit, puis écrit les noms à l'écart des icônes. */
function drawBordersAndNames(worldMap: MapData) {
  traceBorderPaths();
  const itemsBefore = new Set(worldMap.objs);
  generateInfrastructure('poste', true);
  for (const item of worldMap.objs) if (!itemsBefore.has(item)) item.auto = BORDER_POST_MARK;
  writeRealmNames();
  spreadNamesApart(worldMap, (text) => text.auto === REALM_NAME_MARK);
}
