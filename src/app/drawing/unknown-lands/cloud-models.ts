/**
 * cloud-models
 * Les quatre nuages gravés qui bordent les terres inconnues : une crête de bosses posée sur une base étirée, avec des
 * volutes comme sur les vieilles gravures. Chaque nuage est dessiné une fois, puis recopié.
 */
import { TAU } from '../../core/constants.js';
import { VariantRandom, createVariantRandom } from '../grass/grass-brush.js';
import { type Point, taperedStroke } from '../sea-waves/wave-brush.js';
import { type PaperColor, type WornPaperTones, paperRgba } from '../worn-paper/worn-paper-tones.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Une bosse : son centre et son rayon. Une volute : son centre, son rayon et son sens (1 ou -1). */
type Bump = [number, number, number];
type Curl = [number, number, number, number];

interface CloudModel {
  bumps: Bump[];
  curls: Curl[];
  halfWidth: number;
}

// prettier-ignore
const CLOUDS: CloudModel[] = [
  { bumps: [[-19, -3, 5.4], [-11, -8.5, 7.4], [0.5, -13, 10], [12, -8, 7.6], [20.5, -3, 5]],
    curls: [[-10, -6.5, 4.2, 1], [2, -9.5, 6, -1], [13, -5.5, 4, 1]], halfWidth: 27 },
  { bumps: [[-15, -3, 5], [-6, -9, 8.6], [6.5, -6.5, 7], [15, -2.6, 4.8]],
    curls: [[-5, -6, 5.2, 1], [8, -4.2, 3.8, -1]], halfWidth: 21 },
  { bumps: [[-25, -2.4, 4.4], [-17, -6.6, 6.6], [-6.5, -9.5, 8], [4, -14, 8.6], [14.5, -8.6, 7.6], [23, -3, 5.2]],
    curls: [[-16, -4.6, 3.8, -1], [-5, -6, 4.8, 1], [5, -10.5, 5, 1], [15.5, -5.6, 4.2, -1]], halfWidth: 31 },
  { bumps: [[-10, -2.6, 4.6], [-1.5, -7.4, 7.4], [8.5, -3.2, 5.4]],
    curls: [[-0.5, -4.6, 4.4, -1]], halfWidth: 16 },
];
/** Nombre de modèles de nuage. */
export const CLOUD_COUNT = CLOUDS.length;
/** Place que prend le plus grand nuage autour du milieu de sa base, ombre comprise. */
export const CLOUD_REACH = 36;
/** Points de la silhouette. */
const OUTLINE_POINTS = 150;

interface CloudTones {
  light: PaperColor;
  mid: PaperColor;
  hollow: PaperColor;
  ink: PaperColor;
  shadow: PaperColor;
}

const mixTones = (from: PaperColor, to: PaperColor, share: number) =>
  from.map((channel, i) => Math.round(channel + (to[i] - channel) * share)) as PaperColor;

/** Les tons d'un nuage, tirés du parchemin du style. */
function cloudTones(paper: WornPaperTones): CloudTones {
  return {
    light: mixTones(paper.back, [255, 255, 255], 0.66),
    mid: mixTones(paper.back, [255, 255, 255], 0.12),
    hollow: mixTones(paper.back, paper.stain, 0.3),
    ink: mixTones(paper.ink, paper.edge, 0.35),
    shadow: paper.edge,
  };
}

/** Trace la silhouette : l'enveloppe des bosses, puis une base souple qui descend de `foot`. */
function traceSilhouette(c: CanvasRenderingContext2D, { bumps, halfWidth }: CloudModel, foot: number) {
  c.beginPath();
  for (let i = 0; i <= OUTLINE_POINTS; i++) {
    const x = -halfWidth + (2 * halfWidth * i) / OUTLINE_POINTS;
    let top = 0;
    for (const [bumpX, bumpY, radius] of bumps)
      if (Math.abs(x - bumpX) < radius) top = Math.min(top, bumpY - Math.sqrt(radius ** 2 - (x - bumpX) ** 2));
    c.lineTo(x, top);
  }
  c.quadraticCurveTo(halfWidth * 0.6, foot, halfWidth * 0.1, foot * 0.8);
  c.quadraticCurveTo(-halfWidth * 0.5, foot * 1.15, -halfWidth, 0);
  c.closePath();
}

