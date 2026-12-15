/**
 * horror-brush
 * Outils du style « horrifique » : couleurs des bêtes des abysses (chair sombre, os pâles, sang, lueur),
 * yeux laiteux, crocs en aiguilles, bave, et le corps sombre aux côtes pâles avec sa nageoire déchirée.
 */
import { Point, fillClosedCurve, taperedStroke, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { penLine } from '../../engraving-brush.js';
import {
  WidthAt,
  bodyBand,
  bodyOutline,
  colorChannels,
  drawInside,
  fillDisc,
  fillPolygon,
  fixedSequence,
  mixColors,
  offsetLine,
  offsetPoint,
  rgbaColor,
  smoothCenterline,
  strokeCircle,
} from '../style-brush.js';

/** Les couleurs d'une bête des abysses posée sur cette mer. */
export interface HorrorTones {
  dark: string;
  flesh: string;
  vein: string;
  bone: string;
  gore: string;
  glow: string;
  halo: string;
  ink: string;
  waves: WaveTones;
}

/** Couleurs du style horrifique, tirées de celles de la mer pour rester dans le style de la carte. */
export function horrorTones(tones: WaveTones): HorrorTones {
  const dark = mixColors(mixColors(tones.ink, tones.deep, 0.25), [10, 10, 12], 0.35),
    foam = colorChannels(tones.foam);
  return {
    dark: rgbaColor(dark, 0.95),
    flesh: rgbaColor(mixColors(dark, tones.hatch, 0.45), 0.95),
    vein: rgbaColor(mixColors(tones.engravedPaper, dark, 0.45), 0.75),
    bone: rgbaColor(mixColors(tones.engravedPaper, [236, 228, 205], 0.35), 0.97),
    gore: rgbaColor(mixColors([112, 20, 16], dark, 0.3), 0.95),
    glow: rgbaColor(foam, 0.95),
    halo: rgbaColor(foam, 0.25),
    ink: tones.ink,
    waves: tones,
  };
}

/** Œil laiteux qui luit, veiné de rouge ; sans pupille, il paraît aveugle. */
export function drawMilkyEye(
  c: CanvasRenderingContext2D,
  horror: HorrorTones,
  [x, y]: Point,
  radius: number,
  pupil = true,
) {
  fillDisc(c, x, y, radius * 2, horror.halo);
  fillDisc(c, x, y, radius, horror.glow);
  strokeCircle(c, x, y, radius, 0.22, horror.dark);
  if (pupil) fillDisc(c, x + radius * 0.15, y, radius * 0.28, horror.dark);
  for (let vein = 0; vein < 3; vein++) {
    const angle = 2.2 + vein * 0.6;
    thinLine(
      c,
      [
        [x + Math.cos(angle) * radius * 0.95, y + Math.sin(angle) * radius * 0.95],
        [x + Math.cos(angle) * radius * 0.45, y + Math.sin(angle + 0.3) * radius * 0.45],
      ],
      0.1,
      horror.gore,
    );
  }
}

/** Crocs en aiguilles, longs et inégaux, de `from` à `to` ; `direction` 1 les fait pendre vers le bas. */
export function drawNeedleTeeth(
  c: CanvasRenderingContext2D,
  horror: HorrorTones,
  from: Point,
  to: Point,
  count: number,
  length: number,
  direction: 1 | -1,
  seed: number,
) {
  const random = fixedSequence(seed);
  for (let i = 0; i <= count; i++) {
    const t = i / count,
      x = from[0] + (to[0] - from[0]) * t,
      y = from[1] + (to[1] - from[1]) * t;
    // Un croc sur trois est plus long : la rangée paraît désordonnée.
    const toothLength = length * (0.4 + random() * 0.8) * (i % 3 === 1 ? 1.5 : 1),
      lean = (random() - 0.5) * 1.2;
    const tooth: Point[] = [
      [x, y],
      [x + lean * 0.5, y + direction * toothLength * 0.6],
      [x + lean, y + direction * toothLength],
    ];
    taperedStroke(c, tooth, (s) => 0.65 * (1 - s) + 0.04, horror.bone);
  }
}

/** Filet de bave qui pend de la mâchoire, fini par une goutte. */
export function drawDrool(c: CanvasRenderingContext2D, horror: HorrorTones, [x, y]: Point, length: number) {
  thinLine(
    c,
    [
      [x, y],
      [x + 0.3, y + length * 0.6],
      [x - 0.2, y + length],
    ],
    0.18,
    horror.vein,
  );
  fillDisc(c, x - 0.2, y + length + 0.3, 0.35, horror.vein);
}

/** Corps sombre : nageoire déchirée (si `finAt`), chair, côtes pâles en travers, points luisants, contour noir. */
export function drawDarkBody(
  c: CanvasRenderingContext2D,
  horror: HorrorTones,
  points: Point[],
  widthAt: WidthAt,
  finAt: WidthAt | null,
  seed: number,
) {
  const curve = smoothCenterline(points, 8),
    outline = bodyOutline(curve, widthAt);
  if (finAt) drawTornFin(c, horror, curve, widthAt, finAt, seed);
  fillClosedCurve(c, outline, horror.dark);
  drawInside(c, outline, () => {
    fillClosedCurve(c, bodyBand(curve, widthAt, -0.7, 0.1), horror.flesh);
    for (let i = 2; i < curve.length - 1; i += 3) {
      const rib = [
        offsetPoint(curve, widthAt, i, -0.9),
        offsetPoint(curve, widthAt, i + 1, -0.1),
        offsetPoint(curve, widthAt, i, 0.75),
      ];
      penLine(c, rib, 0.5, horror.vein);
    }
  });
  drawGlowingDots(c, horror, offsetLine(curve, widthAt, 0.35));
  penLine(c, offsetLine(curve, widthAt, -1), 0.5, horror.ink);
  penLine(c, offsetLine(curve, widthAt, 1), 0.8, horror.ink);
}

/** Ligne de points luisants sur le flanc, comme les poissons des grands fonds. */
function drawGlowingDots(c: CanvasRenderingContext2D, horror: HorrorTones, flank: Point[]) {
  for (let i = 4; i < flank.length - 3; i += 5) {
    fillDisc(c, flank[i][0], flank[i][1], 0.55, horror.halo);
    fillDisc(c, flank[i][0], flank[i][1], 0.22, horror.glow);
  }
}

/** Nageoire du dos déchirée : membrane à bord en lambeaux, rayons osseux, trous. */
function drawTornFin(
  c: CanvasRenderingContext2D,
  horror: HorrorTones,
  curve: Point[],
  widthAt: WidthAt,
  finAt: WidthAt,
  seed: number,
) {
  const random = fixedSequence(seed),
    count = curve.length,
    base: Point[] = [],
    tips: Point[] = [];
  for (let i = 0; i < count; i++) {
    // Tous les sept points, la membrane est arrachée presque jusqu'au dos.
    const height = finAt(i / (count - 1)) * (0.5 + random() * 0.7) * (i % 7 < 2 ? 0.35 : 1);
    base.push(offsetPoint(curve, widthAt, i, -0.8));
    tips.push(offsetPoint(curve, (t) => widthAt(t) + 2 * height, i, -1));
  }
  fillPolygon(c, [...base, ...tips.slice().reverse()], horror.flesh);
  for (let i = 0; i < count; i += 4)
    if (finAt(i / (count - 1)) > 0) {
      const tip = offsetPoint(curve, (t) => widthAt(t) + 2 * finAt(t) * 1.25, i, -1);
      taperedStroke(c, [base[i], tip], (s) => 0.6 * (1 - s) + 0.05, horror.bone);
    }
  drawFinHoles(c, horror, base, tips, finAt, random);
}

/** Trous dans la membrane de la nageoire, où l'on voit la mer. */
function drawFinHoles(
  c: CanvasRenderingContext2D,
  horror: HorrorTones,
  base: Point[],
  tips: Point[],
  finAt: WidthAt,
  random: () => number,
) {
  const holes = 4,
    count = base.length;
  for (let hole = 0; hole < holes; hole++) {
    const i = Math.floor(count * (0.2 + random() * 0.6)),
      x = (base[i][0] + tips[i][0]) / 2,
      y = (base[i][1] + tips[i][1]) / 2;
    if (finAt(i / (count - 1)) > 0) fillDisc(c, x, y, 0.5 + random() * 0.5, horror.waves.wash);
  }
}
