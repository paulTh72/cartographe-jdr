/**
 * realm-context
 * Données partagées par les étapes de la génération des royaumes.
 */
import type { MapData, Realm } from '../../../models/map.model.js';
import type { RealmGrid } from '../../realm-borders/realm-lattice.js';

/** Le siège d'un royaume : la case d'où son territoire s'étend. */
export interface RealmSeat {
  cell: number;
  /** Rang du lieu habité qui sert de siège (voir TOWN_RANK), ou -1 en pleine campagne. */
  townRank: number;
  /** Vitesse à laquelle le territoire s'étend : 1 = ordinaire, plus = un royaume plus grand. */
  power: number;
}

/** Tout ce que les étapes de la génération des royaumes se transmettent. */
export interface RealmGen {
  worldMap: MapData;
  /** Les cases et les royaumes de la carte, vus par les frontières. */
  grid: RealmGrid;
  /** Cases par « case de référence » de 16 pixels : les distances sont multipliées par ce facteur. */
  scale: number;
  /** Graine des irrégularités des frontières. */
  seed: number;
  /** Tirage au hasard de la génération. */
  random: () => number;
  /** Cases de terre qui n'appartiennent à aucun royaume gardé. */
  freeLand: number[];
  /** Les sièges, puis les royaumes qui en naissent, dans le même ordre. */
  seats: RealmSeat[];
  realms: Realm[];
}
