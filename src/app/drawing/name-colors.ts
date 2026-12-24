/**
 * name-colors
 * Choisit la couleur d'un nom selon ce qu'il désigne : celle choisie pour la carte dans l'onglet
 * « Couleurs » de la fenêtre Apparence, sinon la palette du style (voir models/name-colors.model.ts).
 * Un nom recoloré à la main garde sa couleur.
 */
import { activeMapStyle } from '../core/render-style.js';
import { appState } from '../core/state.js';
import type { MapItem } from '../models/map.model.js';
import {
  GENERATED_KINGDOM_COLOR,
  GENERATED_RANGE_COLOR,
  GENERATED_RIVER_COLOR,
  GENERATED_SEA_COLOR,
  type NameKind,
} from '../models/name-colors.model.js';
import { isOnWhitePaper } from './style-filter.js';

/** Encre de tous les noms sur papier blanc. */
const BLACK_INK = '#14110e';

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
  // un style à une seule encre n'écrit pas les royaumes dans leur couleur
  if (text.auto === 'realm' && (activeMapStyle.current.realmEdgeInk || isOnWhitePaper())) return 'kingdom';
  if (text.auto) return null;
  if (text.col === GENERATED_SEA_COLOR) return 'water';
  if (text.col === GENERATED_KINGDOM_COLOR && text.font === 'titre') return 'kingdom';
  return null;
}

/** Ce que désigne le nom d'un lieu du monde, ou null pour une ville (qui garde l'encre du style). */
export function placeNameKind(place: MapItem, kind: string): NameKind | null {
  if (kind !== 'world') return null;
  if (LANDMARK_PLACES.includes(place.t)) return 'landmark';
  return null;
}

/**
 * Couleur de ce type de nom : celle choisie pour la carte, sinon celle du style, écrite en clair (`light`)
 * ou en foncé ; null si ni la carte ni le style n'en ont.
 */
export function styleNameColor(nameKind: NameKind | null, light: boolean): string | null {
  if (!nameKind) return null;
  const chosenColor = appState.currentMap?.lay?.nameColors?.[nameKind];
  if (chosenColor) return chosenColor;
  // une couleur devenue grise sur le papier blanc se lirait mal
  if (isOnWhitePaper()) return light ? '#ffffff' : BLACK_INK;
  const palette = activeMapStyle.current.nameColors;
  if (!palette) return null;
  return light ? palette[nameKind].light : palette[nameKind].dark;
}
