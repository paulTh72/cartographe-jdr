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
import {
  BOLD_NAME_COLORS,
  BROWN_INK_NAME_COLORS,
  SUBTLE_NAME_COLORS,
  type NameColorPalette,
} from './name-colors.model.js';

export type IconMode = 'wash' | 'ink' | 'cel' | 'paint';

/** Frontière d'un style à une seule encre : points, ou tirets bordés de hachures. */
export interface BorderMark {
  kind: 'dots' | 'hatches';
  color: string;
}

/** Lignes d'eau : nombre (`n`), couleur (`col`) et écart en unités de carte (`gap`). */
export interface Ripples {
  n: number;
  col: string;
  gap: number;
}

/** Trait de côte et ce qui le borde. */
export interface CoastStyle {
  /** Liseré clair, puis trait : couleur et épaisseur. */
  halo: [string, number];
  line: [string, number];
  /** Lignes d'eau parallèles à la côte : nombre, couleur et écart. */
  ripples?: Ripples;
  /** Les mêmes, seulement si la carte les demande (`lay.waterLines`) ; elles remplacent la mer gravée. */
  optionalRipples?: Ripples;
  /** Mer gravée de traits horizontaux près des côtes : leur couleur. */
  engravedSea?: string;
  /** Lavis au bord de la terre : couleur d'une couche, et largeur en unités de carte. */
  landWash?: { color: string; width: number };
}

