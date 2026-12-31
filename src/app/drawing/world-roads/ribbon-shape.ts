/**
 * ribbon-shape
 * Les formes du ruban d'une route ou d'un sentier, calculées une fois et gardées tant que le tracé ne change pas :
 * la carte se redessine sans cesse pendant les gestes.
 * 1. le contour, un peu plus large que la terre, d'épaisseur irrégulière ;
 * 2. la terre ;
 * 3. de longues touches d'ombre du côté droit ou du dessous, et de lumière de l'autre côté.
 */
import { TAU } from '../../core/constants.js';
import type { MapPath } from '../../models/map.model.js';
import type { RoadType } from '../road-marks.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { pointBeside, type RoadSample, sampleRoad } from './road-course.js';

/** Mesures d'un ruban, pour une épaisseur 1. */
interface RibbonSize {
  inkHalfWidth: number;
  earthHalfWidth: number;
  /** De combien le bord du contour s'écarte d'une ligne régulière. */
  unevenness: number;
  /** Distance au milieu et épaisseur des touches d'ombre, puis de lumière. */
  shadeDistance: number;
  shadeWidth: number;
  lightDistance: number;
  lightWidth: number;
}

export const RIBBON_SIZES: Record<RoadType, RibbonSize> = {
  route: {
    inkHalfWidth: 1.6,
    earthHalfWidth: 1.22,
    unevenness: 0.13,
    shadeDistance: 0.8,
    shadeWidth: 0.55,
    lightDistance: 0.45,
    lightWidth: 0.6,
  },
  chemin: {
    inkHalfWidth: 1,
    earthHalfWidth: 0.7,
    unevenness: 0.1,
    shadeDistance: 0.45,
    shadeWidth: 0.35,
    lightDistance: 0.25,
    lightWidth: 0.35,
  },
};

/** Longueur d'une touche, et ce que le hasard y ajoute, en points de la route. */
const TOUCH_LENGTH = 6;
const TOUCH_LENGTH_VARIATION = 3;
/** Une touche garde cette part de son épaisseur à ses deux bouts. */
const TOUCH_END_SHARE = 0.25;

export interface RibbonShape {
  ink: Path2D;
  earth: Path2D;
  shade: Path2D;
  light: Path2D;
}

const shapeCache = new WeakMap<MapPath, { signature: string; shape: RibbonShape }>();

/** Les formes d'un tracé, recalculées seulement s'il a changé. */
export function cachedRibbonShape(path: MapPath): RibbonShape {
  const signature = [path.t, path.w, path.pts.join(' ')].join('|'),
    cached = shapeCache.get(path);
  if (cached?.signature === signature) return cached.shape;
  const shape = createRibbonShape(path);
  shapeCache.set(path, { signature, shape });
  return shape;
}

function createRibbonShape({ t: type, w, pts: points }: MapPath): RibbonShape {
  const width = w || 1,
    size = RIBBON_SIZES[type as RoadType],
    samples = sampleRoad(points),
    [startX, startY] = points[0],
    // le tirage ne dépend que du départ : la route se dessine toujours pareil
    random = fixedSequence(Math.round(startX * 31 + startY * 17)),
    shape: RibbonShape = { ink: new Path2D(), earth: new Path2D(), shade: new Path2D(), light: new Path2D() };
  if (!samples.length) return shape;
  addRibbon(shape.ink, samples, size.inkHalfWidth * width, size.unevenness * width, random);
  addRibbon(shape.earth, samples, size.earthHalfWidth * width, 0, random);
  for (
    let start = 0;
    start < samples.length - 3;
    start += TOUCH_LENGTH + Math.floor(random() * TOUCH_LENGTH_VARIATION)
  ) {
    const { normalX, normalY } = samples[start],
      shadedSide = normalX + normalY > 0 ? width : -width,
      nextTouch = () => samples.slice(start, start + TOUCH_LENGTH + 1 + Math.floor(random() * TOUCH_LENGTH_VARIATION));
    addTouch(shape.shade, nextTouch(), shadedSide * size.shadeDistance, size.shadeWidth * width);
    addTouch(shape.light, nextTouch(), -shadedSide * size.lightDistance, size.lightWidth * width);
  }
  return shape;
}

/** Ajoute une bande le long de la route, aux bouts ronds : deux routes qui se suivent se raccordent sans cran. */
function addRibbon(shape: Path2D, samples: RoadSample[], halfWidth: number, unevenness: number, random: () => number) {
  const leftDrift = createDrift(unevenness, random),
    rightDrift = createDrift(unevenness, random),
    left = samples.map((sample, i) => pointBeside(sample, -halfWidth - leftDrift(i))),
    right = samples.map((sample, i) => pointBeside(sample, halfWidth + rightDrift(i)));
  addOutline(shape, [...left, ...right.reverse()]);
  for (const { x, y } of [samples[0], samples[samples.length - 1]]) {
    // dans le sens des bords, sinon le rond creuserait la bande au lieu de s'y ajouter
    shape.moveTo(x + halfWidth, y);
    shape.arc(x, y, halfWidth, 0, TAU);
  }
}

/** Un écart qui varie en douceur le long de la route, autour de zéro. */
function createDrift(amount: number, random: () => number) {
  const slowStart = random() * TAU,
    quickStart = random() * TAU;
  return (i: number) => amount * (Math.sin(i * 0.33 + slowStart) * 0.6 + Math.sin(i * 0.83 + quickStart) * 0.4);
}

/** Ajoute une touche effilée qui suit la route, à `distance` de son milieu. */
function addTouch(shape: Path2D, samples: RoadSample[], distance: number, thickness: number) {
  const halfWidthAt = (i: number) => {
      const swelling = Math.sin((Math.PI * i) / (samples.length - 1));
      return (thickness / 2) * (TOUCH_END_SHARE + (1 - TOUCH_END_SHARE) * swelling);
    },
    left = samples.map((sample, i) => pointBeside(sample, distance - halfWidthAt(i))),
    right = samples.map((sample, i) => pointBeside(sample, distance + halfWidthAt(i)));
  addOutline(shape, [...left, ...right.reverse()]);
}

function addOutline(shape: Path2D, outline: Point[]) {
  outline.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
}
