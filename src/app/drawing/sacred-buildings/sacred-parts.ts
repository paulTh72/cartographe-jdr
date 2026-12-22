/**
 * sacred-parts
 * Les morceaux dont une église ou un temple vu du dessus est fait (sacred-builders les écrit dans les modèles). Repère : centre du bâtiment, x de l'entrée (à gauche) vers le chœur, y vers le bas ; unités du plan de ville.
 */
import type { RoofTexture } from '../city-houses/house-looks.js';
import type { RoofPart, RoundPart, SmallPart, YardPart } from '../city-houses/house-parts.js';
import type { Point } from '../city-houses/house-pen.js';

/** La matière d'un toit et sa couleur. */
export interface Covering {
  texture: RoofTexture;
  color: string;
}

export interface Placed {
  x: number;
  y: number;
}
interface Sized extends Placed {
  width: number;
  height: number;
}
/** Ce qui monte au-dessus de ce qui l'entoure : `rise` est la longueur de son ombre portée. */
export interface Raised {
  rise: number;
}

/** Un toit à deux pans, comme ceux des maisons, avec sa propre matière. */
export type CoveredRoofPart = RoofPart & Raised & { covering: Covering };

/** Le chœur ou une chapelle : un demi-cône à pans, tourné vers `angle`. */
export interface ApsePart extends Placed, Raised {
  kind: 'apse';
  radius: number;
  facets: number;
  angle: number;
  covering: Covering;
}

/** Un toit pointu à pans ; `tip` allonge son ombre en pointe, `crossSize` à 0 : une simple boule au sommet. */
export interface SpirePart extends Placed, Raised {
  kind: 'spire';
  radius: number;
  sides: number;
  tip: number;
  crossSize: number;
  covering: Covering;
}

/** Une coupole à côtes sur son tambour de pierre. */
export interface DomePart extends Placed, Raised {
  kind: 'dome';
  radius: number;
  drum: number;
  ribs: number;
  color: string;
  crossSize: number;
  hasGoldRibs: boolean;
}

/** Un massif de pierre : base de clocher ou gradin ; `border` : largeur du parapet, `merlonStep` : écart des créneaux. */
export interface BlockPart extends Sized, Raised {
  kind: 'block';
  border: number;
  merlonStep: number;
}

/** Le soubassement d'un temple : des marches tout autour d'un sol dallé, rectangulaire. */
export interface PlatformPart extends Sized, Raised {
  kind: 'platform';
  steps: number;
  stepWidth: number;
}

/** Une terrasse ronde (`sides` à 0) ou à pans, avec ses marches. */
export interface RoundPlatformPart extends Placed, Raised {
  kind: 'roundPlatform';
  radius: number;
  steps: number;
  sides: number;
}

/** Une volée de marches qui descend vers `angle`. */
export interface StairsPart extends Sized, Raised {
  kind: 'stairs';
  angle: number;
  hasRamps: boolean;
}

/** Des contreforts, posés à cheval sur le bas des murs. */
export interface ButtressesPart extends Raised {
  kind: 'buttresses';
  points: Point[];
  width: number;
  length: number;
}

/** Un arc-boutant, de la haute nef à son contrefort. */
export interface FlyingButtressPart extends Raised {
  kind: 'flyingButtress';
  x: number;
  innerY: number;
  outerY: number;
}

export interface ColumnsPart extends Raised {
  kind: 'columns';
  points: Point[];
  radius: number;
  /** Poteaux de bois, sans dalle carrée dessous. */
  isWooden: boolean;
}

/** Une coque de navire retournée en guise de toit. */
export interface HullRoofPart extends Sized, Raised {
  kind: 'hullRoof';
  color: string;
}

export interface PoolPart extends Sized, Raised {
  kind: 'pool';
  isRound: boolean;
}

/** Une pierre levée ou couchée. */
export interface StandingStonePart extends Sized, Raised {
  kind: 'standingStone';
  angle: number;
}

/** Petits ornements ; `size` : le rayon, ou la longueur des bras d'une croix. */
export interface OrnamentPart extends Placed, Raised {
  kind: 'cross' | 'brazier' | 'bell' | 'statue' | 'dragonHead' | 'totem';
  size: number;
  angle: number;
}

/** Ce qui vient du dessin des maisons : terrasse, voile, tonneau, buisson, caisse, planche de réparation. */
export type BorrowedPart = (YardPart | RoundPart | SmallPart) & Raised;

export type SacredPart =
  | CoveredRoofPart
  | ApsePart
  | SpirePart
  | DomePart
  | BlockPart
  | PlatformPart
  | RoundPlatformPart
  | StairsPart
  | ButtressesPart
  | FlyingButtressPart
  | ColumnsPart
  | HullRoofPart
  | PoolPart
  | StandingStonePart
  | OrnamentPart
  | BorrowedPart;

/** Les modèles (A, B, C) de l'église et du temple d'un style. */
export interface SacredModels {
  eglise: SacredPart[][];
  temple: SacredPart[][];
}
