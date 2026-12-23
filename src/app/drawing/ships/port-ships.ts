/**
 * port-ships
 * Les navires amarrés aux lieux habités de la carte du monde : les mêmes modèles que ceux qu'on pose à la main,
 * dans le style de la carte, réduits à l'échelle des villes. Plus le lieu est grand, plus ses navires le sont.
 */
import { SHIP_ASSETS } from '../ship-assets.js';
import { iconRandom } from '../watercolor.js';

/** Un navire de port : sa clé dans `SHIP_ASSETS`, et ses dimensions en unités de dessin. */
interface PortShipModel {
  key: string;
  /** Longueur de la coque à la flottaison : ce qui doit tenir dans l'eau. */
  hullLength: number;
  /** Du bas de la coque au sommet du mât. */
  mastHeight: number;
}

/** Un navire choisi pour un port, dans le repère de l'icône de la ville. */
export interface PortShip {
  key: string;
  length: number;
  mastHeight: number;
  scale: number;
}

/** Taille dans un port : unités d'icône pour une unité de dessin. Plus grand, le navire écrase les maisons. */
const PORT_SHIP_SCALE = 0.32;

/** Du plus petit au plus grand ; quand une taille a plusieurs modèles, chaque ville garde le sien. */
const MODELS_BY_SIZE: PortShipModel[][] = [
  [{ key: 'barque', hullLength: 32, mastHeight: 36 }],
  [{ key: 'navire', hullLength: 53, mastHeight: 78 }],
  [{ key: 'caravelle', hullLength: 60, mastHeight: 88 }],
  [
    { key: 'galion', hullLength: 74, mastHeight: 103 },
    { key: 'caraque', hullLength: 75, mastHeight: 97 },
  ],
];
/** Taille du grand navire selon le rang du lieu, du hameau (0) à la capitale (5). */
const BIG_SHIP_SIZES = [0, 0, 1, 1, 2, 3];
/** Sur un lac, rien de plus grand qu'une caravelle. */
const LARGEST_SIZE_INLAND = 2;
/** Le petit navire a deux tailles de moins que le grand. */
const SMALL_SHIP_STEP = 2;

/** Navires d'un port selon le rang du lieu ; `townScale` les agrandit un peu avec la ville. */
export function choosePortShips(rank: number, isSea: boolean, townScale: number): { big: PortShip; small: PortShip } {
  const bigSize = Math.min(BIG_SHIP_SIZES[rank], isSea ? MODELS_BY_SIZE.length - 1 : LARGEST_SIZE_INLAND),
    smallSize = Math.max(0, bigSize - SMALL_SHIP_STEP),
    choice = iconRandom(),
    scale = PORT_SHIP_SCALE * townScale;
  const shipOfSize = (size: number): PortShip => {
    const models = MODELS_BY_SIZE[size],
      { key, hullLength, mastHeight } = models[Math.floor(choice * models.length)];
    return { key, length: hullLength * scale, mastHeight: mastHeight * scale, scale };
  };
  return { big: shipOfSize(bigSize), small: shipOfSize(smallSize) };
}

/** La barque d'un port de rivière, quelle que soit la ville : le lit est trop étroit pour les autres. */
export function riverBoat(townScale: number): PortShip {
  const { key, hullLength, mastHeight } = MODELS_BY_SIZE[0][0],
    scale = PORT_SHIP_SCALE * townScale;
  return { key, length: hullLength * scale, mastHeight: mastHeight * scale, scale };
}

/** Dessine un navire du port, sa ligne de flottaison en (x, y), proue vers `facing` (1 à droite, -1 à gauche). */
export function drawPortShip(c: CanvasRenderingContext2D, ship: PortShip, x: number, y: number, facing: 1 | -1) {
  c.save();
  c.translate(x, y);
  SHIP_ASSETS[ship.key].drawAtWaterline(c, ship.scale, facing);
  c.restore();
}
