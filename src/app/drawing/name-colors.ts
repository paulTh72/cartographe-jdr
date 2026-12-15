/**
 * name-colors
 * Choisit la couleur d'un nom selon ce qu'il désigne et la palette du style de la carte
 * (voir models/name-colors.model.ts). Un nom recoloré à la main garde sa couleur.
 */
import { activeMapStyle } from '../core/render-style.js';
import type { MapItem } from '../models/map.model.js';
import {
  GENERATED_KINGDOM_COLOR,
  GENERATED_RANGE_COLOR,
  GENERATED_RIVER_COLOR,
  GENERATED_SEA_COLOR,
  type NameKind,
} from '../models/name-colors.model.js';

/** Lieux du monde dont le nom prend la couleur du relief. */
const RELIEF_PLACES = ['pic', 'massif', 'volcan'];
/** Lieux d'intérêt du monde : leur nom se distingue de celui des villes. */
const LANDMARK_PLACES = ['chateau', 'tour', 'ruine', 'grotte', 'mine', 'temple', 'camp', 'bataille', 'repere'];

/**
 * Ce que désigne un texte libre : enregistré par le générateur (`nameKind`), ou reconnu à sa couleur
 * d'origine dans une carte d'avant les palettes. Null pour un texte posé ou recoloré à la main.
 */
export function textNameKind(text: MapItem): NameKind | null {
  if (text.handColor) return null;
  if (text.nameKind) return text.nameKind;
  if (text.auto === 'rivername' && text.col === GENERATED_RIVER_COLOR) return 'water';
  if (text.auto === 'range' && text.col === GENERATED_RANGE_COLOR) return 'relief';
  if (text.auto) return null;
  if (text.col === GENERATED_SEA_COLOR) return 'water';
  if (text.col === GENERATED_KINGDOM_COLOR && text.font === 'titre') return 'kingdom';
  return null;
}

/** Ce que désigne le nom d'un lieu du monde, ou null pour une ville (qui garde l'encre du style). */
export function placeNameKind(place: MapItem, kind: string): NameKind | null {
  if (kind !== 'world') return null;
  if (RELIEF_PLACES.includes(place.t)) return 'relief';
  if (LANDMARK_PLACES.includes(place.t)) return 'landmark';
  return null;
}

/** Couleur que le style donne à ce type de nom, écrit en clair (`light`) ou en foncé ; null si le style n'en a pas. */
export function styleNameColor(nameKind: NameKind | null, light: boolean): string | null {
  const palette = activeMapStyle.current.nameColors;
  if (!palette || !nameKind) return null;
  return light ? palette[nameKind].light : palette[nameKind].dark;
}
