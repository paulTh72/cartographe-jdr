/**
 * style.model
 * Styles de rendu d'une carte : couleurs du terrain, manière de peindre
 * les icônes, côtes, royaumes, étiquettes et tracés.
 * Le style choisi est enregistré dans la carte (`MapData.style`).
 */

/**
 * Manière de peindre chaque forme des icônes et du décor :
 *  - wash  : aquarelle (lavis, bord mouillé, trait d'encre léger) ;
 *  - ink   : encre sur parchemin (aplat sépia clair, trait noir net) ;
 *  - cel   : jeu de stratégie (couleurs vives, aplat, contour épais) ;
 *  - paint : atlas peint (modelé ombre / lumière, contour fin).
 */
import type { InkMountainShape } from '../drawing/ink-mountains.js';
import { BOLD_NAME_COLORS, SUBTLE_NAME_COLORS, type NameColorPalette } from './name-colors.model.js';

export type IconMode = 'wash' | 'ink' | 'cel' | 'paint';

export interface MapStyle {
  id: string;
  name: string;
  desc: string;
  icon: IconMode;
  /** Couleurs de terrain du monde, par lettre (remplacent celles du catalogue). */
  world: Record<string, string>;
  /** Couleurs des cases de ville, par lettre. */
  city: Record<string, string>;
  /** Trait de côte : liseré clair, trait, et lignes d'eau parallèles (style des vieilles cartes). */
  coast: { halo: [string, number]; line: [string, number]; ripples?: { n: number; col: string; gap: number } };
  /** Opacité du lavis des royaumes (intérieur, bordure) sur 255. */
  realm: [number, number];
  /** Force de l'ombrage du relief (0 à 1). */
  shade: number;
  /**
   * Étiquettes des lieux et polices des noms, écrites « poids {s}px famille » ({s} : la taille) :
   * `place` pour les lieux, `cap` pour les capitales, `title` pour les titres (royaumes),
   * `script` pour les écritures à la plume (mers, fleuves, forêts, montagnes).
   */
  label: {
    place: string;
    cap: string;
    title: string;
    script: string;
    col: string;
    halo: string;
    haloW: number;
    plate?: { fill: string; stroke: string };
  };
  /** Couleur des noms selon ce qu'ils désignent (mer, forêt, montagnes…) ; sans elle, les noms gardent leur couleur. */
  nameColors?: NameColorPalette;
  /** Teintes d'aperçu pour le sélecteur. */
  swatch: string[];
  /** Couleur des routes et trajets maritimes (sinon : selon le mode d'icône). */
  accent?: string;
  /** Fanion aux couleurs du royaume sur les villes et forteresses. */
  flags?: boolean;
  /** Bords assombris / brûlés de la carte. */
  vignette?: { col: string; size: number };
  /** Carte entièrement en niveaux de gris (écran et exports). */
  mono?: boolean;
  /** Villes marquées d'une étoile noire au lieu d'une icône. */
  stars?: boolean;
  /** Villes marquées d'un point noir cerclé de blanc (cartes peintes). */
  dots?: boolean;
  /**
   * Prairies en dégradé : de la couleur sèche (ocre) à la couleur verdoyante,
   * plus verte près de l'eau et des forêts, avec de grandes nappes irrégulières.
   */
  meadow?: { dry: string; mid: string; lush: string };
  /** Montagnes aux formes naturelles des styles à l'encre (sinon : montagnes en triangle). */
  mountains?: InkMountainShape;
  /** Décor de terrain propre au style. */
  decor?: 'brigandine' | 'dnd';
  /** Textes posés à la main en blanc cerné de noir. */
  textLight?: boolean;
  /** Frontières en pointillés blancs. */
  dottedBorders?: boolean;
  /** Cartouche en ruban, navires en mer, grain de papier. */
  ribbon?: boolean;
  ships?: boolean;
  grain?: boolean;
}

