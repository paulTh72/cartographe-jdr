/**
 * compass-brush
 * Pièces communes des roses des vents : branches à deux faces (une claire, une à l'ombre),
 * étoiles à 4, 8, 16 ou 32 pointes, couronnes, graduations, disques lavés, lettre N et fleur de lys.
 * La lumière vient d'en haut à gauche : la face « dans le sens des aiguilles d'une montre » de chaque
 * branche est la face à l'ombre, comme sur les roses des cartes anciennes.
 * Aucun tirage au hasard : une rose se dessine toujours pareil.
 */
import { TAU } from '../../core/constants.js';
import { penWidth } from '../cartouche/cartouche-ornaments.js';
import { taperedStroke, type Point } from '../sea-waves/wave-brush.js';
import { activeLettering } from '../text.drawing.js';

/** Rayon des branches cardinales d'une rose, en unités de l'icône. */
export const COMPASS_RADIUS = 38;

/** Écart entre deux hachures d'une face à l'ombre. */
const BRANCH_HATCH_STEP = 1.15;
/** Épaisseur d'une hachure de face à l'ombre. */
const BRANCH_HATCH_WIDTH = 0.5;
/** Inégalité des longueurs de branches (part de la longueur) : une rose tracée à la main n'est pas parfaite. */
const HAND_IRREGULARITY = 0.035;
/** Opacité du bord plus foncé d'un lavis, là où le pigment s'accumule en séchant. */
const WASH_EDGE_ALPHA = 0.35;

/** Habillage d'une branche de rose. */
export interface BranchLook {
  /** Face éclairée. */
  light: string;
  /** Face à l'ombre ; avec `hatch`, ce sont des hachures de cette couleur sur la face claire. */
  dark: string;
  ink: string;
  /** Épaisseur du contour au pied de la branche (il s'affine vers la pointe). */
  outline: number;
  hatch?: boolean;
  /** Lavis : faces transparentes, bord un peu plus foncé. */
  wash?: boolean;
  /** Trait clair le long de l'arête, côté lumière. */
  highlight?: string;
}

/** Un rang de branches d'une étoile : longueur, demi-largeur au pied et habillage. */
export interface StarTier {
  length: number;
  halfWidth: number;
  look: BranchLook;
}

/** Les deux faces d'une branche : [face claire, face à l'ombre], chacune un triangle centre–pointe–pied. */
function branchFaces(angle: number, length: number, halfWidth: number): [Point[], Point[]] {
  const tip: Point = [Math.cos(angle) * length, Math.sin(angle) * length],
    footX = Math.cos(angle + Math.PI / 2) * halfWidth,
    footY = Math.sin(angle + Math.PI / 2) * halfWidth;
  return [
    [[0, 0], tip, [-footX, -footY]],
    [[0, 0], tip, [footX, footY]],
  ];
}

/** Remplit un polygone. */
export function fillPolygon(c: CanvasRenderingContext2D, points: Point[], color: string) {
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.fill();
}

/** Remplit un polygone en lavis : couleur transparente, puis un bord un peu plus foncé. */
function washPolygon(c: CanvasRenderingContext2D, points: Point[], color: string, alpha: number) {
  c.save();
  c.globalAlpha = alpha;
  fillPolygon(c, points, color);
  c.globalAlpha = WASH_EDGE_ALPHA * alpha;
  c.strokeStyle = color;
  c.lineWidth = 1.1;
  c.stroke();
  c.restore();
}

/** Hachures parallèles à l'axe `angle`, dans un polygone, plus serrées vers l'axe de la branche. */
export function hatchPolygon(c: CanvasRenderingContext2D, points: Point[], angle: number, color: string) {
  const reach = Math.max(...points.map(([x, y]) => Math.hypot(x, y))),
    normalX = -Math.sin(angle),
    normalY = Math.cos(angle);
  c.save();
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.clip();
  c.strokeStyle = color;
  c.lineWidth = BRANCH_HATCH_WIDTH;
  c.beginPath();
  for (let offset = -reach, step = BRANCH_HATCH_STEP; offset < reach; offset += step) {
    c.moveTo(normalX * offset, normalY * offset);
    c.lineTo(normalX * offset + Math.cos(angle) * reach, normalY * offset + Math.sin(angle) * reach);
  }
  c.stroke();
  c.restore();
}

