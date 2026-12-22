/**
 * house-roof.model
 * Le toit des maisons d'un plan de ville : pierre, tuile, foin ou bois. Il est choisi pour une maison, pour un quartier
 * ou pour toute la ville ; sans choix, il suit le quartier où se trouve la maison.
 * Un toit automatique n'est pas enregistré : il change tout seul quand on repeint le quartier.
 */
import { NO_DISTRICT } from './city-automation.model.js';
import type { MapData, MapItem } from './map.model.js';

/** Matière d'un toit : valeurs enregistrées dans les cartes, ne pas les changer. */
export type HouseRoof = 'pierre' | 'tuile' | 'foin' | 'bois';

/** Les types de bâtiments dont le toit se choisit. */
export const ROOFED_HOUSE_TYPES = ['maison', 'maisonL', 'demeure', 'masure'];

/** Nom de chaque matière, dans l'ordre des boutons. */
const HOUSE_ROOF_NAMES: Record<HouseRoof, string> = { pierre: 'Pierre', tuile: 'Tuile', foin: 'Foin', bois: 'Bois' };
export const HOUSE_ROOFS = Object.keys(HOUSE_ROOF_NAMES) as HouseRoof[];

/** Seuls ces styles de carte dessinent des toits en bois ; ailleurs, un toit en bois redevient automatique. */
const STYLES_WITH_WOODEN_ROOFS = ['dnd_encre', 'pirate'];

/** Part de chaque matière selon le quartier (codes de DISTRICTS) ; hors des quartiers, c'est la campagne. */
const ROOF_SHARES: Record<string, Partial<Record<HouseRoof, number>>> = {
  // noble, marchand, artisans, populaire, religieux, port, militaire
  1: { pierre: 8, tuile: 2 },
  2: { tuile: 8, pierre: 2 },
  3: { tuile: 5, foin: 3, bois: 2 },
  4: { foin: 7, tuile: 2, bois: 1 },
  5: { pierre: 7, tuile: 3 },
  6: { tuile: 3, foin: 2, bois: 5 },
  7: { pierre: 8, tuile: 2 },
  [NO_DISTRICT]: { foin: 8, bois: 2 },
};

/** Une maison au bord d'une place prend le quartier voisin : les places n'en ont pas. Rayon de recherche, en cases. */
const NEIGHBOR_DISTRICT_REACH = 3;
/** Décale le hasard du toit de celui du modèle de la maison, qui viennent tous deux de `v`. */
const ROOF_VARIANT_FACTOR = 97.13;

/** Une matière lue dans une carte : vraie si elle existe. */
export const isHouseRoof = (roof: unknown): roof is HouseRoof => HOUSE_ROOFS.includes(roof as HouseRoof);

/** Les matières que dessine un style de carte. */
export const houseRoofsOfStyle = (styleId: string): HouseRoof[] =>
  HOUSE_ROOFS.filter((roof) => roof !== 'bois' || STYLES_WITH_WOODEN_ROOFS.includes(styleId));

/** Boutons du choix d'un toit : ce qui se passe sans choix, puis les matières du style. */
export const houseRoofChoices = (withoutChoice: string, styleId: string): [string, string][] => [
  ['', withoutChoice],
  ...houseRoofsOfStyle(styleId).map((roof): [string, string] => [roof, HOUSE_ROOF_NAMES[roof]]),
];

/** Les toits choisis par quartier, lus dans une carte ; `undefined` s'il n'y en a pas. */
export function readDistrictRoofs(saved: unknown): Record<string, HouseRoof> | undefined {
  if (!saved || typeof saved !== 'object') return undefined;
  const readable = Object.entries(saved).filter(
    ([code, roof]) => Object.hasOwn(ROOF_SHARES, code) && isHouseRoof(roof),
  );
  return readable.length ? Object.fromEntries(readable) : undefined;
}

/** Quartier d'une maison : celui de sa case, sinon le plus proche autour d'elle, sinon aucun. */
export function districtOfHouse(house: Partial<MapItem>, cityMap: MapData | null): string {
  if (!cityMap?.dist || house.x === undefined || house.y === undefined) return NO_DISTRICT;
  const column = Math.floor(house.x / cityMap.cs),
    row = Math.floor(house.y / cityMap.cs);
  for (let reach = 0; reach <= NEIGHBOR_DISTRICT_REACH; reach++)
    for (let y = row - reach; y <= row + reach; y++)
      for (let x = column - reach; x <= column + reach; x++) {
        const isInMap = x >= 0 && y >= 0 && x < cityMap.w && y < cityMap.h,
          code = isInMap ? cityMap.dist[y * cityMap.w + x] : NO_DISTRICT;
        if (code !== NO_DISTRICT) return code;
      }
  return NO_DISTRICT;
}

/** Le toit d'une maison : le sien, sinon celui choisi pour son quartier, pour la ville, sinon automatique. */
export function houseRoofOf(house: Partial<MapItem>, cityMap: MapData | null, styleId: string): HouseRoof {
  const available = houseRoofsOfStyle(styleId),
    district = districtOfHouse(house, cityMap),
    chosen = [house.houseRoof, cityMap?.districtRoofs?.[district], cityMap?.houseRoof].find((roof) =>
      available.includes(roof),
    );
  return chosen || automaticRoof(district, available, ((house.v || 0) * ROOF_VARIANT_FACTOR) % 1);
}

/** Le toit que donne un quartier, selon les parts de chaque matière ; `draw` va de 0 à 1. */
function automaticRoof(district: string, available: HouseRoof[], draw: number): HouseRoof {
  const shares = ROOF_SHARES[district] || ROOF_SHARES[NO_DISTRICT],
    roofs = available.filter((roof) => shares[roof]);
  let rest = draw * roofs.reduce((sum, roof) => sum + shares[roof], 0);
  return roofs.find((roof) => (rest -= shares[roof]) < 0) || roofs[0];
}
