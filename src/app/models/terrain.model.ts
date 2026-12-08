/**
 * terrain.model
 * Catalogue des terrains (monde et ville), quartiers et hauteurs.
 */
import { rgb } from '../core/utils/color.util.js';

export const TW = {
  o: { n: 'Océan', c: '#5c8da6' },
  e: { n: 'Eaux côtières', c: '#88b4c0' },
  x: { n: 'Haute mer (grands fonds)', c: '#4a7894' },
  z: { n: 'Abysses, fosse', c: '#365e7a' },
  l: { n: 'Lac', c: '#7fb3c6' },
  r: { n: 'Récifs', c: '#6aa7b2' },
  g: { n: 'Banquise', c: '#d6e6ee' },
  i: { n: 'Glaces dérivantes', c: '#a3c4d2' },
  b: { n: 'Plage', c: '#e4d3a0' },
  p: { n: 'Prairie', c: '#b3cc84' },
  c: { n: 'Champs cultivés', c: '#cdbf78' },
  s: { n: 'Savane', c: '#d4c57c' },
  u: { n: 'Toundra', c: '#b6c0a6' },
  f: { n: 'Forêt', c: '#8aaa6c' },
  t: { n: 'Taïga', c: '#93a98c' },
  j: { n: 'Jungle', c: '#6f9a5c' },
  h: { n: 'Collines', c: '#c6c088' },
  m: { n: 'Montagnes', c: '#b6aa91' },
  a: { n: 'Pics enneigés', c: '#d8d9d4' },
  v: { n: 'Volcan', c: '#6e5a52' },
  k: { n: 'Canyon, terres rouges', c: '#cf956a' },
  d: { n: 'Désert', c: '#e7cc8e' },
  n: { n: 'Neige', c: '#eef1f1' },
  w: { n: 'Marais', c: '#98ac82' },
};

export const TWG: [string, string[]][] = [
  ['Eaux', ['e', 'o', 'x', 'z', 'l', 'r', 'g', 'i']],
  ['Plaines et cultures', ['p', 'c', 's', 'u', 'b']],
  ['Forêts', ['f', 't', 'j']],
  ['Relief', ['h', 'm', 'a', 'v', 'k']],
  ['Déserts, neiges, marais', ['d', 'n', 'w']],
];

export const TC = {
  g: { n: 'Herbe', c: '#a5c182' },
  d: { n: 'Terre battue', c: '#cbb088' },
  c: { n: 'Pavés', c: '#b8afa1' },
  q: { n: 'Dalles (place)', c: '#d9d0bd' },
  e: { n: 'Eau', c: '#6ea2b6' },
  s: { n: 'Sable', c: '#e6d6a5' },
  f: { n: 'Champs', c: '#d3bf70' },
  k: { n: 'Jardin', c: '#88b56f' },
  r: { n: 'Roche', c: '#a29c90' },
};

export const DIST = {
  0: { n: 'Aucun (effacer)', c: '#55666a' },
  1: { n: 'Noble', c: '#9b6fd0' },
  2: { n: 'Marchand', c: '#e0a53c' },
  3: { n: 'Artisans', c: '#d0674a' },
  4: { n: 'Populaire', c: '#8d7656' },
  5: { n: 'Religieux', c: '#efe39a' },
  6: { n: 'Port', c: '#3f86c0' },
  7: { n: 'Militaire', c: '#b0383a' },
};

/** Terrains d'eau du monde : mer à toutes profondeurs, lacs, récifs, glaces. */
const WATER = new Set(['o', 'e', 'x', 'z', 'l', 'r', 'g', 'i']);

export const isW = (ch) => WATER.has(ch);

/** Profondeur de la mer, des côtes vers le large (voir services/sea.service.ts). */
export const DEPTHS = ['e', 'o', 'x', 'z'];

export const N8 = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
];

export const RGBW: Record<string, any> = {};

for (const k in TW) RGBW[k] = rgb(TW[k].c);

export const HT = { m: 7, a: 10, v: 8, h: 3, k: 2, t: 1, j: 0.6, f: 0.5, u: 0.6, n: 1.5 };
