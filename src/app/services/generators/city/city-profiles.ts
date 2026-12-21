/**
 * city-profiles
 * Ce qui change d'un lieu habité à l'autre quand on génère son plan depuis la carte du monde :
 * taille de la carte et de la ville, enceinte, monuments, quartiers, faubourgs, port et champs.
 * Du hameau (quelques maisons autour d'un puits) à la capitale (palais, cathédrale, quartiers nobles).
 *
 * Le profil « ville » donne exactement la ville d'avant : c'est celui des plans créés depuis
 * la fenêtre « Nouvelle carte », qui ne connaissent pas le type du lieu.
 */

/** Type d'un lieu habité de la carte du monde (valeur enregistrée dans les cartes : ne pas renommer). */
export type SettlementType = 'hameau' | 'village' | 'bourg' | 'ville' | 'grandeville' | 'capitale';

/** Enceinte autour de la ville : aucune, palissade de bois ou rempart de pierre. */
export type CityWalls = 'none' | 'palisade' | 'rampart';

/** Codes des quartiers (voir DISTRICTS dans terrain.model.ts : valeurs enregistrées dans les cartes). */
const NOBLE = '1',
  MERCHANT = '2',
  CRAFTSMEN = '3',
  WORKING_CLASS = '4',
  RELIGIOUS = '5',
  HARBOR = '6';

/** Quartiers de la ville : un au centre, puis un par quart (nord, est, sud, ouest). */
export interface DistrictLayout {
  /** Quartier du centre, autour de la grande place. */
  center: string;
  /** Part du rayon de la ville occupée par le quartier du centre. */
  centerShare: number;
  north: string;
  /** Quartier de l'est, du côté de l'eau (le port). */
  east: string;
  /** Quartier de l'est quand la ville n'a pas d'eau. */
  eastWithoutWater: string;
  south: string;
  west: string;
}

/** Réglages de la génération pour un type de lieu. */
export interface SettlementProfile {
  /** Taille de la carte du plan, en cases. */
  mapWidth: number;
  mapHeight: number;
  /** Rayon de la ville, en part du plus petit côté de la carte. */
  radiusRatio: number;
  /** Taille courante de la grande place, en cases (chaque ville l'agrandit ou la réduit : city-main-plaza). */
  plazaWidth: number;
  plazaHeight: number;
  walls: CityWalls;
  /** Ville ronde : rue circulaire à mi-chemin du centre et de l'enceinte, et ruelles entre les deux. */
  hasRingStreet: boolean;
  hasAlleys: boolean;
  /** Ville organique : nombre de rues secondaires qui partent des grandes routes et des autres rues. */
  sideStreetCount: number;
  /** Fontaine, marché et statue sur la place (le puits est toujours là). */
  hasFountain: boolean;
  hasMarket: boolean;
  hasStatue: boolean;
  hasChurch: boolean;
  hasCastle: boolean;
  hasTemple: boolean;
  /** Grandes places en plus de celle du marché, petites places de quartier, parvis devant l'église. */
  largeSquareCount: number;
  smallSquareCount: number;
  hasChurchSquare: boolean;
  /** Taille de l'église et du château : plus grands pour une capitale (cathédrale, palais). */
  landmarkScale: number;
  /** Essais pour remplir les îlots de maisons : moins il y en a, plus la ville est clairsemée. */
  houseFillAttempts: number;
  hasFaubourgs: boolean;
  /** Le port reste petit (pontons et barques, pas de navires), même au bord de la mer. */
  hasSmallHarborOnly: boolean;
  /** Nombre de champs et de jardins autour de la ville. */
  fieldCount: number;
  /** Quartiers peints à l'intérieur de l'enceinte, ou null pour n'en peindre aucun. */
  districts: DistrictLayout | null;
  /** Taille du nom de la ville en haut du plan : plus grand sur les grandes cartes. */
  titleSize: number;
  /** Nom de chaque quartier écrit sur le plan (pas dans un village, où ils se ressemblent tous). */
  hasDistrictNames: boolean;
}

