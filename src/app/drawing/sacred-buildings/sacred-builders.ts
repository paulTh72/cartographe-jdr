/**
 * sacred-builders
 * De petites fonctions pour écrire les modèles d'églises et de temples, morceau par morceau (voir sacred-parts).
 */
import { TAU } from '../../core/constants.js';
import {
  type RoofPart,
  roof as houseRoof,
  type RoundPart,
  type SmallPart,
  type YardPart,
} from '../city-houses/house-parts.js';
import type { Point } from '../city-houses/house-pen.js';
import type {
  Covering,
  Placed,
  Raised,
  CoveredRoofPart,
  ApsePart,
  SpirePart,
  DomePart,
  BlockPart,
  PlatformPart,
  RoundPlatformPart,
  StairsPart,
  ButtressesPart,
  FlyingButtressPart,
  ColumnsPart,
  HullRoofPart,
  PoolPart,
  StandingStonePart,
  OrnamentPart,
  BorrowedPart,
} from './sacred-parts.js';

/** Un quart de tour : une aile tournée vers le bas. */
export const QUARTER_TURN = Math.PI / 2;

/** Longueur d'ombre des morceaux ordinaires. */
const ROOF_RISE = 3;
const APSE_RISE = 2.4;
const COLUMN_RISE = 2.4;
const PLATFORM_RISE = 1.5;
const DOME_RISE = 4;
const DECK_RISE = 1.2;

export const roof = (
  x: number,
  y: number,
  width: number,
  height: number,
  covering: Covering,
  look: Partial<Pick<RoofPart, 'angle' | 'start' | 'end' | 'gableStyle'> & Raised> = {},
): CoveredRoofPart => ({ rise: ROOF_RISE, ...houseRoof(x, y, width, height, look), ...look, covering });

/** Un bras de transept : part du bord de la nef (large de `naveHeight`) et finit à `reach` de l'axe ; `side` -1 : en haut. */
export const transeptArm = (
  x: number,
  side: 1 | -1,
  naveHeight: number,
  reach: number,
  width: number,
  covering: Covering,
  gableStyle?: RoofPart['gableStyle'],
): CoveredRoofPart => {
  const length = reach - naveHeight / 2;
  return roof(x, side * (naveHeight / 2 + length / 2), length, width, covering, {
    angle: side * QUARTER_TURN,
    start: 'valley',
    gableStyle,
  });
};

/** Les deux bras d'un transept. */
export const transept = (
  x: number,
  naveHeight: number,
  reach: number,
  width: number,
  covering: Covering,
  gableStyle?: RoofPart['gableStyle'],
): CoveredRoofPart[] =>
  ([1, -1] as const).map((side) => transeptArm(x, side, naveHeight, reach, width, covering, gableStyle));

export const apse = (
  x: number,
  y: number,
  radius: number,
  facets: number,
  covering: Covering,
  angle = 0,
): ApsePart => ({ kind: 'apse', x, y, radius, facets, covering, angle, rise: APSE_RISE });

export const spire = (
  x: number,
  y: number,
  radius: number,
  sides: number,
  covering: Covering,
  look: Partial<Pick<SpirePart, 'rise' | 'tip' | 'crossSize'>> = {},
): SpirePart => ({ kind: 'spire', x, y, radius, sides, covering, rise: ROOF_RISE, tip: 5, crossSize: 0, ...look });

export const dome = (
  x: number,
  y: number,
  radius: number,
  color: string,
  look: Partial<Omit<DomePart, 'kind' | 'color' | 'radius' | keyof Placed>> = {},
): DomePart => ({
  kind: 'dome',
  x,
  y,
  radius,
  color,
  drum: 1,
  ribs: 8,
  rise: DOME_RISE,
  crossSize: 0,
  hasGoldRibs: false,
  ...look,
});

export const block = (
  x: number,
  y: number,
  width: number,
  height: number,
  look: Partial<Pick<BlockPart, 'rise' | 'border' | 'merlonStep'>> = {},
): BlockPart => ({ kind: 'block', x, y, width, height, rise: ROOF_RISE, border: 0, merlonStep: 0, ...look });

/** Soubassement de toute la place réservée au temple. */
export const templePlatform = (steps = 3, stepWidth = 1): PlatformPart => ({
  kind: 'platform',
  x: 0,
  y: 0,
  width: 46,
  height: 32,
  steps,
  stepWidth,
  rise: PLATFORM_RISE,
});

export const roundPlatform = (
  x: number,
  y: number,
  radius: number,
  steps: number,
  look: Partial<Pick<RoundPlatformPart, 'rise' | 'sides'>> = {},
): RoundPlatformPart => ({ kind: 'roundPlatform', x, y, radius, steps, rise: PLATFORM_RISE, sides: 0, ...look });

