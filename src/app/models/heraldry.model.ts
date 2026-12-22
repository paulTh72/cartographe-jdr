/**
 * heraldry.model
 * Règles des blasons et des bannières des lieux : couleur sans royaume, modèle porté, bannière automatique ou choisie.
 * Les dessins sont dans `drawing/heraldry/`.
 */
import type { MapItem } from './map.model.js';

/** Écus et bannières de chaque style de carte. */
export const HERALDRY_DESIGN_COUNT = 4;
/** L'écu des capitales, le seul fait pour porter la coiffe du style ; un autre lieu l'a sans coiffe. */
const CAPITAL_SHIELD_INDEX = 3;
/** Tirage d'un élément enregistré sans le sien. */
const DEFAULT_CHANCE = 0.3;

/** `MapItem.banner` d'un lieu qui ne montre jamais de bannière ; sinon le champ est un numéro de modèle, dès 1. */
export const NO_BANNER = 'non';
/** Lieux qui arborent d'eux-mêmes la bannière de leur royaume : assez rares pour ne pas charger la carte. */
const AUTOMATIC_BANNER_TYPES = ['grandeville', 'capitale', 'chateau'];

const TOWN_COLOR = '#2e64b0',
  FORTRESS_COLOR = '#b8322a',
  WILD_COLOR = '#3f7a4a',
  DARK_COLOR = '#2b2a2e',
  SEA_COLOR = '#22668c',
  HOLY_COLOR = '#6f3f86';

/** Couleur d'un lieu qui n'est dans aucun royaume : elle dit sa nature. */
const COLORS_WITHOUT_REALM: Record<string, string> = {
  chateau: FORTRESS_COLOR,
  tour: FORTRESS_COLOR,
  poste: FORTRESS_COLOR,
  temple: HOLY_COLOR,
  mine: WILD_COLOR,
  camp: WILD_COLOR,
  ruine: DARK_COLOR,
  grotte: DARK_COLOR,
  bataille: DARK_COLOR,
  repere: DARK_COLOR,
  port: SEA_COLOR,
  phare: SEA_COLOR,
};

/** Couleur des armes d'un lieu : celle de son royaume, sinon celle de sa nature. */
export function heraldryColorOf(placeType: string, realmColor: string | null): string {
  return realmColor || COLORS_WITHOUT_REALM[placeType] || TOWN_COLOR;
}

/** Modèle que donne le tirage du lieu. */
function designFromChance(place: Partial<MapItem>): number {
  return Math.floor((place.v ?? DEFAULT_CHANCE) * HERALDRY_DESIGN_COUNT) % HERALDRY_DESIGN_COUNT;
}

/** Numéro de l'écu d'un lieu, à partir de 0. */
export function shieldIndexOf(place: Partial<MapItem>): number {
  return place.t === 'capitale' ? CAPITAL_SHIELD_INDEX : designFromChance(place);
}

/** Numéro de la bannière à montrer près d'un lieu, à partir de 0 ; null s'il n'en a pas. */
export function bannerIndexOf(place: Partial<MapItem>, isInRealm: boolean): number | null {
  if (place.banner === NO_BANNER) return null;
  const chosenNumber = Number(place.banner);
  if (chosenNumber >= 1) return (chosenNumber - 1) % HERALDRY_DESIGN_COUNT;
  const isAutomatic = !!place.emblem || (isInRealm && AUTOMATIC_BANNER_TYPES.includes(place.t));
  return isAutomatic ? designFromChance(place) : null;
}
