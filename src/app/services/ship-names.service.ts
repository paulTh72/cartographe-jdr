/**
 * ship-names.service
 * Le nom d'un navire posé à la main : aucun par défaut, tiré au hasard ou écrit, selon le choix du panneau.
 */
import type { ShipNaming } from '../models/editor.model.js';
import { nameWithDe, randomName } from './names.service.js';

/** Noms complets, qui ne dépendent pas du royaume. */
const SHIP_NAMES = [
  'Le Vent du Large',
  "L'Étoile du Nord",
  'La Mouette Rieuse',
  'Le Triton',
  'La Sirène',
  "L'Écume Blanche",
  'Le Serpent des Mers',
  'La Marée Haute',
  'Le Goéland',
  "L'Intrépide",
  'La Tempête',
  'Le Léviathan',
];
/** Débuts de nom, suivis d'un nom inventé dans la langue du royaume : « La Perle de Keldor ». */
const SHIP_NAME_STARTS = [
  'La Perle',
  "L'Espoir",
  'La Fierté',
  'La Dame',
  'Le Faucon',
  "L'Aurore",
  'La Fortune',
  'Le Lion',
];
/** Part des noms qui se terminent par un nom inventé. */
const INVENTED_NAME_SHARE = 0.6;

const pickOne = (choices: string[]) => choices[Math.floor(Math.random() * choices.length)];

/** Un nom de navire au hasard, dans la langue en cours (`appState.nameCulture`). */
function randomShipName(): string {
  if (Math.random() >= INVENTED_NAME_SHARE) return pickOne(SHIP_NAMES);
  return `${pickOne(SHIP_NAME_STARTS)} ${nameWithDe(randomName(2))}`;
}

/** Nom du navire qu'on pose ; vide si on n'en veut pas. */
export function nameForPlacedShip(naming: ShipNaming, writtenName: string): string {
  if (naming === 'random') return randomShipName();
  return naming === 'written' ? writtenName : '';
}