/** Le corps : chaque bosse éclairée en haut à gauche, une ombre douce dans les creux, le pied qui s'éclaircit. */
function paintBody(c: CanvasRenderingContext2D, model: CloudModel, tones: CloudTones, light: number) {
  c.save();
  traceSilhouette(c, model, 6);
  c.fillStyle = paperRgba(tones.mid, 1);
  c.fill();
  c.clip();
  for (const [x, y, radius] of [...model.bumps].sort((a, b) => a[1] - b[1])) {
    const volume = c.createRadialGradient(
      x - radius * 0.35 * light,
      y - radius * 0.5,
      radius * 0.1,
      x,
      y + radius * 0.1,
      radius * 1.45,
    );
    volume.addColorStop(0, paperRgba(tones.light, 1));
    volume.addColorStop(0.5, paperRgba(mixTones(tones.light, tones.mid, 0.55), 1));
    volume.addColorStop(0.8, paperRgba(tones.hollow, 0.75));
    volume.addColorStop(1, paperRgba(tones.hollow, 0));
    c.fillStyle = volume;
    c.fillRect(x - radius * 1.5, y - radius * 1.5, radius * 3, radius * 3);
  }
  const foot = c.createLinearGradient(0, -5, 0, 5);
  foot.addColorStop(0, paperRgba(tones.light, 0));
  foot.addColorStop(0.6, paperRgba(tones.light, 0.85));
  foot.addColorStop(1, paperRgba(tones.light, 1));
  c.fillStyle = foot;
  c.fillRect(-model.halfWidth, -5, 2 * model.halfWidth, 12);
  c.restore();
}

/** Les deux angles où le cercle de `bump` coupe celui de sa voisine. */
function meetingAngles([x, y, radius]: Bump, [otherX, otherY, otherRadius]: Bump): [number, number] {
  const distance = Math.hypot(otherX - x, otherY - y),
    cosine = (distance ** 2 + radius ** 2 - otherRadius ** 2) / (2 * distance * radius),
    spread = Math.acos(Math.max(-1, Math.min(1, cosine))),
    direction = Math.atan2(otherY - y, otherX - x);
  return [direction - spread, direction + spread];
}

/** De combien le contour d'une bosse rentre dans le nuage, sous sa voisine plus basse. */
const CONTOUR_OVERLAP = 0.55;

/** Angles de début et de fin du contour visible de la bosse `index`. */
function visibleArc(bumps: Bump[], index: number): [number, number] {
  const bump = bumps[index],
    left = bumps[index - 1],
    right = bumps[index + 1];
  let start = left ? meetingAngles(bump, left)[1] : -Math.PI - 0.25,
    end = right ? meetingAngles(bump, right)[0] : 0.25;
  if (start > 0) start -= TAU;
  if (end > 1) end -= TAU;
  if (left && left[1] >= bump[1]) start -= CONTOUR_OVERLAP;
  if (right && right[1] >= bump[1]) end += CONTOUR_OVERLAP;
  return [start, end];
}

/** Contour de la bosse à la plume, appuyé au sommet, et hachures courbes de son côté à l'ombre. */
function inkBump(
  c: CanvasRenderingContext2D,
  { bumps }: CloudModel,
  index: number,
  ink: PaperColor,
  light: number,
  random: VariantRandom,
) {
  const [x, y, radius] = bumps[index],
    [start, end] = visibleArc(bumps, index),
    pointAt = (angle: number, share: number): Point => [
      x + Math.cos(angle) * radius * share,
      y + Math.sin(angle) * radius * share,
    ],
    contour = Array.from({ length: 15 }, (_, i) => pointAt(start + ((end - start) * i) / 14, 1));
  taperedStroke(c, contour, (t) => 0.95 * (0.12 + 0.88 * Math.sin(Math.PI * t) ** 0.7), paperRgba(ink, 1), 4);
  const hatchCount = 6 + Math.floor(radius);
  for (let i = 0; i < hatchCount; i++) {
    const angle = (light > 0 ? -0.75 : 0.75 - Math.PI) + light * (i * 0.105 + random() * 0.05),
      length = 0.1 + random() * 0.24 * (1 - Math.abs(i / hatchCount - 0.5));
    if (angle > end + 0.1 || angle < start - 0.1) continue;
    const hatch = [
      pointAt(angle, 0.95),
      pointAt(angle + 0.05 * light, 0.95 - length / 2),
      pointAt(angle + 0.14 * light, 0.95 - length),
    ];
    taperedStroke(c, hatch, (t) => 0.34 * (1 - t * 0.85), paperRgba(ink, 0.62), 3);
  }
}

