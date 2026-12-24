/**
 * terrain.model
 * Catalogue des terrains (monde et ville), quartiers et hauteurs.
 */
import { hexToRgb } from '../core/utils/color.util.js';

export const WORLD_TERRAINS = {
  o: { n: 'Océan', c: '#5c8da6' },
  e: { n: 'Eaux côtières', c: '#88b4c0' },
  x: { n: 'Haute mer (grands fonds)', c: '#4a7894' },
  z: { n: 'Abysses, fosse', c: '#365e7a' },
  l: { n: 'Lac', c: '#7fb3c6' },
  r: { n: 'Récifs', c: '#6aa7b2' },
  g: { n: 'Banquise en grandes plaques', c: '#d6e6ee' },
  K: { n: 'Crêpes de glace', c: '#bcd5e0' },
  Q: { n: 'Glace craquelée', c: '#dbe9f0' },
  X: { n: 'Crêtes et blocs de glace', c: '#e0ebf1' },
  F: { n: 'Falaise de glace', c: '#e4eef3' },
  i: { n: 'Glaces dérivantes', c: '#a3c4d2' },
  b: { n: 'Plage', c: '#e4d3a0' },
  p: { n: 'Prairie', c: '#b3cc84' },
  c: { n: 'Champs cultivés', c: '#cdbf78' },
  s: { n: 'Savane', c: '#dcbc66' },
  u: { n: 'Toundra', c: '#b6c0a6' },
  f: { n: 'Forêt', c: '#8aaa6c' },
  t: { n: 'Taïga', c: '#93a98c' },
  j: { n: 'Jungle', c: '#6f9a5c' },
  h: { n: 'Collines', c: '#b9ba74' },
  m: { n: 'Montagnes', c: '#b6aa91' },
  a: { n: 'Pics enneigés', c: '#d8d9d4' },
  v: { n: 'Volcan', c: '#6e5a52' },
  k: { n: 'Canyon, terres rouges', c: '#cf8d62' },
  d: { n: 'Désert', c: '#f0d78f' },
  n: { n: 'Neige', c: '#eef1f1' },
  w: { n: 'Roselière', c: '#7a7c4c' },
  T: { n: 'Tourbière', c: '#6f5a41' },
  Y: { n: 'Marécage aux cyprès', c: '#656e4a' },
  M: { n: 'Mangrove', c: '#75684c' },
  // Forêts d'une seule essence, peintes à la main (le générateur ne pose que la forêt mélangée 'f').
  C: { n: 'Chênaie', c: '#86a868' },
  P: { n: 'Pinède', c: '#7f9f80' },
  B: { n: 'Boulaie', c: '#a0b878' },
  E: { n: 'Peupleraie', c: '#92ae70' },
  // Peint à la main seulement : la carte y redevient un parchemin vierge (voir services/unknown-lands).
  I: { n: 'Terres inconnues', c: '#eadbb2' },
};

/** Lettres des forêts d'une seule essence. Enregistrées dans les cartes : ne jamais les changer. */
export const OAK_GROVE = 'C';
export const PINE_GROVE = 'P';
export const BIRCH_GROVE = 'B';
export const POPLAR_GROVE = 'E';
export const SINGLE_SPECIES_FORESTS = [OAK_GROVE, PINE_GROVE, BIRCH_GROVE, POPLAR_GROVE];

/** Lettres des quatre marais. Enregistrées dans les cartes : ne jamais les changer. */
export const REED_MARSH = 'w';
export const PEAT_BOG = 'T';
export const CYPRESS_SWAMP = 'Y';
export const MANGROVE = 'M';
export const MARSHES = [REED_MARSH, PEAT_BOG, CYPRESS_SWAMP, MANGROVE] as const;
/** Lettre d'un marais. */
export type MarshLetter = (typeof MARSHES)[number];

/** Le terrain est-il l'un des quatre marais ? */
export const isMarsh = (terrain: string): terrain is MarshLetter => (MARSHES as readonly string[]).includes(terrain);

/** Lettres des cinq banquises. Enregistrées dans les cartes : ne jamais les changer. */
export const ICE_FLOES = 'g';
export const PANCAKE_ICE = 'K';
export const CRACKED_ICE = 'Q';
export const RIDGED_ICE = 'X';
export const ICE_CLIFF = 'F';
export const PACK_ICES = [ICE_FLOES, PANCAKE_ICE, CRACKED_ICE, RIDGED_ICE, ICE_CLIFF] as const;
/** Lettre d'une banquise. */
export type PackIceLetter = (typeof PACK_ICES)[number];

/** Le terrain est-il l'une des cinq banquises ? */
export const isPackIce = (terrain: string): terrain is PackIceLetter =>
  (PACK_ICES as readonly string[]).includes(terrain);

/** Lettre des terres inconnues. Enregistrée dans les cartes : ne jamais la changer. */
export const UNKNOWN_LAND = 'I';

/**
 * Complète une table rangée par terrain : les forêts d'une seule essence prennent la valeur de la forêt mélangée 'f',
 * les marais celle de la roselière 'w', et les banquises celle des grandes plaques 'g'. Ils ralentissent, arrosent et
 * peuplent comme elles.
 */