/** Des marches qui descendent vers l'entrée, à gauche. */
export const entranceStairs = (x: number, length: number, width: number, hasRamps = true): StairsPart => ({
  kind: 'stairs',
  x,
  y: 0,
  width: length,
  height: width,
  angle: Math.PI,
  hasRamps,
  rise: 1,
});

export const buttresses = (points: Point[], width = 1.7, length = 2.6): ButtressesPart => ({
  kind: 'buttresses',
  points,
  width,
  length,
  rise: 2,
});

/** Les mêmes points en bas et en haut du bâtiment. */
export const onBothSides = (xs: number[], y: number): Point[] =>
  xs.flatMap((x): Point[] => [
    [x, y],
    [x, -y],
  ]);

export const flyingButtresses = (xs: number[], innerY: number, outerY: number): FlyingButtressPart[] =>
  onBothSides(xs, 1).map(([x, side]) => ({
    kind: 'flyingButtress',
    x,
    innerY: side * innerY,
    outerY: side * outerY,
    rise: 0,
  }));

export const columns = (points: Point[], radius: number, isWooden = false): ColumnsPart => ({
  kind: 'columns',
  points,
  radius,
  isWooden,
  rise: COLUMN_RISE,
});

/** Points d'une colonnade en rectangle : `acrossCount` et `downCount` intervalles par côté. */
export function colonnade(width: number, height: number, acrossCount: number, downCount: number, centerX = 0): Point[] {
  const acrossXs = Array.from({ length: acrossCount + 1 }, (_, i) => centerX - width / 2 + (width * i) / acrossCount),
    downYs = Array.from({ length: downCount - 1 }, (_, i) => -height / 2 + (height * (i + 1)) / downCount);
  return [
    ...onBothSides(acrossXs, height / 2),
    ...downYs.flatMap((y): Point[] => [
      [centerX - width / 2, y],
      [centerX + width / 2, y],
    ]),
  ];
}

export const hullRoof = (x: number, y: number, width: number, height: number, color: string): HullRoofPart => ({
  kind: 'hullRoof',
  x,
  y,
  width,
  height,
  color,
  rise: 3.6,
});

export const pool = (x: number, y: number, width: number, height: number, isRound = false): PoolPart => ({
  kind: 'pool',
  x,
  y,
  width,
  height,
  isRound,
  rise: 0,
});

export const standingStone = (
  x: number,
  y: number,
  width: number,
  height: number,
  angle: number,
  rise = 4,
): StandingStonePart => ({ kind: 'standingStone', x, y, width, height, angle, rise });

/** Des pierres levées en ovale, chacune face au centre. */
export const stoneCircle = (count: number, radiusX: number, radiusY: number): StandingStonePart[] =>
  Array.from({ length: count }, (_, i) => {
    const angle = ((i + 0.5) / count) * TAU;
    return standingStone(Math.cos(angle) * radiusX, Math.sin(angle) * radiusY, 4.6, 2.8, angle + QUARTER_TURN);
  });

/** Longueur d'ombre de chaque ornement ; ceux à 0 portent une petite ombre dessinée avec eux. */
const ORNAMENT_RISE: Record<OrnamentPart['kind'], number> = {
  cross: 0,
  brazier: 1.4,
  bell: 0,
  statue: 2.6,
  dragonHead: 0,
  totem: 5,
};

const ornament = (kind: OrnamentPart['kind'], x: number, y: number, size: number, angle = 0): OrnamentPart => ({
  kind,
  x,
  y,
  size,
  angle,
  rise: ORNAMENT_RISE[kind],
});

export const cross = (x: number, y: number, size: number) => ornament('cross', x, y, size);
export const brazier = (x: number, y: number, radius: number) => ornament('brazier', x, y, radius);
export const bell = (x: number, y: number, radius = 1.3) => ornament('bell', x, y, radius);
/** Une statue dorée, tournée vers l'entrée. */
export const statue = (x: number, y: number) => ornament('statue', x, y, 2.5, Math.PI);
export const dragonHead = (x: number, y: number, angle: number) => ornament('dragonHead', x, y, 1, angle);
/** Des poteaux sculptés, tournés vers l'entrée. */
export const totems = (points: Point[]): OrnamentPart[] =>
  points.map(([x, y]) => ornament('totem', x, y, 1.3, Math.PI));

/** Prend un morceau du dessin des maisons ; seule une terrasse porte une ombre plus longue que la sienne. */
export const borrowed = (part: YardPart | RoundPart | SmallPart): BorrowedPart => ({
  ...part,
  rise: part.kind === 'deck' ? DECK_RISE : 0,
});
