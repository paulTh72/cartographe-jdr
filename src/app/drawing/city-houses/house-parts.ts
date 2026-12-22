/**
 * house-parts
 * Les morceaux dont une maison vue du dessus est faite, et de petites fonctions pour les écrire dans les modèles.
 * Repère : centre de la maison, x le long de la façade, y vers le bas ; unités du plan de ville.
 */

/** Bout d'un toit : pignon droit, croupe entière ou petite, ou noue (l'aile entre dans le toit voisin). */
export type RoofEnd = 'gable' | 'hip' | 'halfHip' | 'valley';

interface Placed {
  x: number;
  y: number;
}
interface Sized extends Placed {
  width: number;
  height: number;
}

/** Un toit à deux pans, faîte dans le sens de sa largeur, tourné de `angle`. */
export interface RoofPart extends Sized {
  kind: 'roof';
  angle: number;
  start: RoofEnd;
  end: RoofEnd;
  /** Rang du ton dans ceux du toit. */
  tone: number;
  /** Pignons à redents (Brigandine) ou poutres croisées au bout du faîte (DnD encre). */
  gableStyle?: 'stepped' | 'crossedBeams';
  /** Lucarne : un petit toit posé sur un autre, dessiné sans ses rangs de tuiles. */
  isDormer?: boolean;
}

export interface ChimneyPart extends Sized {
  kind: 'chimney';
  flues: number;
}

/** Tour à toit pointu ; `sides` à 0 : ronde. */
export interface TowerPart extends Placed {
  kind: 'tower';
  radius: number;
  sides: number;
  tone: number;
}

/** Appentis : un seul pan, qui descend vers le bas. */
export interface LeanToPart extends Sized {
  kind: 'leanTo';
  tone: number;
}

/** Au sol ou contre un mur : pavage, potager, terrasse de planches, voile tendue. */
export interface YardPart extends Sized {
  kind: 'paving' | 'garden' | 'deck' | 'awning';
  /** Terrasse : planches posées dans le sens de la largeur. */
  hasLongPlanks?: boolean;
}

export interface RoundPart extends Placed {
  kind: 'bush' | 'barrel';
  radius: number;
}

/** Caisse, planche de réparation clouée sur un toit de bois, échelle ou marches. */
export interface SmallPart extends Sized {
  kind: 'crate' | 'patch' | 'ladder' | 'steps';
  angle: number;
}

export type HousePart = RoofPart | ChimneyPart | TowerPart | LeanToPart | YardPart | RoundPart | SmallPart;

/** Les trois modèles (A, B, C) de chaque type de maison. */
export type HouseModels = Record<string, HousePart[][]>;

/** Dimensions d'une lucarne : le long de sa pente, puis sa largeur de face. */
const DORMER = { width: 3.2, height: 2.9 };

/** Un toit ; sans réglage, deux pignons droits et le premier ton. */
export const roof = (
  x: number,
  y: number,
  width: number,
  height: number,
  look: Partial<Omit<RoofPart, 'kind' | keyof Sized>> = {},
): RoofPart => ({ kind: 'roof', x, y, width, height, angle: 0, start: 'gable', end: 'gable', tone: 0, ...look });

/** Une aile vers le bas de `length`, large de `height`, qui entre dans le toit d'au-dessus. */
export const wing = (
  x: number,
  y: number,
  length: number,
  height: number,
  look: Partial<Omit<RoofPart, 'kind' | keyof Sized>> = {},
): RoofPart => roof(x, y, length, height, { angle: Math.PI / 2, start: 'valley', ...look });

/** Des lucarnes alignées, tournées vers le bas, ou vers le haut si `facesUp`. */
export const dormers = (xs: number[], y: number, size: Partial<typeof DORMER> = {}, facesUp = false): RoofPart[] =>
  xs.map((x) =>
    wing(x, y, size.width ?? DORMER.width, size.height ?? DORMER.height, {
      angle: facesUp ? -Math.PI / 2 : Math.PI / 2,
      tone: 1,
      isDormer: true,
    }),
  );

export const chimney = (x: number, y: number, width = 2, height = 2, flues = 1): ChimneyPart => ({
  kind: 'chimney',
  x,
  y,
  width,
  height,
  flues,
});

export const tower = (x: number, y: number, radius: number, tone = 1, sides = 0): TowerPart => ({
  kind: 'tower',
  x,
  y,
  radius,
  tone,
  sides,
});

export const leanTo = (x: number, y: number, width: number, height: number, tone = 1): LeanToPart => ({
  kind: 'leanTo',
  x,
  y,
  width,
  height,
  tone,
});

export const yard = (kind: YardPart['kind'], x: number, y: number, width: number, height: number): YardPart => ({
  kind,
  x,
  y,
  width,
  height,
});

/** Terrasse sur le côté d'une maison : ses planches vont d'un bout à l'autre de sa largeur. */
export const sideDeck = (x: number, y: number, width: number, height: number): YardPart => ({
  ...yard('deck', x, y, width, height),
  hasLongPlanks: true,
});

export const bush = (x: number, y: number, radius = 1.7): RoundPart => ({ kind: 'bush', x, y, radius });
export const barrel = (x: number, y: number, radius = 1.15): RoundPart => ({ kind: 'barrel', x, y, radius });

export const crate = (x: number, y: number, side = 2.1, angle = 0.2): SmallPart => ({
  kind: 'crate',
  x,
  y,
  width: side,
  height: side,
  angle,
});

export const patch = (x: number, y: number, width = 4, angle = 0.1): SmallPart => ({
  kind: 'patch',
  x,
  y,
  width,
  height: 3,
  angle,
});

export const ladder = (x: number, y: number, height: number): SmallPart => ({
  kind: 'ladder',
  x,
  y,
  width: 1.6,
  height,
  angle: 0.1,
});

export const steps = (x: number, y: number): SmallPart => ({ kind: 'steps', x, y, width: 3.4, height: 2.5, angle: 0 });