export function withTerrainVariants<Value>(table: Record<string, Value>): Record<string, Value> {
  const addVariants = (original: string, variants: readonly string[]) => {
    if (original in table) for (const letter of variants) table[letter] = table[original];
  };
  addVariants('f', SINGLE_SPECIES_FORESTS);
  addVariants(REED_MARSH, MARSHES);
  addVariants(ICE_FLOES, PACK_ICES);
  return table;
}

export const WORLD_TERRAIN_GROUPS: [string, string[]][] = [
  ['Eaux', ['e', 'o', 'x', 'z', 'l', 'r']],
  ['Glaces de mer', [...PACK_ICES, 'i']],
  ['Plaines et cultures', ['p', 'c', 's', 'u', 'b']],
  ['Forêts', ['f', OAK_GROVE, PINE_GROVE, BIRCH_GROVE, POPLAR_GROVE, 't', 'j']],
  ['Relief', ['h', 'm', 'a', 'v', 'k']],
  ['Marais', [...MARSHES]],
  ['Déserts et neiges', ['d', 'n']],
  ['Pas encore exploré', [UNKNOWN_LAND]],
];

/** Lettres enregistrées des neuf sols de place, six en pierre et trois en terre, en plus des dalles en rangs (`q`). */
export const PAVINGS = {
  irregularFlagstones: 'D',
  fanCobbles: 'V',
  herringboneBricks: 'H',
  lozengeCheckerboard: 'L',
  rosette: 'R',
  riverPebbles: 'G',
  troddenEarth: 'T',
  crackedEarth: 'S',
  marketEarth: 'M',
};

/** Les lettres des neuf sols de place, dans l'ordre où ils se peignent. */
export const PAVING_LETTERS = Object.values(PAVINGS);

/** Terre battue : le sol des faubourgs, et de quelques petites places. */
export const BEATEN_EARTH = 'd';
/** Eau, et sable de sa plage, sur un plan de ville. */
export const WATER_AND_SAND = ['e', 's'];
/** Champs et jardins autour d'une ville. */
export const CROPS = ['f', 'k'];
/** Ce terrain est-il le sol d'une place : dalles en rangs, ou l'un des neuf autres ? */
export const isSquarePaving = (terrain: string) => terrain === 'q' || PAVING_LETTERS.includes(terrain);

export const CITY_TERRAINS = {
  g: { n: 'Herbe', c: '#a5c182' },
  d: { n: 'Terre battue', c: '#cbb088' },
  c: { n: 'Pavés', c: '#b8afa1' },
  q: { n: 'Dalles (place)', c: '#d9d0bd' },
  [PAVINGS.irregularFlagstones]: { n: 'Grandes dalles irrégulières', c: '#d9d0bd' },
  [PAVINGS.fanCobbles]: { n: 'Pavés en éventail', c: '#d9d0bd' },
  [PAVINGS.herringboneBricks]: { n: 'Briques en chevrons', c: '#c9a08a' },
  [PAVINGS.lozengeCheckerboard]: { n: 'Damier de losanges', c: '#d0cabd' },
  [PAVINGS.rosette]: { n: 'Rosace', c: '#d9d0bd' },
  [PAVINGS.riverPebbles]: { n: 'Galets', c: '#cbbfa6' },
  [PAVINGS.troddenEarth]: { n: 'Terre damée', c: '#cbb088' },
  [PAVINGS.crackedEarth]: { n: 'Terre sèche', c: '#cbb088' },
  [PAVINGS.marketEarth]: { n: 'Terre de marché', c: '#cbb088' },
  e: { n: 'Eau', c: '#6ea2b6' },
  s: { n: 'Sable', c: '#e6d6a5' },
  f: { n: 'Champs', c: '#d3bf70' },
  k: { n: 'Jardin', c: '#88b56f' },
  r: { n: 'Roche', c: '#a29c90' },
};

export const DISTRICTS = {
  0: { n: 'Aucun (effacer)', c: '#55666a' },
  1: { n: 'Noble', c: '#9b6fd0' },
  2: { n: 'Marchand', c: '#e0a53c' },
  3: { n: 'Artisans', c: '#d0674a' },
  4: { n: 'Populaire', c: '#8d7656' },
  5: { n: 'Religieux', c: '#efe39a' },
  6: { n: 'Port', c: '#3f86c0' },
  7: { n: 'Militaire', c: '#b0383a' },
};

/** Terrains d'eau du monde : mer à toutes profondeurs, lacs, récifs, glaces. */
const WATER = new Set(['o', 'e', 'x', 'z', 'l', 'r', 'i', ...PACK_ICES]);

export const isWater = (ch) => WATER.has(ch);

/** Une terre que l'on connaît, donc qu'un royaume peut tenir : ni l'eau, ni les terres inconnues. */
export const isKnownLand = (terrain: string) => !isWater(terrain) && terrain !== UNKNOWN_LAND;

export const NEIGHBORS_8 = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
];

export const WORLD_TERRAIN_RGB: Record<string, any> = {};

for (const k in WORLD_TERRAINS) WORLD_TERRAIN_RGB[k] = hexToRgb(WORLD_TERRAINS[k].c);

export const TERRAIN_HEIGHT = withTerrainVariants({
  m: 7,
  a: 10,
  v: 8,
  h: 3,
  k: 2,
  t: 1,
  j: 0.6,
  f: 0.5,
  u: 0.6,
  n: 1.5,
});