export const STYLES: Record<string, MapStyle> = {
  aquarelle: {
    id: 'aquarelle',
    name: 'Aquarelle',
    desc: 'Le style d’origine : lavis doux, encre légère.',
    icon: 'wash',
    world: { m: '#c6b793' },
    city: {},
    coast: { halo: ['rgba(255,255,255,.28)', 3.2], line: ['#3b4c50', 1.2] },
    realm: [50, 140],
    shade: 0.7,
    label: {
      place: 'italic {s}px "IM Fell English", serif',
      cap: '700 {s}px Cinzel, serif',
      title: '600 {s}px Cinzel, serif',
      script: 'italic {s}px "IM Fell English", serif',
      col: '#3a2c22',
      halo: 'rgba(250,244,230,.9)',
      haloW: 3.2,
    },
    nameColors: BOLD_NAME_COLORS,
    swatch: ['#5c8da6', '#b3cc84', '#8aaa6c', '#b6aa91'],
  },
  brigandine: {
    id: 'brigandine',
    name: 'Brigandine',
    desc: 'Carte de campagne en noir et blanc : terres grises peintes, mers blanches, villes en étoiles, frontières en pointillés, noms en capitales blanches.',
    icon: 'paint',
    world: {
      o: '#f4f4f2',
      e: '#f2f2f0',
      x: '#e9e9e7',
      z: '#dededc',
      l: '#ededeb',
      r: '#e6e6e4',
      g: '#f0f0ee',
      i: '#f2f2f0',
      b: '#b4b4b0',
      p: '#a3a3a0',
      c: '#a8a8a4',
      s: '#adadaa',
      u: '#b0b0ad',
      f: '#8e8e8b',
      t: '#8a8a87',
      j: '#7f7f7c',
      h: '#999996',
      m: '#858582',
      a: '#c9c9c6',
      v: '#6a6a68',
      k: '#a2a29f',
      d: '#bcbcb8',
      n: '#d8d8d5',
      w: '#93938f',
    },
    city: { g: '#a8a8a4', d: '#b2b2ae', c: '#bdbdb9', q: '#cfcfcb', e: '#f2f2f0', s: '#c4c4c0', f: '#b0b0ac', k: '#9c9c98', r: '#a6a6a2' },
    coast: { halo: ['#ffffff', 6], line: ['#2a2a2a', 1.4], ripples: { n: 1, col: 'rgba(110,110,110,.75)', gap: 4.2 } },
    realm: [0, 40],
    shade: 1,
    label: {
      place: '700 {s}px "Spectral SC", serif',
      cap: '700 {s}px "Spectral SC", serif',
      title: '700 {s}px "Spectral SC", serif',
      script: 'italic {s}px "IM Fell English", serif',
      col: '#ffffff',
      halo: 'rgba(24,24,24,.92)',
      haloW: 3.4,
    },
    nameColors: SUBTLE_NAME_COLORS,
    swatch: ['#f4f4f2', '#a3a3a0', '#2a2a2a', '#ffffff'],
    mono: true,
    stars: true,
    decor: 'brigandine',
    textLight: true,
    dottedBorders: true,
    ribbon: true,
    ships: true,
    grain: true,
  },
  dnd_encre: {
    id: 'dnd_encre',
    name: 'DnD · encre',
    desc: 'Carte de manuel du joueur : encre noire sur parchemin, montagnes hachurées, lignes d’eau.',
    icon: 'ink',
    world: {
      o: '#cfd2c4',
      e: '#d8d8c6',
      x: '#c4c9bc',
      z: '#b8bfb3',
      l: '#d3d6c8',
      r: '#cdd4c6',
      g: '#eeeadc',
      i: '#dcdfd2',
      b: '#efe3c2',
      p: '#ece0bf',
      c: '#e8dab4',
      s: '#ecdcb2',
      u: '#e4dcc0',
      f: '#dfd6b2',
      t: '#dcd5b6',
      j: '#d9d2ac',
      h: '#e6d8b2',
      m: '#e2d3ae',
      a: '#f0ebdc',
      v: '#cbbfa4',
      k: '#e6cfa8',
      d: '#f0e0b6',
      n: '#f3efe2',
      w: '#dcd8bc',
    },
    city: {
      g: '#ebdfbd',
      d: '#e2d2ae',
      c: '#ddd2bc',
      q: '#ece3cc',
      e: '#cfd2c4',
      s: '#efe3c2',
      f: '#e6d6ac',
      k: '#e2d9b4',
      r: '#d6cdb8',
    },
    coast: {
      halo: ['rgba(255,250,235,.4)', 2.4],
      line: ['#241a12', 1.3],
      ripples: { n: 4, col: 'rgba(36,26,18,.32)', gap: 4.2 },
    },
    realm: [26, 90],
    shade: 0.3,
    label: {
      place: 'italic {s}px "Playfair Display", serif',
      cap: '700 {s}px "Playfair Display SC", serif',
      title: '700 {s}px "Playfair Display SC", serif',
      script: 'italic {s}px "Playfair Display", serif',
      col: '#1e150e',
      halo: 'rgba(244,234,208,.92)',
      haloW: 3,
    },
    nameColors: SUBTLE_NAME_COLORS,
    swatch: ['#cfd2c4', '#ece0bf', '#241a12', '#e2d3ae'],
    mountains: 'engraving',
  },
  dnd_atlas: {
    id: 'dnd_atlas',
    name: 'DnD · peint',
    desc: 'Carte de campagne peinte : plaines ocre, montagnes brun-rouge serrées, forêts touffues, mers turquoise, villes en points, noms blancs cernés.',
    icon: 'paint',
    world: {
      o: '#2f8e9e',
      e: '#6cc6c6',
      x: '#21738a',
      z: '#185a74',
      l: '#4fb0bc',
      r: '#5ec0be',
      g: '#e8f2f2',
      i: '#8fcbd0',
      b: '#e6cf8e',
      p: '#dcb45a',
      c: '#d9b866',
      s: '#dcb664',
      u: '#b9b07a',
      f: '#8aa54a',
      t: '#6f8a50',
      j: '#5f9a3e',
      h: '#cfa458',
      m: '#9c5a38',
      a: '#d8d2c8',
      v: '#6a4a3e',
      k: '#c8794a',
      d: '#e4c47a',
      n: '#eef0ee',
      w: '#8f9a5a',
    },
    city: { g: '#c9b25e', e: '#4fb0bc', k: '#8aa54a', f: '#d9b866', s: '#e6cf8e', d: '#c9a26a' },
    coast: { halo: ['rgba(190,245,235,.7)', 9], line: ['#1f5f6a', 1.2] },
    realm: [34, 120],
    shade: 0.3,
    label: {
      place: '700 {s}px Almendra, serif',
      cap: '{s}px "Almendra SC", serif',
      title: '{s}px "Almendra SC", serif',
      script: 'italic {s}px Almendra, serif',
      col: '#fffaf0',
      halo: 'rgba(52,34,20,.9)',
      haloW: 3.4,
    },
    nameColors: BOLD_NAME_COLORS,
    swatch: ['#2f8e9e', '#d6b25e', '#a86a42', '#8aa54a'],
    dots: true,
    decor: 'dnd',
    meadow: { dry: '#dcb45a', mid: '#bdb85a', lush: '#86a94a' },
    textLight: true,
  },
};