/** Une volute : une spirale ouverte, et quelques traits couchés qui l'accompagnent. */
function inkCurl(c: CanvasRenderingContext2D, [x, y, radius, turn]: Curl, ink: PaperColor) {
  const pointAt = (angle: number, share: number): Point => [
      x + turn * Math.cos(angle) * radius * share,
      y + Math.sin(angle) * radius * share * 0.92,
    ],
    spiral = Array.from({ length: 23 }, (_, i) => pointAt(Math.PI * (2.25 * (i / 22) - 0.95), 1 - 0.78 * (i / 22)));
  taperedStroke(
    c,
    spiral,
    (t) => 0.62 * (0.1 + 0.9 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08))),
    paperRgba(ink, 0.88),
    3,
  );
  for (let i = 0; i < 4; i++) {
    const angle = 0.2 + i * 0.32,
      stroke = [pointAt(angle, 0.98), pointAt(angle + 0.35, 1.08), pointAt(angle + 0.7, 1.05)];
    taperedStroke(c, stroke, (t) => 0.28 * Math.sin(Math.PI * t), paperRgba(ink, 0.5), 3);
  }
}

/** Le pied : de longs traits couchés qui s'interrompent. */
function inkFoot(c: CanvasRenderingContext2D, halfWidth: number, ink: PaperColor, random: VariantRandom) {
  for (let i = 0; i < 6; i++) {
    const x = (i * 0.28 - 0.8 + random() * 0.1) * halfWidth,
      length = halfWidth * (0.2 + random() * 0.24),
      y = 0.6 + (i % 3) * 1.5 + random(),
      stroke: Point[] = [
        [x, y],
        [x + length * 0.5, y + 0.9],
        [x + length, y - 0.1],
      ];
    taperedStroke(c, stroke, (t) => 0.5 * Math.sin(Math.PI * t), paperRgba(ink, 0.62), 5);
  }
}

/** Dessine le nuage `variant`, le milieu de sa base en (0, 0) ; `light` : -1 s'il sera retourné en miroir, sinon 1. */
function drawCloud(c: CanvasRenderingContext2D, variant: number, paper: WornPaperTones, light: number, scale: number) {
  const model = CLOUDS[variant],
    tones = cloudTones(paper),
    random = createVariantRandom(variant * 13 + 5);
  c.save();
  // l'ombre portée est celle d'une forme posée hors de l'image : seule l'ombre s'y voit, douce
  c.shadowColor = paperRgba(tones.shadow, 0.34);
  c.shadowBlur = 4 * scale;
  c.shadowOffsetX = 1.3 * scale + 4 * CLOUD_REACH * scale;
  c.shadowOffsetY = 1.6 * scale;
  c.translate(-4 * CLOUD_REACH * light, 0);
  traceSilhouette(c, model, 4);
  c.fill();
  c.restore();
  paintBody(c, model, tones, light);
  model.bumps.forEach((_, index) => inkBump(c, model, index, tones.ink, light, random));
  for (const curl of model.curls) inkCurl(c, curl, tones.ink);
  inkFoot(c, model.halfWidth, tones.ink, random);
}

const cloudImages = new Map<string, HTMLCanvasElement>();

/** Image du nuage `variant`, retourné ou non, avec `scale` pixels par unité ; le milieu de sa base est au centre. */
export function cloudImage(variant: number, mirrored: boolean, paper: WornPaperTones, scale: number) {
  const key = [variant, mirrored, paper.back.join(), paper.ink.join(), scale].join('|'),
    known = cloudImages.get(key);
  if (known) return known;
  const image = createMemoryCanvas(),
    light = mirrored ? -1 : 1;
  image.width = image.height = Math.ceil(2 * CLOUD_REACH * scale);
  const c = image.getContext('2d')!;
  c.translate(image.width / 2, image.height / 2);
  c.scale(scale * light, scale);
  drawCloud(c, variant, paper, light, scale);
  cloudImages.set(key, image);
  return image;
}
