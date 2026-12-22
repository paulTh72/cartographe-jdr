/**
 * emblem-designs
 * Les emblèmes que l'on peut choisir pour un lieu, à la place de son signe : des animaux et des figures héraldiques.
 * Leurs identifiants sont enregistrés dans les cartes (`MapItem.emblem`) : ils ne se renomment jamais.
 */
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { BONE, GOLD, LEAF, PALE_CLOTH, RED, WOOD } from '../tools/heraldry-colors.js';
import { drawLion, drawLynx } from './big-cats.js';
import { drawEagle, drawOwl, drawRaven } from './birds.js';
import { drawDragon, drawSerpent } from './dragons.js';
import { drawBear, drawBoar, drawFox, drawWolf } from './forest-beasts.js';
import { drawBull, drawRam, drawStag } from './horned-beasts.js';
import { drawHorseHead } from './horses.js';
import { drawShipWheel, drawSkull, drawWingedHourglass } from './pirate-emblems.js';
import { drawLily, drawOak, drawRose, drawRuneTree } from './plant-emblems.js';
import { drawCrab, drawDolphin, drawOctopus } from './sea-animals.js';
import { drawBee, drawCrescent, drawSun } from './sky-emblems.js';
import { drawCross, drawCrossedSwords, drawTower } from './war-emblems.js';

/** Un emblème à choisir. */
export interface EmblemDesign {
  /** Identifiant enregistré dans la carte. */
  id: string;
  label: string;
  draw: (brush: HeraldryBrush) => void;
}

/** Les animaux, dans l'ordre de la planche validée. */
export const ANIMAL_EMBLEMS: EmblemDesign[] = [
  { id: 'lion', label: 'Lion', draw: drawLion },
  { id: 'ours', label: 'Ours', draw: drawBear },
  { id: 'sanglier', label: 'Sanglier', draw: drawBoar },
  { id: 'taureau', label: 'Taureau', draw: drawBull },
  { id: 'belier', label: 'Bélier', draw: drawRam },
  { id: 'renard', label: 'Renard', draw: drawFox },
  { id: 'lynx', label: 'Lynx', draw: drawLynx },
  { id: 'cheval', label: 'Cheval', draw: (brush) => drawHorseHead(brush, '#a8734a', '#4a3228') },
  { id: 'licorne', label: 'Licorne', draw: (brush) => drawHorseHead(brush, '#f1ead8', '#c9b6cf', true) },
  { id: 'dragon', label: 'Dragon', draw: drawDragon },
  { id: 'chouette', label: 'Chouette', draw: drawOwl },
  { id: 'abeille', label: 'Abeille', draw: drawBee },
  { id: 'dauphin', label: 'Dauphin', draw: drawDolphin },
  { id: 'crabe', label: 'Crabe', draw: drawCrab },
  { id: 'cerf', label: 'Cerf', draw: (brush) => brush.placeAt(0, -1, 0.86, () => drawStag(brush, '#d9b98a')) },
  { id: 'loup', label: 'Loup', draw: (brush) => drawWolf(brush, '#c9c6bd') },
  {
    id: 'aigle',
    label: 'Aigle',
    draw: (brush) => brush.placeAt(0, 3, 0.7, () => drawEagle(brush, '#8a6240', { featherColor: '#a67a4e' })),
  },
  {
    id: 'phenix',
    label: 'Phénix',
    draw: (brush) =>
      brush.placeAt(0, 4, 0.7, () => drawEagle(brush, '#f0a93c', { isFlaming: true, featherColor: '#e2662f' })),
  },
  { id: 'corbeau', label: 'Corbeau', draw: (brush) => drawRaven(brush, '#4a4348') },
  { id: 'serpent', label: 'Serpent', draw: (brush) => drawSerpent(brush, '#93ad62') },
  { id: 'pieuvre', label: 'Pieuvre', draw: (brush) => drawOctopus(brush, '#b56a50') },
];

/** Les figures des bannières. */
export const FIGURE_EMBLEMS: EmblemDesign[] = [
  { id: 'lys', label: 'Lys', draw: (brush) => drawLily(brush, GOLD) },
  { id: 'chene', label: 'Chêne', draw: (brush) => drawOak(brush, LEAF) },
  { id: 'arbre-runes', label: 'Arbre aux runes', draw: (brush) => drawRuneTree(brush, PALE_CLOTH) },
  { id: 'rose', label: 'Rose', draw: (brush) => drawRose(brush, '#e98aa0') },
  { id: 'soleil', label: 'Soleil', draw: (brush) => drawSun(brush, GOLD) },
  { id: 'croissant', label: 'Croissant', draw: (brush) => drawCrescent(brush, '#f6e2a4') },
  { id: 'epees', label: 'Épées', draw: (brush) => drawCrossedSwords(brush, GOLD) },
  { id: 'tour', label: 'Tour', draw: (brush) => drawTower(brush, '#d6d4cd') },
  { id: 'croix', label: 'Croix', draw: (brush) => drawCross(brush, '#e6e4dd') },
  { id: 'crane', label: 'Crâne', draw: (brush) => drawSkull(brush, BONE) },
  { id: 'roue', label: 'Roue de barre', draw: (brush) => drawShipWheel(brush, WOOD) },
  { id: 'sablier', label: 'Sablier ailé', draw: (brush) => drawWingedHourglass(brush, RED) },
];

const EMBLEMS = new Map([...ANIMAL_EMBLEMS, ...FIGURE_EMBLEMS].map((emblem) => [emblem.id, emblem]));
const ANIMAL_IDS = new Set(ANIMAL_EMBLEMS.map((animal) => animal.id));

/** En gris et à l'encre, les pelages sont éclaircis pour se détacher de l'écu. */
const COAT_PALENESS: Record<string, number> = { mono: 0.5, ink: 0.2 };

/** L'emblème de cet identifiant, ou rien s'il n'existe pas (carte d'une version plus récente, ou aucun choix). */
export function emblemOf(emblemId: string | undefined): EmblemDesign | undefined {
  return EMBLEMS.get(emblemId);
}

/** Dessine un emblème choisi, en éclaircissant les animaux dans les styles sans couleurs vives. */
export function drawEmblem(brush: HeraldryBrush, emblem: EmblemDesign) {
  if (!ANIMAL_IDS.has(emblem.id)) return emblem.draw(brush);
  brush.pen.paleness = COAT_PALENESS[brush.mode] ?? 0;
  emblem.draw(brush);
  brush.pen.paleness = 0;
}
