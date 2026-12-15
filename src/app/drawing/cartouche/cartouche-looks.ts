/**
 * cartouche-looks
 * Habillage du cartouche de titre et de l'échelle pour chaque style de carte :
 * papier et encres (les mêmes que la légende), forme du cadre et forme de l'échelle.
 * Les polices viennent de l'écriture des noms de la carte (voir models/lettering.model.ts).
 */

/** Forme du cadre du cartouche. */
export type CartoucheFrame = 'scroll' | 'engraved' | 'plaque' | 'tornScroll' | 'ribbon';

/** Forme de l'échelle graduée. */
export type ScaleBarShape = 'washed' | 'checker' | 'engraved' | 'painted' | 'ruler';

/** Habillage du cartouche et de l'échelle pour un style de carte. */
export interface CartoucheLook {
  paper: string;
  /** Ton plus sombre du papier : ombre des rouleaux, creux du cadre. */
  paperShade: string;
  /** Ton plus clair du papier : rehauts. */
  paperLight: string;
  ink: string;
  /** Couleur du titre. */
  titleInk: string;
  /** Couleur des segments pleins de l'échelle. */
  barInk: string;
  frame: CartoucheFrame;
  scaleBar: ScaleBarShape;
}

/** Habillage de chaque style ; un style absent de la table prend celui de l'aquarelle. */
const CARTOUCHE_LOOKS: Record<string, CartoucheLook> = {
  aquarelle: {
    paper: '#f3e7c8',
    paperShade: '#cdb68a',
    paperLight: '#fbf5e4',
    ink: '#3a2c22',
    titleInk: '#3a2c22',
    barInk: '#7a5a3c',
    frame: 'scroll',
    scaleBar: 'washed',
  },
  brigandine: {
    paper: '#f4f4f2',
    paperShade: '#8c8c88',
    paperLight: '#ffffff',
    ink: '#161616',
    titleInk: '#161616',
    barInk: '#161616',
    frame: 'ribbon',
    scaleBar: 'checker',
  },
  dnd_encre: {
    paper: '#ece0bf',
    paperShade: '#b9a77c',
    paperLight: '#f6eed6',
    ink: '#1e150e',
    titleInk: '#1e150e',
    barInk: '#1e150e',
    frame: 'engraved',
    scaleBar: 'engraved',
  },
  dnd_atlas: {
    paper: '#efdcae',
    paperShade: '#c9a86a',
    paperLight: '#fbefcf',
    ink: '#3b2516',
    titleInk: '#3b2516',
    barInk: '#5a3820',
    frame: 'plaque',
    scaleBar: 'painted',
  },
  pirate: {
    paper: '#ead7a4',
    paperShade: '#b08a52',
    paperLight: '#f5e8c2',
    ink: '#3a2414',
    titleInk: '#a8322a',
    barInk: '#3a2414',
    frame: 'tornScroll',
    scaleBar: 'ruler',
  },
};

/** Habillage du cartouche et de l'échelle pour le style `styleId`. */
export function cartoucheLookFor(styleId: string | undefined): CartoucheLook {
  return CARTOUCHE_LOOKS[styleId || 'aquarelle'] || CARTOUCHE_LOOKS.aquarelle;
}
