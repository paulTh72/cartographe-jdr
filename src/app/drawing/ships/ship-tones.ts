/**
 * ship-tones
 * Couleurs et manière de peindre les navires selon le style de la carte : lavis pour l'aquarelle, touches de
 * peinture pour l'atlas, encre hachurée sur parchemin pour le pirate et l'encre, gris pour la brigandine.
 * Chaque navire est décrit avec ses couleurs naturelles ; `shipColor` les traduit dans la palette du style.
 */
import type { MapStyle } from '../../models/style.model.js';

/** Rouge, vert et bleu, de 0 à 255. */
export type Rgb = number[];

/** Façon de peindre : lavis, gris, encre ou peinture. */
type PaintMode = 'wash' | 'mono' | 'ink' | 'paint';

/** Réglages de dessin des navires pour un style de carte. */
export interface ShipStyle {
  mode: PaintMode;
  ink: string;
  /** Épaisseur du contour ; les autres traits la suivent en partie. */
  outlineWidth: number;
  /** Part des hachures dessinées (0 : aucune) et leur opacité. */
  hatchDensity: number;
  hatchAlpha: number;
  /** Lavis d'ombre et force de l'ombre et de la lumière. */
  shade: Rgb;
  shadeAlpha: number;
  glowAlpha: number;
  foam: string;
  /** Eau assombrie sous la coque. */
  water: string;
  /** À l'encre : ton des matières les plus sombres et des plus claires, et ton de départ des matières noires. */
  inkRange?: { dark: Rgb; light: Rgb; gain: number; deep: Rgb };
}

/** Matières communes à plusieurs navires, dans leurs couleurs naturelles. */
export const SHIP_MATERIALS = {
  wood: '#9c6b42',
  darkWood: '#6f4a30',
  lightWood: '#c0935c',
  sail: '#efe4c8',
  gold: '#d9a83c',
  red: '#b3402f',
  blue: '#3d6a94',
  iron: '#5a5552',
};

const WATERCOLOR_SHIPS: ShipStyle = {
  mode: 'wash',
  ink: '#3a2a22',
  outlineWidth: 0.8,
  hatchDensity: 0.28,
  hatchAlpha: 0.5,
  shade: [58, 36, 52],
  shadeAlpha: 0.3,
  glowAlpha: 0.2,
  foam: '#f4faf8',
  water: '#4f7f93',
};

const PAINTED_SHIPS: ShipStyle = {
  mode: 'paint',
  ink: '#2c1a1c',
  outlineWidth: 0.55,
  hatchDensity: 0,
  hatchAlpha: 0,
  shade: [40, 14, 48],
  shadeAlpha: 0.36,
  glowAlpha: 0.3,
  foam: '#e4fbf6',
  water: '#1d6b80',
};

const GREY_SHIPS: ShipStyle = {
  mode: 'mono',
  ink: '#222222',
  outlineWidth: 1.05,
  hatchDensity: 0.5,
  hatchAlpha: 0.62,
  shade: [30, 30, 30],
  shadeAlpha: 0.27,
  glowAlpha: 0.12,
  foam: '#ffffff',
  water: '#a9a9a7',
};

const BLACK_INK_SHIPS: ShipStyle = {
  mode: 'ink',
  ink: '#1e1610',
  outlineWidth: 0.95,
  hatchDensity: 0.8,
  hatchAlpha: 0.78,
  shade: [60, 48, 36],
  shadeAlpha: 0.15,
  glowAlpha: 0.1,
  foam: '#f3eedd',
  water: '#a3a595',
  inkRange: { dark: [150, 132, 108], light: [250, 244, 226], gain: 1.2, deep: [168, 152, 128] },
};

const PIRATE_SHIPS: ShipStyle = {
  mode: 'ink',
  ink: '#352416',
  outlineWidth: 0.95,
  hatchDensity: 0.62,
  hatchAlpha: 0.7,
  shade: [96, 62, 30],
  shadeAlpha: 0.3,
  glowAlpha: 0.22,
  foam: '#f7edcf',
  water: '#b39a68',
  inkRange: { dark: [150, 112, 66], light: [250, 240, 212], gain: 1.12, deep: [168, 130, 82] },
};

/** Sous cette clarté (0 à 1), une matière reste sombre à l'encre et en gris : voile noire, sabord. */
const DEEP_TONE_BELOW = 0.32;
/** Part d'encre dans une matière tout à fait noire. */
const DEEP_TONE_INK = 0.75;
/** Gris de la brigandine : le plus sombre, l'étendue jusqu'au plus clair, et le départ des matières noires. */
const GREY_RANGE = { darkest: 88, span: 164, gain: 1.05, deep: [128, 128, 126] };
/** Couleurs avivées sur l'atlas peint. */
const PAINT_SATURATION = 1.22;
/** Aquarelle : un peu de papier dans chaque couleur. */
const WASH_PAPER = { color: [236, 226, 206], amount: 0.1 };

/** Les réglages des navires pour un style de carte. */
export function shipStyleFor(style: MapStyle): ShipStyle {
  if (style.mono) return GREY_SHIPS;
  if (style.icon === 'ink') return style.id === 'pirate' ? PIRATE_SHIPS : BLACK_INK_SHIPS;
  return style.icon === 'paint' ? PAINTED_SHIPS : WATERCOLOR_SHIPS;
}

/** Rouge, vert, bleu d'une couleur « #rrggbb », ou d'un ton déjà nuancé par `cssColor`. */
export function rgbOf(color: string): Rgb {
  if (color.startsWith('rgba(')) return color.slice(5).split(',', 3).map(Number);
  return [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
}

/** Couleur CSS, avec son opacité. */
export function cssColor(color: Rgb, alpha = 1): string {
  return `rgba(${color.map((channel) => Math.round(Math.max(0, Math.min(255, channel))))},${alpha})`;
}

/** Mélange de deux couleurs : `amount` à 0 donne la première, à 1 la seconde. */
export function mixColors(from: Rgb, to: Rgb, amount: number): Rgb {
  return from.map((channel, i) => channel + (to[i] - channel) * amount);
}

/** Une couleur naturelle, traduite dans la palette du style. */
export function shipColor(style: ShipStyle, hexColor: string): Rgb {
  const color = rgbOf(hexColor),
    lightness = (color[0] * 0.3 + color[1] * 0.59 + color[2] * 0.11) / 255;
  if (style.mode === 'wash') return mixColors(color, WASH_PAPER.color, WASH_PAPER.amount);
  if (style.mode === 'paint') {
    const grey = lightness * 255;
    return color.map((channel) => grey + (channel - grey) * PAINT_SATURATION);
  }
  const range = style.inkRange;
  if (lightness < DEEP_TONE_BELOW) {
    const inkShare = (1 - lightness / DEEP_TONE_BELOW) * DEEP_TONE_INK;
    return mixColors(range ? range.deep : GREY_RANGE.deep, rgbOf(style.ink), inkShare);
  }
  if (range) return mixColors(range.dark, range.light, Math.min(1, lightness * range.gain));
  const grey = GREY_RANGE.darkest + GREY_RANGE.span * Math.min(1, lightness * GREY_RANGE.gain);
  return [grey, grey, grey - 2];
}
