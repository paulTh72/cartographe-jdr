/**
 * countryside-tones
 * Couleurs des petits lieux de la campagne (fermes, moulins, tours de guet, gués) selon le style de la carte :
 * aquarelle, atlas peint, encre brune du pirate, encre noire des autres encres, noir et blanc de la brigandine.
 * Chaque matière a trois tons : clair (rehaut, côté éclairé), moyen (aplat) et foncé (côté à l'ombre).
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { MapStyle } from '../../models/style.model.js';

/** Trois tons d'une matière : clair, moyen, foncé. */
export type MaterialTones = [string, string, string];

/** Manière de peindre les petits lieux : lavis, peinture pleine, encre sur parchemin, gris. */
export type CountrysidePaintMode = 'wash' | 'atlas' | 'ink' | 'mono';

/** Tout ce qu'il faut pour peindre un petit lieu dans le style courant. */
export interface CountrysideTones {
  mode: CountrysidePaintMode;
  wall: MaterialTones;
  thatch: MaterialTones;
  tile: MaterialTones;
  wood: MaterialTones;
  stone: MaterialTones;
  wheat: MaterialTones;
  meadow: MaterialTones;
  water: MaterialTones;
  /** Poutres, jambes, perches et piquets dessinés d'un seul trait. */
  beam: string;
  /** Contour à la plume, hachures, ouvertures (portes, fenêtres). */
  ink: string;
  hatch: string;
  opening: string;
  /** Ombre portée au sol, flamme du feu de guet. */
  groundShadow: string;
  flame: MaterialTones;
}

/** Aquarelle : chaume doré, tuiles rousses, murs crème, lavis transparents. */
const WASH_TONES: CountrysideTones = {
  mode: 'wash',
  wall: ['#f6ead0', '#e6d2ad', '#b89c74'],
  thatch: ['#e9cd85', '#cfa75e', '#94713a'],
  tile: ['#d98a6a', '#b4513a', '#7c3424'],
  wood: ['#b98d66', '#8f6644', '#5c3f28'],
  stone: ['#e4dccb', '#c2b49a', '#8c7d66'],
  wheat: ['#ecd998', '#d6bb6a', '#a88b45'],
  meadow: ['#c4d494', '#9db571', '#6f8b4c'],
  water: ['#eaf4f6', '#a9cbd6', '#6f9cad'],
  beam: '#5c3f28',
  ink: '#4a3524',
  hatch: 'rgba(74,53,36,.55)',
  opening: '#3d2f26',
  groundShadow: 'rgba(40,48,28,.22)',
  flame: ['#fff0b0', '#f2b13c', '#c8582a'],
};

/** Atlas peint : les mêmes matières, plus franches et plus couvrantes. */
const ATLAS_TONES: CountrysideTones = {
  ...WASH_TONES,
  mode: 'atlas',
  wall: ['#f8ecd2', '#e2c99c', '#a88a5e'],
  thatch: ['#f0d27a', '#d4a548', '#8c6526'],
  tile: ['#e07a52', '#b8462c', '#76281a'],
  meadow: ['#bcd47a', '#8fb653', '#5e8434'],
  ink: '#3a2a1c',
};

/** Encre brune sur parchemin du pirate : aplats de parchemin, l'ombre se fait aux hachures. */
const PIRATE_TONES: CountrysideTones = {
  mode: 'ink',
  wall: ['#f6ecd0', '#eadbb4', '#cdb68a'],
  thatch: ['#efe0b8', '#dcc796', '#b9a271'],
  tile: ['#ecdcb6', '#d6c08e', '#b49c6a'],
  wood: ['#e4d2a6', '#cdb487', '#a88f62'],
  stone: ['#f0e4c4', '#ddcca2', '#bba67a'],
  wheat: ['#efe2bc', '#e0cd9c', '#c4ad7c'],
  meadow: ['#ece0bc', '#dccb9e', '#bfaa7c'],
  water: ['#f4ead0', '#dccdaa', '#b49e74'],
  beam: '#4a2e18',
  ink: '#3a2414',
  hatch: 'rgba(58,36,20,.62)',
  opening: '#3a2414',
  groundShadow: 'rgba(90,60,25,.16)',
  flame: ['#f6ecd0', '#d9b878', '#8a5a2a'],
};

/** Encre noire des autres cartes à l'encre. */
const BLACK_INK_TONES: CountrysideTones = {
  ...PIRATE_TONES,
  wall: ['#f6eedc', '#ebe0c6', '#cfc1a0'],
  thatch: ['#f1e6cc', '#e2d4b2', '#c4b38e'],
  tile: ['#efe3c8', '#dccdaa', '#bba984'],
  beam: '#2e2218',
  ink: '#241a12',
  hatch: 'rgba(36,26,18,.58)',
  opening: '#241a12',
  groundShadow: 'rgba(60,45,30,.14)',
};

/** Noir et blanc de la brigandine : gris francs, contours nets. */
const MONO_TONES: CountrysideTones = {
  mode: 'mono',
  wall: ['#f2f2f0', '#d8d8d5', '#a4a4a0'],
  thatch: ['#dcdcd8', '#bdbdb8', '#8a8a86'],
  tile: ['#c8c8c4', '#a2a29e', '#70706c'],
  wood: ['#bdbdb9', '#999995', '#6a6a66'],
  stone: ['#e2e2df', '#c2c2be', '#8e8e8a'],
  wheat: ['#e4e4e0', '#cacac6', '#a0a09c'],
  meadow: ['#dadad6', '#bcbcb8', '#929290'],
  water: ['#f4f4f4', '#cfcfcf', '#9a9a9a'],
  beam: '#3a3a3a',
  ink: '#262626',
  hatch: 'rgba(38,38,38,.55)',
  opening: '#262626',
  groundShadow: 'rgba(30,30,30,.18)',
  flame: ['#ffffff', '#cfcfcf', '#7a7a7a'],
};

/** Les tons des petits lieux pour un style de carte. */
export function countrysideTonesFor(style: MapStyle): CountrysideTones {
  if (style.mono) return MONO_TONES;
  if (style.icon === 'ink') return style.id === 'pirate' ? PIRATE_TONES : BLACK_INK_TONES;
  if (style.icon === 'wash') return WASH_TONES;
  return ATLAS_TONES;
}

/** Les tons des petits lieux dans le style courant. */
export function countrysideTonesForCurrentStyle(): CountrysideTones {
  return countrysideTonesFor(activeMapStyle.current);
}