STYLES.pirate = {
  id: 'pirate',
  name: 'Carte de pirate',
  desc: 'Vieux parchemin jauni aux bords brûlés, encre brune, routes et trajets en pointillés rouges.',
  icon: 'ink',
  world: {
    o: '#c9bb8a',
    e: '#d6c795',
    x: '#bdae7e',
    z: '#b0a172',
    l: '#cfc28f',
    r: '#cbbd88',
    g: '#e6dcb8',
    i: '#d8cb9c',
    b: '#e8d49a',
    p: '#e2cf96',
    c: '#dcc68a',
    s: '#e1c98a',
    u: '#d9cc9c',
    f: '#d2c088',
    t: '#d0c08e',
    j: '#cdb981',
    h: '#dcc48a',
    m: '#d6bf8a',
    a: '#e6dcbc',
    v: '#bca37a',
    k: '#dcb682',
    d: '#e8d092',
    n: '#ebe2c4',
    w: '#cfc290',
  },
  city: { g: '#e0cd94', d: '#d8c08a', c: '#d4c49c', q: '#e4d6ae', e: '#c9bb8a', s: '#e8d49a', f: '#dcc68a', k: '#d6c48c', r: '#cbbd9a' },
  coast: { halo: ['rgba(250,238,200,.35)', 2.4], line: ['#3a2414', 1.4], ripples: { n: 3, col: 'rgba(58,36,20,.3)', gap: 4.6 } },
  realm: [24, 90],
  shade: 0.35,
  label: {
    place: 'italic {s}px Fondamento, serif',
    cap: '{s}px "Pirata One", serif',
    title: '{s}px "Pirata One", serif',
    script: 'italic {s}px Fondamento, serif',
    col: '#3a2414',
    halo: 'rgba(240,224,180,.85)',
    haloW: 3,
  },
  nameColors: SUBTLE_NAME_COLORS,
  swatch: ['#c9bb8a', '#e2cf96', '#3a2414', '#a8322a'],
  accent: '#a8322a',
  vignette: { col: 'rgba(92,52,18,', size: 0.16 },
  mountains: 'jaggedCrests',
};

export const STYLE_IDS = ['aquarelle', 'brigandine', 'dnd_encre', 'dnd_atlas', 'pirate'];
