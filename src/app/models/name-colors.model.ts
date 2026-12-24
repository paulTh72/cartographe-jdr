/**
 * name-colors.model
 * Couleur des noms selon ce qu'ils désignent : mers et fleuves, forêts, montagnes, royaume, lieux d'intérêt.
 * Chaque style choisit sa palette (`MapStyle.nameColors`) : franche ou discrète.
 * Les noms de villes gardent l'encre du style, ceux des royaumes peints la couleur de leur royaume.
 */

/** Ce que désigne un nom écrit sur la carte. Valeur enregistrée dans les cartes (`MapItem.nameKind`) : ne pas renommer. */
export type NameKind = 'water' | 'forest' | 'relief' | 'kingdom' | 'landmark';

/** Teinte d'un type de nom : `dark` quand le style l'écrit en foncé, `light` quand il l'écrit en clair sur un contour foncé. */
export interface NameColor {
  dark: string;
  light: string;
}

/** Palette de noms d'un style : une teinte par type de nom. */
export type NameColorPalette = Record<NameKind, NameColor>;

/** Couleurs franches, comme sur les atlas : bleu de l'eau, vert des forêts, rouge du royaume. */
export const BOLD_NAME_COLORS: NameColorPalette = {
  water: { dark: '#13509e', light: '#9ccaff' },
  forest: { dark: '#1c6a26', light: '#a6e39a' },
  relief: { dark: '#7a4614', light: '#f0c98a' },
  kingdom: { dark: '#a3191a', light: '#ff9e8e' },
  landmark: { dark: '#9a3a10', light: '#ffb27a' },
};

/** Nuances discrètes, proches de l'encre : le type se devine sans casser l'unité de la carte. */
export const SUBTLE_NAME_COLORS: NameColorPalette = {
  water: { dark: '#2f4a5f', light: '#cfdeeb' },
  forest: { dark: '#3d4d31', light: '#d4e2c4' },
  relief: { dark: '#5e4631', light: '#eadcc0' },
  kingdom: { dark: '#5a2a22', light: '#efd0c6' },
  landmark: { dark: '#4f3b2c', light: '#ecd9c4' },
};

/** Une seule encre brune, à peine nuancée : sur une carte de pirate, le rouge est réservé aux trajets. */
export const BROWN_INK_NAME_COLORS: NameColorPalette = {
  water: { dark: '#3a2414', light: '#f0dba6' },
  forest: { dark: '#44301a', light: '#ecd9a8' },
  relief: { dark: '#4c3018', light: '#ecd9a8' },
  kingdom: { dark: '#3a2414', light: '#f0dba6' },
  landmark: { dark: '#54361c', light: '#ecd9a8' },
};

/**
 * Couleurs que les générateurs donnaient aux noms avant les palettes. Un nom généré qui les a encore
 * n'a pas été recoloré à la main : il prend la couleur du style, même dans une carte enregistrée avant.
 */
export const GENERATED_SEA_COLOR = '#284f7a';
export const GENERATED_RIVER_COLOR = '#2f5f7a';
export const GENERATED_KINGDOM_COLOR = '#5a2a22';
export const GENERATED_RANGE_COLOR = '#4a3c30';