/** Colorie les deux faces d'une branche selon son habillage. */
function paintBranchFaces(c: CanvasRenderingContext2D, faces: [Point[], Point[]], angle: number, look: BranchLook) {
  const [lightFace, darkFace] = faces;
  if (look.wash) {
    washPolygon(c, lightFace, look.light, 0.85);
    washPolygon(c, darkFace, look.dark, 0.8);
    return;
  }
  fillPolygon(c, lightFace, look.light);
  if (look.hatch) {
    fillPolygon(c, darkFace, look.light);
    hatchPolygon(c, darkFace, angle, look.dark);
  } else fillPolygon(c, darkFace, look.dark);
}

/** Une branche de rose : deux faces, contour effilé vers la pointe, arête centrale et rehaut. */
export function drawBranch(
  c: CanvasRenderingContext2D,
  angle: number,
  length: number,
  halfWidth: number,
  look: BranchLook,
) {
  const faces = branchFaces(angle, length, halfWidth),
    tip = faces[0][1];
  paintBranchFaces(c, faces, angle, look);
  if (look.highlight) {
    const inner: Point = [tip[0] * 0.12 + faces[0][2][0] * 0.3, tip[1] * 0.12 + faces[0][2][1] * 0.3];
    taperedStroke(c, [inner, [tip[0] * 0.7, tip[1] * 0.7]], penWidth(look.outline * 0.9), look.highlight);
  }
  const taper = (t: number) => look.outline * (1 - 0.8 * t);
  for (const face of faces) taperedStroke(c, [face[2], tip], taper, look.ink, 4);
  taperedStroke(c, [[0, 0], tip], (t) => look.outline * 0.6 * (1 - 0.7 * t), look.ink, 4);
}

/** Petite inégalité fixe de la branche `index` : la même à chaque dessin. */
export const handLength = (index: number, seed: number) => 1 + HAND_IRREGULARITY * Math.sin(index * 2.39 + seed * 1.7);

/**
 * Étoile de rose des vents. `tiers[0]` : les 4 branches cardinales (nord en haut), `tiers[1]` : les 4 entre elles,
 * `tiers[2]` : les 8 suivantes, `tiers[3]` : les 16 dernières. Les petites sont peintes d'abord, sous les grandes.
 */
export function drawStar(c: CanvasRenderingContext2D, tiers: StarTier[], seed: number) {
  for (let rank = tiers.length - 1; rank >= 0; rank--) {
    const tier = tiers[rank],
      count = rank === 0 ? 4 : 4 * 2 ** (rank - 1),
      offset = rank === 0 ? 0 : Math.PI / 4 / 2 ** (rank - 1);
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + offset + (i * TAU) / count;
      drawBranch(c, angle, tier.length * handLength(i + rank * 7, seed), tier.halfWidth, tier.look);
    }
  }
}

/** Cercle tracé d'une épaisseur `width`. */
export function strokeCircle(c: CanvasRenderingContext2D, radius: number, width: number, color: string) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.arc(0, 0, radius, 0, TAU);
  c.stroke();
}

/** Disque plein. */
export function fillCircle(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string | CanvasGradient,
) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, radius, 0, TAU);
  c.fill();
}

/** Disque lavé : couleur transparente, bord plus foncé là où le pigment sèche, ombre en bas à droite. */
export function drawWashDisc(c: CanvasRenderingContext2D, radius: number, color: string, alpha: number) {
  c.save();
  c.globalAlpha = alpha;
  fillCircle(c, 0, 0, radius, color);
  c.globalAlpha = alpha * 0.6;
  c.beginPath();
  c.arc(radius * 0.06, radius * 0.06, radius * 0.97, -0.2, Math.PI * 0.7);
  c.lineWidth = radius * 0.1;
  c.strokeStyle = color;
  c.stroke();
  c.globalAlpha = alpha * WASH_EDGE_ALPHA * 2;
  strokeCircle(c, radius, 1, color);
  c.restore();
}