export interface MapStyle {
  id: string;
  name: string;
  desc: string;
  icon: IconMode;
  /** Couleurs de terrain du monde, par lettre (remplacent celles du catalogue). */
  world: Record<string, string>;
  /** Couleurs des cases de ville, par lettre. */
  city: Record<string, string>;
  coast: CoastStyle;
  /** Opacité du lavis des royaumes (intérieur, bordure) sur 255. */
  realm: [number, number];
  /** Encre du bord de tous les royaumes, au lieu de la couleur de chacun. */
  realmEdgeInk?: string;
  /** Force de l'ombrage du relief (0 à 1). */
  shade: number;
  /** Étiquettes des lieux : couleur, halo et plaque. */
  label: { col: string; halo: string; haloW: number; plate?: { fill: string; stroke: string } };
  /** Écriture des noms par défaut (voir models/lettering.model.ts) ; une carte peut en choisir une autre. */
  lettering: string;
  /** Couleur des noms selon ce qu'ils désignent (mer, forêt, montagnes…) ; sans elle, les noms gardent leur couleur. */
  nameColors?: NameColorPalette;
  /** Teintes d'aperçu pour le sélecteur. */
  swatch: string[];
  /**
   * Eau des rivières : la couleur de l'eau peinte au bord de la mer (lavis et liseré de la côte),
   * pour qu'une rivière se fonde dans la mer ou le lac où elle se jette.
   */
  riverWater: string;
  /** Couleur des routes et trajets maritimes (sinon : selon le mode d'icône). */
  accent?: string;
  /** Bords assombris / brûlés de la carte. */
  vignette?: { col: string; size: number };
  /** Carte entièrement en niveaux de gris (écran et exports). */
  mono?: boolean;
  /** Le style propose l'option « papier blanc » (`lay.whitePaper`) : tout à l'encre noire, sans couleur. */
  offersWhitePaper?: boolean;
  /**
   * Prairies en dégradé : de la couleur sèche (ocre) à la couleur verdoyante,
   * plus verte près de l'eau et des forêts, avec de grandes nappes irrégulières.
   */
  meadow?: { dry: string; mid: string; lush: string };
  /** Décor de terrain propre au style. */
  decor?: 'dnd';
  /** Textes posés à la main en blanc cerné de noir. */
  textLight?: boolean;
  /** Frontières en pointillés blancs. */
  dottedBorders?: boolean;
  /** Frontières à l'encre, tracées d'office entre les royaumes. */
  borderMark?: BorderMark;
  /** Lignes de rhumb en mer, autour de la rose des vents : leur couleur. */
  rhumbLines?: string;
  /** Cartouche en ruban, navires en mer, grain de papier. */
  ribbon?: boolean;
  ships?: boolean;
  grain?: boolean;
  /** Relief peint au lavis par flaques et touches de pinceau, au lieu de l'ombrage flou. */
  paintedWash?: boolean;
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
    riverWater: '#90b5b9',
    realm: [50, 140],
    shade: 0.7,
    label: {
      col: '#3a2c22',
      halo: 'rgba(250,244,230,.9)',
      haloW: 3.2,
    },
    lettering: 'classique',
    nameColors: BOLD_NAME_COLORS,
    swatch: ['#5c8da6', '#b3cc84', '#8aaa6c', '#b6aa91'],
  },
  brigandine: {
    id: 'brigandine',
    name: 'Brigandine',
    desc: 'Carte de campagne en noir et blanc : terres grises peintes, mers blanches, villes fortes en gris, frontières en pointillés, noms en capitales blanches.',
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
      s: '#b6b6b1',
      u: '#b0b0ad',
      f: '#8e8e8b',
      t: '#8a8a87',
      j: '#7f7f7c',
      h: '#929290',
      m: '#858582',
      a: '#c9c9c6',
      v: '#6a6a68',
      k: '#878784',
      d: '#cfcfcb',
      n: '#d8d8d5',
      w: '#8a8a88',
      T: '#777774',
      Y: '#777775',
      M: '#80807e',
    },
    city: {
      g: '#a8a8a4',
      d: '#b2b2ae',
      c: '#bdbdb9',
      q: '#cfcfcb',
      e: '#f2f2f0',
      s: '#c4c4c0',
      f: '#b0b0ac',
      k: '#9c9c98',
      r: '#a6a6a2',
    },
    coast: { halo: ['#ffffff', 6], line: ['#2a2a2a', 1.4], ripples: { n: 1, col: 'rgba(110,110,110,.75)', gap: 4.2 } },
    riverWater: '#f6f6f4',
    realm: [0, 40],
    shade: 1,
    label: {
      col: '#ffffff',
      halo: 'rgba(24,24,24,.92)',
      haloW: 3.4,
    },
    lettering: 'monumentale',
    nameColors: SUBTLE_NAME_COLORS,
    swatch: ['#f4f4f2', '#a3a3a0', '#2a2a2a', '#ffffff'],
    mono: true,
    textLight: true,
    dottedBorders: true,
    ribbon: true,
    ships: true,
    grain: true,
    paintedWash: true,
  },
  dnd_encre: {
    id: 'dnd_encre',
    name: 'DnD · encre',
    desc: 'Carte de manuel du joueur : encre noire sur parchemin, montagnes hachurées, mer gravée. Papier blanc en option.',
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
      s: '#e9d3a0',
      u: '#e4dcc0',
      f: '#dfd6b2',
      t: '#dcd5b6',
      j: '#d9d2ac',
      h: '#ddd0a6',
      m: '#e2d3ae',
      a: '#f0ebdc',
      v: '#c3b699',
      k: '#dfc098',
      d: '#f8e3ae',
      n: '#f3efe2',
      w: '#b6a78c',
      T: '#a6967c',
      Y: '#a6977c',
      M: '#ae9e82',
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
      engravedSea: '#241a12',
      optionalRipples: { n: 4, col: 'rgba(36,26,18,.32)', gap: 4.2 },
    },
    riverWater: '#d0d3c5',
    realm: [26, 90],
    borderMark: { kind: 'hatches', color: '#241a12' },
    offersWhitePaper: true,
    shade: 0.3,
    label: {
      col: '#1e150e',
      halo: 'rgba(244,234,208,.92)',
      haloW: 3,
    },
    lettering: 'gravure',
    nameColors: SUBTLE_NAME_COLORS,
    swatch: ['#cfd2c4', '#ece0bf', '#241a12', '#e2d3ae'],
  },
  dnd_atlas: {
    id: 'dnd_atlas',
    name: 'DnD · peint',
    desc: 'Carte de campagne peinte : plaines ocre, montagnes brun-rouge serrées, forêts touffues, mers turquoise, cités blanches ou d’Orient, noms blancs cernés.',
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
      s: '#d4a64c',
      u: '#b9b07a',
      f: '#8aa54a',
      t: '#6f9070',
      j: '#5f9a3e',
      h: '#b39a4e',
      m: '#9c5a38',
      a: '#d8d2c8',
      v: '#6a4a3e',
      k: '#c46c40',
      d: '#efd384',
      n: '#eef0ee',
      w: '#727537',
      T: '#6a4e2e',
      Y: '#525c30',
      M: '#6e5e39',
    },
    city: { g: '#c9b25e', e: '#4fb0bc', k: '#8aa54a', f: '#d9b866', s: '#e6cf8e', d: '#c9a26a' },
    coast: { halo: ['rgba(190,245,235,.7)', 9], line: ['#1f5f6a', 1.2] },
    riverWater: '#94d7d0',
    realm: [34, 120],
    shade: 0.3,
    label: {
      col: '#fffaf0',
      halo: 'rgba(52,34,20,.9)',
      haloW: 3.4,
    },
    lettering: 'legende',
    nameColors: BOLD_NAME_COLORS,
    swatch: ['#2f8e9e', '#d6b25e', '#a86a42', '#8aa54a'],
    decor: 'dnd',
    meadow: { dry: '#d8b15c', mid: '#b7ad62', lush: '#8a9f56' },
    textLight: true,
  },
};