/** La ville telle qu'elle était générée avant les profils (ne pas changer : le test au pixel la vérifie). */
const TOWN: SettlementProfile = {
  mapWidth: 72,
  mapHeight: 54,
  radiusRatio: 0.36,
  plazaWidth: 7,
  plazaHeight: 5,
  walls: 'rampart',
  hasRingStreet: true,
  hasAlleys: true,
  sideStreetCount: 32,
  hasFountain: true,
  hasMarket: true,
  hasStatue: true,
  hasChurch: true,
  hasCastle: true,
  hasTemple: true,
  largeSquareCount: 1,
  smallSquareCount: 5,
  hasChurchSquare: true,
  landmarkScale: 1,
  houseFillAttempts: 900,
  hasFaubourgs: true,
  hasSmallHarborOnly: false,
  fieldCount: 14,
  districts: {
    center: MERCHANT,
    centerShare: 0.3,
    north: NOBLE,
    east: HARBOR,
    eastWithoutWater: HARBOR,
    south: CRAFTSMEN,
    west: WORKING_CLASS,
  },
  titleSize: 32,
  hasDistrictNames: true,
};

/** Un village : quelques rues sans enceinte, des gens modestes, beaucoup de champs. */
const VILLAGE: SettlementProfile = {
  ...TOWN,
  mapWidth: 48,
  mapHeight: 36,
  radiusRatio: 0.26,
  plazaWidth: 4,
  plazaHeight: 3,
  walls: 'none',
  hasRingStreet: false,
  hasAlleys: false,
  sideStreetCount: 4,
  largeSquareCount: 0,
  smallSquareCount: 2,
  hasChurchSquare: false,
  hasFountain: false,
  hasStatue: false,
  hasCastle: false,
  hasTemple: false,
  houseFillAttempts: 60,
  hasFaubourgs: false,
  hasSmallHarborOnly: true,
  fieldCount: 24,
  districts: {
    center: MERCHANT,
    centerShare: 0.25,
    north: WORKING_CLASS,
    east: WORKING_CLASS,
    eastWithoutWater: WORKING_CLASS,
    south: WORKING_CLASS,
    west: WORKING_CLASS,
  },
  hasDistrictNames: false,
};

/** Réglages de chaque type de lieu habité. */
export const SETTLEMENT_PROFILES: Record<SettlementType, SettlementProfile> = {
  /** Un hameau : une poignée de maisons autour d'un puits, au milieu des champs. */
  hameau: {
    ...VILLAGE,
    mapWidth: 40,
    mapHeight: 30,
    radiusRatio: 0.2,
    plazaWidth: 2,
    plazaHeight: 2,
    hasMarket: false,
    hasChurch: false,
    houseFillAttempts: 12,
    sideStreetCount: 0,
    smallSquareCount: 0,
    fieldCount: 22,
    districts: null,
  },
  village: VILLAGE,
  /** Un bourg : une palissade, un marché, des artisans, pas encore de château. */
  bourg: {
    ...TOWN,
    mapWidth: 60,
    mapHeight: 45,
    radiusRatio: 0.32,
    plazaWidth: 5,
    plazaHeight: 4,
    walls: 'palisade',
    hasAlleys: false,
    sideStreetCount: 14,
    largeSquareCount: 0,
    smallSquareCount: 3,
    hasStatue: false,
    hasCastle: false,
    hasTemple: false,
    houseFillAttempts: 400,
    hasSmallHarborOnly: true,
    fieldCount: 20,
    districts: {
      center: MERCHANT,
      centerShare: 0.3,
      north: WORKING_CLASS,
      east: HARBOR,
      eastWithoutWater: CRAFTSMEN,
      south: CRAFTSMEN,
      west: WORKING_CLASS,
    },
  },
  ville: TOWN,
  /** Une grande ville : plus grande, avec un quartier des temples. */
  grandeville: {
    ...TOWN,
    mapWidth: 96,
    mapHeight: 72,
    sideStreetCount: 42,
    plazaWidth: 9,
    plazaHeight: 6,
    largeSquareCount: 2,
    smallSquareCount: 7,
    titleSize: 40,
    districts: { ...TOWN.districts, eastWithoutWater: CRAFTSMEN, west: RELIGIOUS },
  },
  /** Une capitale : la plus grande, deux quartiers nobles, une cathédrale et un palais. */
  capitale: {
    ...TOWN,
    mapWidth: 112,
    mapHeight: 84,
    sideStreetCount: 52,
    plazaWidth: 10,
    plazaHeight: 7,
    largeSquareCount: 3,
    smallSquareCount: 9,
    landmarkScale: 1.35,
    titleSize: 46,
    districts: { ...TOWN.districts, centerShare: 0.34, eastWithoutWater: MERCHANT, west: NOBLE },
  },
};
