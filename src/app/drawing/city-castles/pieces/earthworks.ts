/**
 * earthworks
 * Ce qui porte ou entoure un château : douves pleines d'eau, motte de terre et piton rocheux.
 */
import type { HousePen, Point } from '../../city-houses/house-pen.js';
import { boundsOf, insetPolygon, pointBetween, wobblyOutline } from '../castle-geometry.js';
import { type CastleScene, shiftHex } from '../castle-scene.js';

/** Largeur de la berge autour des douves. */
const BANK_WIDTH = 1.1;
/** Écart entre deux rangs de vaguelettes. */
const RIPPLE_ROW = 1.9;
/** Ombre d'une motte ou d'un rocher sur le sol. */
const MOUND_SHADOW = 2;

/** Aspect d'un relief : un rocher a un bord plus cassé et des hachures plus fortes qu'une motte de terre. */
interface MoundLook {
  edgeWobble: number;
  outlineShare: number;
  hatchesPerPoint: number;
  hatchWidth: number;
}
const EARTH_MOUND: MoundLook = { edgeWobble: 0.5, outlineShare: 0.6, hatchesPerPoint: 2, hatchWidth: 0.28 };
const ROCK: MoundLook = { edgeWobble: 1.5, outlineShare: 0.95, hatchesPerPoint: 3, hatchWidth: 0.38 };
/** Une arête de rocher tous les tant de points du bord. */
const RIDGE_EVERY = 4;

/** Ajoute des douves : l'eau remplit tout le contour, l'enceinte se pose par-dessus. */
export function addMoat(scene: CastleScene, outline: Point[]) {
  const { pen, look } = scene,
    random = (from: number, to: number) => pen.random(from, to);
  scene.onGround(() => {
    const water = wobblyOutline(outline, 0.45, random),
      bank = wobblyOutline(insetPolygon(outline, -BANK_WIDTH), 0.6, random);
    pen.fill(bank, shiftHex(look.earth, -0.12));
    pen.fill(water, look.water);
    scene.shadeInsideRim(water, 1.6, pen.shade(0.16));
    scene.shadeInsideRim(water, 0.8, pen.shade(0.14));
    pen.inside(water, () => drawRipples(pen, water));
    scene.thinOutline(water, 0.6);
    bank.forEach((from, i) => {
      if (pen.chance(0.6)) pen.stroke(from, bank[(i + 1) % bank.length], 0.24, pen.ink(0.55), 0.05, 0.5);
    });
  });
}

/** Vaguelettes en rangs, les unes claires, les autres à l'encre. */
function drawRipples(pen: HousePen, water: Point[]) {
  const { left, top, right, bottom } = boundsOf(water);
  for (let y = top + 1.4; y < bottom; y += RIPPLE_ROW)
    for (let x = left + pen.random(0, 5); x < right; x += pen.random(4, 8)) {
      const end: Point = [x + pen.random(1.2, 3), y + pen.random(-0.15, 0.15)];
      pen.stroke([x, y], end, 0.26, pen.chance(0.45) ? 'rgba(255,253,240,.6)' : pen.ink(0.42), 0.18);
    }
}

/** Ajoute une motte de terre, ou un piton rocheux, dont la pente est large de `slopeWidth`. */
export function addMound(scene: CastleScene, outline: Point[], slopeWidth: number, isRocky: boolean) {
  const { pen, look } = scene,
    mound = isRocky ? ROCK : EARTH_MOUND,
    tone = isRocky ? look.rock : look.grass,
    random = (from: number, to: number) => pen.random(from, to),
    center: Point = [
      outline.reduce((sum, [x]) => sum + x, 0) / outline.length,
      outline.reduce((sum, [, y]) => sum + y, 0) / outline.length,
    ];
  scene.onGround(() => {
    const edge = wobblyOutline(outline, mound.edgeWobble, random);
    pen.castShadow(edge, MOUND_SHADOW);
    pen.fill(edge, tone);
    shadeSlope(pen, edge, center);
    pen.fill(wobblyOutline(insetPolygon(outline, slopeWidth), 0.6, random), shiftHex(tone, 0.13));
    edge.forEach((point, i) => {
      hatchSlope(pen, point, center, slopeWidth, mound);
      if (isRocky && i % RIDGE_EVERY === 0)
        pen.stroke(point, towards(point, center, slopeWidth), 0.6, pen.ink(0.75), 0.14);
    });
    scene.thinOutline(edge, mound.outlineShare);
  });
}

/** Le point à `distance` de `from`, vers `center`. */
const towards = (from: Point, center: Point, distance: number): Point =>
  pointBetween(from, center, distance / Math.hypot(center[0] - from[0], center[1] - from[1]));

/** Pente claire du côté de la lumière, sombre à l'opposé. */
function shadeSlope(pen: HousePen, edge: Point[], center: Point) {
  edge.forEach((from, i) => {
    const shadow = pen.shadowOf(from[0] - center[0], from[1] - center[1]),
      tone = shadow > 0.5 ? pen.shade((shadow - 0.5) * 0.5) : `rgba(255,250,228,${(0.5 - shadow) * 0.4})`;
    pen.fill([from, edge[(i + 1) % edge.length], center], tone);
  });
}

/** Quelques hachures qui descendent la pente en un point du bord, plus nombreuses à l'ombre. */
function hatchSlope(pen: HousePen, point: Point, center: Point, slopeWidth: number, mound: MoundLook) {
  const [acrossX, acrossY] = [center[1] - point[1], point[0] - center[0]],
    distance = Math.hypot(acrossX, acrossY),
    shadow = pen.shadowOf(point[0] - center[0], point[1] - center[1]);
  for (let hatch = 0; hatch < mound.hatchesPerPoint; hatch++) {
    if (!pen.chance(0.45 + 0.5 * shadow)) continue;
    const offset = pen.random(-0.6, 0.6) / distance,
      start: Point = [point[0] + acrossX * offset, point[1] + acrossY * offset],
      low = pen.random(0.3, 1.4),
      high = low + slopeWidth * pen.random(0.35, 0.75);
    pen.stroke(
      towards(start, center, high),
      towards(start, center, low),
      mound.hatchWidth,
      pen.ink(0.4 + 0.4 * shadow),
      0.12,
    );
  }
}
