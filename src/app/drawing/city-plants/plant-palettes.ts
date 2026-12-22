/**
 * plant-palettes
 * Les couleurs des arbres et des buissons des plans de ville pour chaque style de carte.
 */
import type { LeafTones } from '../forest/trees/tree-pen.js';

/** Couleurs d'un style. */
export interface PlantPalette {
  ink: string;
  /** Épaisseur du contour d'une touffe de feuilles, en unités du plan. */
  outlineWidth: number;
  shadow: string;
  wood: LeafTones;
  /** Feuillages : l'arbre feuillu et son voisin plus jaune ou plus sombre, l'arbre fruitier, le buisson. */
  broadleaf: LeafTones;
  otherBroadleaf: LeafTones;
  fruitTree: LeafTones;
  bush: LeafTones;
  /** Fruits et fleurs des arbres fruitiers, baies et fleurs des buissons. */
  fruit: LeafTones;
  blossom: LeafTones;
  berry: LeafTones;
  bushFlower: LeafTones;
}

/** Trois tons d'une matière, du clair au foncé. */
export const tones = (light: string, mid: string, dark: string): LeafTones => ({ light, mid, dark });

const WATERCOLOR: PlantPalette = {
  ink: '#3c4a2c',
  outlineWidth: 0.36,
  shadow: 'rgba(60,58,70,.3)',
  wood: tones('#b99a78', '#8d6b4c', '#5c4030'),
  broadleaf: tones('#a5c083', '#76a062', '#4a7549'),
  otherBroadleaf: tones('#a4c68a', '#6b9f64', '#3f7352'),
  fruitTree: tones('#b3cb80', '#8bb05e', '#5c8546'),
  bush: tones('#a6bf74', '#789a52', '#4f7340'),
  fruit: tones('#e58a6a', '#c9503f', '#8f2f2c'),
  blossom: tones('#fdeef0', '#f0bccb', '#c9788f'),
  berry: tones('#e58a6a', '#b9443c', '#7f2a2c'),
  bushFlower: tones('#e6dcf6', '#a994d6', '#64509a'),
};

const BRIGANDINE: PlantPalette = {
  ink: '#1c1c1c',
  outlineWidth: 0.5,
  shadow: 'rgba(25,25,25,.34)',
  wood: tones('#d4d4d0', '#93938f', '#4c4c4a'),
  broadleaf: tones('#c4c4c0', '#9a9a96', '#6a6a67'),
  otherBroadleaf: tones('#b2b2ae', '#888884', '#5c5c5a'),
  fruitTree: tones('#d2d2ce', '#adada9', '#7c7c78'),
  bush: tones('#bcbcb8', '#91918d', '#62625f'),
  fruit: tones('#ffffff', '#f2f2ee', '#a5a5a2'),
  blossom: tones('#ffffff', '#f4f4f0', '#8a8a87'),
  berry: tones('#777777', '#3a3a3a', '#1c1c1c'),
  bushFlower: tones('#ffffff', '#f2f2ee', '#a5a5a2'),
};

const BLACK_INK: PlantPalette = {
  ink: '#1e1610',
  outlineWidth: 0.46,
  shadow: 'rgba(60,46,32,.3)',
  wood: tones('#d9c49c', '#b59a72', '#6e573a'),
  broadleaf: tones('#f1e8c8', '#d9cfa4', '#aba37a'),
  otherBroadleaf: tones('#efe2c0', '#d4c598', '#a89870'),
  fruitTree: tones('#f3e9c8', '#dfd2a4', '#b5a87a'),
  bush: tones('#ebe2bc', '#cbc394', '#9c9569'),
  fruit: tones('#e9b489', '#cf8a5c', '#8f5836'),
  blossom: tones('#fffaf0', '#f8ecd4', '#a58a66'),
  berry: tones('#a06a48', '#7c4a30', '#4a2a1a'),
  bushFlower: tones('#fffaf0', '#f8ecd4', '#a58a66'),
};

const PAINTED: PlantPalette = {
  ink: '#1d3a30',
  outlineWidth: 0.3,
  shadow: 'rgba(40,22,48,.36)',
  wood: tones('#c08a58', '#8f5b36', '#54301f'),
  broadleaf: tones('#a5c552', '#5f9440', '#2c6238'),
  otherBroadleaf: tones('#8fbd58', '#478446', '#235440'),
  fruitTree: tones('#b0cc58', '#6fa342', '#37703a'),
  bush: tones('#9cc454', '#5b9240', '#2d633a'),
  fruit: tones('#ffd06a', '#f39a2c', '#b85a1c'),
  blossom: tones('#ffe6f2', '#f79cc4', '#b8518a'),
  berry: tones('#ff9a7a', '#d8322f', '#8a1a2a'),
  bushFlower: tones('#ffd9f0', '#e46fb0', '#8f2c78'),
};

const PIRATE: PlantPalette = {
  ink: '#352416',
  outlineWidth: 0.42,
  shadow: 'rgba(80,52,24,.33)',
  wood: tones('#cfa873', '#a27a4a', '#5f4022'),
  broadleaf: tones('#dfcb8e', '#bfa564', '#8b6d3b'),
  otherBroadleaf: tones('#d6c284', '#b0985a', '#7d6235'),
  fruitTree: tones('#e3cf93', '#c6ab69', '#937442'),
  bush: tones('#d8c587', '#b39c5c', '#816838'),
  fruit: tones('#d99a5a', '#b86a35', '#7c4020'),
  blossom: tones('#f8ecc8', '#eed9a4', '#a07a44'),
  berry: tones('#b06a3c', '#8a4a26', '#552a14'),
  bushFlower: tones('#f8ecc8', '#eed9a4', '#a07a44'),
};

/** Couleurs de chaque style, par identifiant de style. */
export const PLANT_PALETTES = {
  aquarelle: WATERCOLOR,
  brigandine: BRIGANDINE,
  dnd_encre: BLACK_INK,
  dnd_atlas: PAINTED,
  pirate: PIRATE,
};

/** Un style de carte qui a ses propres plantes. */
export type PlantStyle = keyof typeof PLANT_PALETTES;
