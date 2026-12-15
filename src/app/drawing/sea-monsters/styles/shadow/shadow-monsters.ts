/**
 * shadow-monsters
 * Le serpent, la pieuvre et la baleine du style « ombre sous l'eau ». Pour chacun : l'ombre du corps vue de dessus,
 * les reflets de la surface par-dessus, puis ce qui crève l'eau (bosses du dos, bras recourbé, évent et souffle)
 * avec ses rides, et le sillage. Tête vers la droite, ligne d'eau au milieu du dessin.
 */
import { Point, fillClosedCurve, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { penLine } from '../../engraving-brush.js';
import { bodyOutline, fillDisc, offsetPoint, smoothCenterline } from '../style-brush.js';
import {
  ShadowTones,
  drawHump,
  drawRipples,
  drawSoftBlob,
  drawSoftShape,
  drawSurfaceGlints,
  drawWake,
  shadowTones,
} from './shadow-brush.js';

const SERPENT_BODY: Point[] = [
  [-40, 4],
  [-30, -4],
  [-18, 2],
  [-6, 8],
  [6, 3],
  [16, -5],
  [26, -6],
  [33, -2],
];
/** Les trois bosses du dos qui crèvent la surface : position et largeur. */
const SERPENT_HUMPS: [Point, number][] = [
  [[-30, -4.5], 3],
  [[-6, 7.5], 3.6],
  [[16, -5.5], 3.2],
];
const OCTOPUS_ARMS = 8;
/** Le bout de bras qui sort de l'eau et se recourbe. */
const OCTOPUS_RISEN_ARM: Point[] = [
  [17, -3],
  [18.5, -9],
  [17.5, -14],
  [14.8, -14.5],
  [14.5, -12],
];
const WHALE_BODY: Point[] = [
  [-38, 2],
  [-30, 1],
  [-18, 0],
  [-4, -1],
  [12, -1],
  [26, -0.5],
];
/** Queue en deux lobes vue de dessus, et le point autour duquel son cœur plus sombre rétrécit. */
const WHALE_FLUKES: Point[] = [
  [-36, 2],
  [-42, -5],
  [-46, -6],
  [-43, 2],
  [-46, 9],
  [-42, 9],
  [-36, 2],
];
const WHALE_FLUKES_ROOT: Point = [-38, 2];
const BLOWHOLE: Point = [18, -1];
const SPOUT_JETS = 5;

/** Serpent deviné sous l'eau : long corps, tête ronde, nageoires, trois bosses hors de l'eau. */
export function drawShadowSerpent(c: CanvasRenderingContext2D, tones: WaveTones) {
  const shadow = shadowTones(tones);
  drawSoftShape(c, shadow, SERPENT_BODY, (t) => 2.5 + 8 * Math.sin(Math.PI * Math.min(0.75, t * 0.75)) ** 0.7);
  drawSoftBlob(c, shadow, [34.5, -2], 5.5, 3.6, 0.3);
  for (const side of [-1, 1])
    drawSoftShape(
      c,
      shadow,
      [
        [28, -4 + side * 2.5],
        [26, -4 + side * 5],
        [23.5, -4 + side * 6],
      ],
      (t) => 1.8 * (1 - t) + 0.4,
    );
  drawSurfaceGlints(c, shadow, [-40, -10], [38, 10], 3);
  for (const [[x, y], width] of SERPENT_HUMPS) {
    drawRipples(c, shadow, [x, y + 0.5], width * 1.2);
    drawHump(c, shadow, [x, y], width);
  }
  drawWake(c, shadow, [36, -1.5], 0.3, 12);
}

/** Pieuvre devinée sous l'eau : huit bras qui ondulent, un seul sort de l'eau. */
export function drawShadowOctopus(c: CanvasRenderingContext2D, tones: WaveTones) {
  const shadow = shadowTones(tones);
  for (let arm = 0; arm < OCTOPUS_ARMS; arm++)
    drawSoftShape(c, shadow, shadowArm(arm), (t) => 5.2 * (1 - t) ** 0.9 + 0.4);
  drawSoftBlob(c, shadow, [-3, -1], 13, 8, -0.15);
  drawSoftBlob(c, shadow, [3, 0], 7, 6);
  drawSurfaceGlints(c, shadow, [-34, -14], [34, 12], 5);
  drawRipples(c, shadow, [17, -2.5], 3.5);
  drawRisenArm(c, shadow);
  drawRipples(c, shadow, [-12, 6], 2, 2);
}

/** Un bras d'ombre : il ondule à sa façon, finit en crosse, et n'a pas la même longueur que ses voisins. */
function shadowArm(arm: number): Point[] {
  const angle = (arm / OCTOPUS_ARMS) * Math.PI * 2 + 0.3 * Math.sin(arm * 2.1),
    length = 0.75 + (0.35 * ((arm * 5) % 3)) / 2,
    points: Point[] = [];
  for (let step = 0; step <= 8; step++) {
    const distance = (5 + step * 2.4) * length,
      curl = step > 6 ? (arm % 2 ? 1 : -1) * (step - 6) * 0.3 : 0,
      bend = angle + 0.16 * Math.sin(step * 0.8 + arm * 1.7) + curl;
    // La pieuvre est vue en biais : la profondeur est écrasée.
    points.push([Math.cos(bend) * distance, Math.sin(bend) * distance * 0.62]);
  }
  return points;
}

/** Le bras qui sort de l'eau et se recourbe, avec quelques ventouses claires. */
function drawRisenArm(c: CanvasRenderingContext2D, shadow: ShadowTones) {
  const tones = shadow.waves,
    curve = smoothCenterline(OCTOPUS_RISEN_ARM, 8),
    width = (t: number) => 2.4 * (1 - t) + 0.3,
    outline = bodyOutline(curve, width);
  fillClosedCurve(c, outline, tones.hatch);
  thinLine(c, [...outline, outline[0]], 0.45, tones.ink, 1);
  for (let p = 6; p < curve.length - 4; p += 6) {
    const [x, y] = offsetPoint(curve, width, p, -0.5);
    fillDisc(c, x, y, 0.35, tones.engravedPaper);
  }
}

/** Largeur de l'ombre de la baleine : fine à la queue, énorme et arrondie à la tête. */
function whaleShadowWidth(t: number) {
  if (t > 0.9) return 16 * Math.sqrt(Math.max(0, 1 - ((t - 0.9) / 0.1) ** 2));
  return 3 + 13 * Math.min(1, t * 1.3) ** 1.3;
}

/** Baleine devinée sous l'eau : seuls l'évent et le souffle crèvent la surface. */
export function drawShadowWhale(c: CanvasRenderingContext2D, tones: WaveTones) {
  const shadow = shadowTones(tones);
  drawSoftShape(c, shadow, WHALE_BODY, whaleShadowWidth);
  drawSurfaceGlints(c, shadow, [-44, -10], [30, 10], 7);
  drawFlukes(c, shadow);
  for (const side of [-1, 1])
    drawSoftShape(
      c,
      shadow,
      [
        [6, side * 6],
        [1, side * 12],
        [-3, side * 15],
      ],
      (t) => 3.5 * (1 - t) + 0.6,
    );
  drawRipples(c, shadow, BLOWHOLE, 3.5);
  drawHump(c, shadow, BLOWHOLE, 3.2);
  drawSpout(c, tones);
  drawWake(c, shadow, [30, -0.5], 0, 14);
}

/** La queue vue de dessus, avec un cœur plus sombre. */
function drawFlukes(c: CanvasRenderingContext2D, shadow: ShadowTones) {
  const [rootX, rootY] = WHALE_FLUKES_ROOT;
  for (const [color, scale] of [
    [shadow.middle, 1],
    [shadow.core, 0.8],
  ] as [string, number][]) {
    c.save();
    c.translate(rootX, rootY);
    c.scale(scale, scale);
    c.translate(-rootX, -rootY);
    fillClosedCurve(c, WHALE_FLUKES, color);
    c.restore();
  }
}

/** Le souffle en gerbe, de part et d'autre de l'évent. */
function drawSpout(c: CanvasRenderingContext2D, tones: WaveTones) {
  const [x] = BLOWHOLE;
  for (const side of [-1, 1])
    for (let jet = 0; jet < SPOUT_JETS; jet++) {
      const spread = 1.5 + jet * 1.4,
        top = -14 + jet;
      const points: Point[] = [
        [x + side * 0.3, -2.5],
        [x + side * (0.4 + jet * 0.3), -9],
        [x + side * spread, top],
        [x + side * (spread + 2), top + 3 + jet * 0.6],
      ];
      penLine(c, points, 0.45 - jet * 0.05, jet % 2 ? tones.hatch : tones.ink);
    }
}
