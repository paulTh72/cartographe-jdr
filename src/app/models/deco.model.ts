/**
 * deco.model
 * Les décors que l'on pose un par un ou que l'on sème au pinceau : leurs noms et leurs familles.
 * Les clés sont enregistrées dans les cartes : elles ne changent jamais.
 */
export const DECORATIONS = {
  arbre: { n: 'Chêne' },
  sapin: { n: 'Pin' },
  bouleau: { n: 'Bouleau' },
  peuplier: { n: 'Peuplier' },
  feuillu: { n: 'Arbre de jungle' },
  palmier: { n: 'Palmier' },
  fougere: { n: 'Fougère géante' },
  acacia: { n: 'Acacia' },
  baobab: { n: 'Baobab' },
  arbremort: { n: 'Arbre mort' },
  buisson: { n: 'Buisson' },
  fleurs: { n: 'Fleurs' },
  herbes: { n: 'Hautes herbes' },
  roseaux: { n: 'Roseaux' },
  cactus: { n: 'Cactus' },
  souche: { n: 'Souche, bois mort' },
  rocher: { n: 'Rochers' },
  cairn: { n: 'Pierres levées' },
  dune: { n: 'Dunes' },
  ossements: { n: 'Ossements' },
  corail: { n: 'Coraux' },
};

/** Clé d'un décor, telle qu'enregistrée dans les cartes. */
export type DecorationType = keyof typeof DECORATIONS;

/** Un décor posé : type, x et y du pied, taille, et un nombre entre 0 et 1 qui fixe son modèle et son sens. */
export type PlacedDecoration = [type: DecorationType, x: number, y: number, size: number, look: number];

/** Manière de poser : un seul décor sous le doigt, ou plusieurs au hasard dans le pinceau. */
export type DecorationPlacing = 'single' | 'brush';

/** Les décors du panneau, par famille. */
export const DECORATION_FAMILIES: [title: string, types: DecorationType[]][] = [
  [
    'Arbres',
    ['arbre', 'sapin', 'bouleau', 'peuplier', 'feuillu', 'palmier', 'fougere', 'acacia', 'baobab', 'arbremort'],
  ],
  ['Plantes', ['buisson', 'fleurs', 'herbes', 'roseaux', 'cactus', 'souche']],
  ['Pierres et curiosités', ['rocher', 'cairn', 'dune', 'ossements', 'corail']],
];

/** Les arbres et buissons : une rivière tracée par-dessus les retire de son lit. */
export const WOODY_DECORATIONS: ReadonlySet<string> = new Set([...DECORATION_FAMILIES[0][1], 'buisson', 'souche']);