/** Graduations sur une couronne : `count` traits de `inner` à `outer`, un trait sur `longEvery` plus long. */
export function drawTicks(
  c: CanvasRenderingContext2D,
  inner: number,
  outer: number,
  count: number,
  longEvery: number,
  width: number,
  color: string,
) {
  c.strokeStyle = color;
  c.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (i * TAU) / count,
      start = i % longEvery === 0 ? inner - (outer - inner) * 0.6 : inner;
    c.lineWidth = i % longEvery === 0 ? width * 1.5 : width;
    c.beginPath();
    c.moveTo(Math.cos(angle) * start, Math.sin(angle) * start);
    c.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
    c.stroke();
  }
}

/** Lettre N au-dessus de la rose, dans la police des titres de la carte. */
export function drawNorthLetter(c: CanvasRenderingContext2D, y: number, size: number, color: string) {
  c.fillStyle = color;
  c.font = activeLettering().title.replace('{s}', String(Math.round(size)));
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillText('N', 0, y);
}

/** Trace le pétale de droite de la fleur de lys (le gauche est son miroir), en unités de la taille de la fleur. */
function traceLilySidePetal(c: CanvasRenderingContext2D) {
  c.moveTo(0.05, -0.02);
  c.bezierCurveTo(0.3, 0.02, 0.55, -0.12, 0.52, -0.38);
  c.bezierCurveTo(0.5, -0.52, 0.32, -0.55, 0.3, -0.42);
  c.bezierCurveTo(0.42, -0.4, 0.42, -0.26, 0.32, -0.2);
  c.bezierCurveTo(0.22, -0.14, 0.12, -0.16, 0.06, -0.2);
}

/** Trace la fleur de lys entière : pétale central en fer de lance, deux pétales recourbés, pied sous la bague. */
function traceFleurDeLys(c: CanvasRenderingContext2D) {
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(-0.2, -0.22, -0.2, -0.55, 0, -0.85);
  c.bezierCurveTo(0.2, -0.55, 0.2, -0.22, 0, 0);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    traceLilySidePetal(c);
    c.closePath();
    c.moveTo(0.04, 0.08);
    c.bezierCurveTo(0.12, 0.14, 0.22, 0.14, 0.24, 0.28);
    c.bezierCurveTo(0.14, 0.24, 0.06, 0.2, 0, 0.16);
    c.closePath();
    c.restore();
  }
}

/** Fleur de lys pointée vers le haut, sa bague en (x, y) : remplie, cernée à la plume, nervure au centre. */
export function drawFleurDeLys(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  fill: string,
  ink: string,
) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  traceFleurDeLys(c);
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = 0.7 / size;
  c.strokeStyle = ink;
  c.stroke();
  c.restore();
  taperedStroke(
    c,
    [
      [x, y - 0.05 * size],
      [x, y - 0.7 * size],
    ],
    penWidth(size * 0.04),
    ink,
  );
  fillPolygon(
    c,
    [
      [x - size * 0.22, y - size * 0.02],
      [x + size * 0.22, y - size * 0.02],
      [x + size * 0.18, y + size * 0.08],
      [x - size * 0.18, y + size * 0.08],
    ],
    ink,
  );
}

/** Petite croix de l'est (vers Jérusalem, comme sur les portulans), son pied en (x, y), tournée vers la droite. */
export function drawEastCross(c: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  taperedStroke(
    c,
    [
      [x, y],
      [x + size, y],
    ],
    penWidth(size * 0.22),
    color,
  );
  taperedStroke(
    c,
    [
      [x + size * 0.62, y - size * 0.32],
      [x + size * 0.62, y + size * 0.32],
    ],
    penWidth(size * 0.2),
    color,
  );
}
