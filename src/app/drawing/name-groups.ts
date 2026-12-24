/**
 * name-groups
 * Range chaque nom de la carte du monde dans sa famille (models/name-groups.model) et dit s'il est affiché,
 * selon les familles masquées dans la mise en page de la carte. Les textes posés à la main, sans famille,
 * restent toujours affichés ; sur un plan de ville, tous les noms le sont, sauf celui de la ville quand le cartouche
 * de titre le montre déjà.
 */
import { appState } from '../core/state.js';
import { SETTLE } from '../models/asset.model.js';
import { currentMapLayout } from '../models/layout.model.js';
import type { MapItem } from '../models/map.model.js';
import type { NameKind } from '../models/name-colors.model.js';
import type { NameGroup } from '../models/name-groups.model.js';
import { textNameKind } from './name-colors.js';

/** Écriture du nom de la ville sur son plan (valeur enregistrée dans les cartes). */
const TITLE_FONT = 'titre';

/** Famille des noms générés, selon ce qu'ils désignent. */
const GROUP_BY_NAME_KIND: Record<NameKind, NameGroup> = {
  water: 'waters',
  forest: 'forests',
  relief: 'mountains',
  kingdom: 'realms',
  landmark: 'landmarks',
};

/** Famille des textes posés par un générateur, reconnus à leur marque `auto`. */
const GROUP_BY_GENERATOR: Record<string, NameGroup> = {
  rivername: 'rivers',
  range: 'mountains',
  realm: 'realms',
};

/** Famille d'un texte libre, ou null pour un texte posé à la main. Un nom recoloré garde sa famille. */
export function textNameGroup(text: MapItem): NameGroup | null {
  if (typeof text.auto === 'string' && GROUP_BY_GENERATOR[text.auto]) return GROUP_BY_GENERATOR[text.auto];
  const nameKind = text.nameKind ?? textNameKind(text);
  return nameKind ? GROUP_BY_NAME_KIND[nameKind] : null;
}

/** Famille du nom d'un lieu du monde : villes et villages, ou autres lieux. */
export function placeNameGroup(place: MapItem): NameGroup {
  if (SETTLE.includes(place.t)) return 'towns';
  return 'landmarks';
}

/** Famille d'un nom écrit sur la carte ouverte (texte libre ou nom de lieu), ou null s'il n'en a pas. */
export function nameGroupOf(item: MapItem): NameGroup | null {
  if (appState.currentMap.kind !== 'world') return null;
  return item.t === 'text' ? textNameGroup(item) : placeNameGroup(item);
}

/**
 * Vrai pour le nom de la ville écrit sur son plan quand le cartouche le montre déjà : il serait écrit deux fois.
 * Il revient dès qu'on retire le cartouche.
 */
function repeatsCartoucheTitle(item: MapItem): boolean {
  const { cart: hasCartouche, title } = currentMapLayout(),
    { kind, name } = appState.currentMap;
  if (kind !== 'city' || !hasCartouche || item.t !== 'text' || item.font !== TITLE_FONT) return false;
  return !!item.text && item.text.trim().toUpperCase() === (title || name).trim().toUpperCase();
}

/** Vrai si le nom (texte libre ou nom de lieu) est affiché sur la carte ouverte. */
export function isNameShown(item: MapItem): boolean {
  if (repeatsCartoucheTitle(item)) return false;
  const hiddenNames: string[] = currentMapLayout().hiddenNames;
  if (!hiddenNames.length) return true;
  const group = nameGroupOf(item);
  return !group || !hiddenNames.includes(group);
}