STYLES.pirate = {
  id: 'pirate',
  name: 'Carte de pirate',
  desc: 'Portulan sur vieux parchemin aux bords brûlés : encre brune, lignes de rhumb, routes et trajets en pointillés rouges.',
  icon: 'ink',
  world: {
    o: '#dcc488',
    e: '#e2cb90',
    x: '#d5bb7e',
    z: '#cdb275',
    l: '#d9c186',
    r: '#d6bd82',
    g: '#e6dcb8',
    i: '#d8cb9c',
    b: '#e8d49a',
    p: '#e2cf96',
    c: '#dcc68a',
    s: '#d8b86e',
    u: '#d9cc9c',
    f: '#d2c088',
    t: '#d0c08e',
    j: '#cdb981',
    h: '#d2ba7e',
    m: '#d6bf8a',
    a: '#e6dcbc',
    v: '#b4996e',
    k: '#d3a26c',
    d: '#f3d282',
    n: '#ebe2c4',
    w: '#bd9d68',
    T: '#af8d59',
    Y: '#af8d59',
    M: '#b7935e',
  },
  city: {
    g: '#e0cd94',
    d: '#d8c08a',
    c: '#d4c49c',
    q: '#e4d6ae',
    e: '#c9bb8a',
    s: '#e8d49a',
    f: '#dcc68a',
    k: '#d6c48c',
    r: '#cbbd9a',
  },
  coast: {
    halo: ['rgba(250,238,200,.35)', 2.4],
    line: ['#3a2414', 1.4],
    optionalRipples: { n: 3, col: 'rgba(58,36,20,.3)', gap: 4.6 },
    landWash: { color: 'rgba(112,64,24,.075)', width: 11 },
  },
  riverWater: '#d3b87a',
  realm: [0, 150],
  realmEdgeInk: '#70401a',
  borderMark: { kind: 'dots', color: '#3a2414' },
  rhumbLines: 'rgba(70,40,18,.62)',
  shade: 0.35,
  label: {
    col: '#3a2414',
    halo: 'rgba(240,224,180,.85)',
    haloW: 3,
  },
  lettering: 'plume',
  nameColors: BROWN_INK_NAME_COLORS,
  swatch: ['#dcc488', '#e2cf96', '#3a2414', '#a8322a'],
  accent: '#a8322a',
  vignette: { col: 'rgba(92,52,18,', size: 0.16 },
};

export const STYLE_IDS = ['aquarelle', 'brigandine', 'dnd_encre', 'dnd_atlas', 'pirate'];
