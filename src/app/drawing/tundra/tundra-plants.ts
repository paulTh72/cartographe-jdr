/**
 * tundra-plants
 * Les plantes de la toundra validées sur planche : laîche couchée par le vent, linaigrette et saule nain couché.
 * Chaque dessin suit un tirage figé (`VariantRandom`) : une variante redessine toujours les mêmes brins.
 * Un motif fait environ 8 unités de large, pied en (x, y).
 */
import { TAU } from '../../core/constants.js';
import {
  VariantRandom,
  drawBlade,
  drawGroundShadow,
  drawStem,
  drawTuftBlades,
  randomBetween,
} from '../grass/grass-brush.js';
import { drawTaperedCurve } from './tundra-brush.js';
import type { TundraTones } from './tundra-tones.js';

/** Brins clairs et secs ajoutés par-dessus la laîche, couchés par le vent. */
const DRY_SEDGE_BLADES = 3;
/** Le vent penche toute la touffe de laîche vers la droite. */
const SEDGE_WIND_LEAN = 0.35;
/** Flocons de coton d'une houppe de linaigrette. */
const COTTON_FLAKES = 7;
/** Rameaux couchés du saule nain (les deux premiers partent à gauche), et feuilles de son tapis. */
const WILLOW_BRANCHES = 5;
const WILLOW_BRANCHES_TO_THE_LEFT = 2;
const WILLOW_LEAVES = 46;
/** Points du dessus de la masse sombre sous les feuilles. */
const WILLOW_MOUND_STEPS = 8;
/** Part des feuilles rousses dans le tapis. */
const RUSTY_LEAF_SHARE = 0.18;

/** Laîche couchée par le vent : touffe basse, brins penchés, quelques pointes paille. */
export function drawWindSedge(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  x: number,
  y: number,
  tones: TundraTones,
) {
  drawGroundShadow(c, x, y, 3.4, tones);
  const bladeCount = 12 + Math.floor(random() * 3);
  drawTuftBlades(c, random, x, y, tones, bladeCount, randomBetween(random, 3.4, 4.2), 4.6, SEDGE_WIND_LEAN);
  for (let i = 0; i < DRY_SEDGE_BLADES; i++) {
    const bladeX = x + randomBetween(random, -1.6, 1.2),
      bladeLength = randomBetween(random, 3.5, 4.6),
      lean = randomBetween(random, 0.45, 0.75);
    drawBlade(c, bladeX, y, bladeLength, lean, 0.4, 0.3, tones.light, tones.ink);
  }
}

/** Houppe de linaigrette : des flocons de coton sur une ombre décalée à droite, un trait léger, le pied foncé. */
function drawCottonHead(c: CanvasRenderingContext2D, random: VariantRandom, x: number, y: number, tones: TundraTones) {
  c.fillStyle = tones.cottonShade;
  c.beginPath();
  c.ellipse(x + 0.35, y + 0.25, 1.05, 0.95, 0, 0, TAU);
  c.fill();
  c.fillStyle = tones.cotton;
  for (let i = 0; i < COTTON_FLAKES; i++) {
    const angle = randomBetween(random, 0, TAU),
      distance = randomBetween(random, 0, 0.55);
    c.beginPath();
    c.ellipse(
      x - 0.15 + Math.cos(angle) * distance,
      y - 0.1 + Math.sin(angle) * distance * 0.8,
      0.55,
      0.45,
      angle,
      0,
      TAU,
    );
    c.fill();
  }
  c.strokeStyle = tones.ink;
  c.lineWidth = 0.14;
  c.globalAlpha = 0.55;
  c.beginPath();
  c.arc(x + 0.1, y + 0.05, 1, -0.6, 1.9);
  c.stroke();
  c.globalAlpha = 1;
  c.fillStyle = tones.ink;
  c.beginPath();
  c.ellipse(x + 0.05, y + 0.95, 0.16, 0.3, 0, 0, TAU);
  c.fill();
}

/** Linaigrette : touffe fine d'où montent trois à cinq tiges à houppe blanche. */
export function drawCottonGrass(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  x: number,
  y: number,
  tones: TundraTones,
) {
  drawGroundShadow(c, x, y, 3.2, tones);
  drawTuftBlades(c, random, x, y, tones, 10, randomBetween(random, 2.8, 3.4), 4, 0.1);
  const stems = 3 + Math.floor(random() * 3),
    heads: [number, number][] = [];
  for (let i = 0; i < stems; i++) {
    const baseX = x + randomBetween(random, -1.8, 1.8),
      stemLength = randomBetween(random, 5.2, 7.6),
      lean = randomBetween(random, -0.15, 0.3),
      tipX = baseX + lean * stemLength,
      tipY = y - stemLength;
    drawStem(c, tones.ink, 0.25, [baseX, y, baseX + lean * stemLength * 0.25, y - stemLength * 0.6, tipX, tipY + 0.9]);
    heads.push([tipX, tipY]);
  }
  // les houppes du fond d'abord, pour que celles de devant les recouvrent
  for (const [headX, headY] of heads.sort((first, second) => first[1] - second[1]))
    drawCottonHead(c, random, headX, headY, tones);
}

/** Saule nain : la forme de son tapis (demi-largeur, hauteur) et le dessus du tapis selon `along` (-1 à 1). */
interface WillowMat {
  halfWidth: number;
  height: number;
  topAt: (along: number) => number;
}

/** La masse sombre sous les feuilles, pour qu'aucune ne flotte. */
function paintWillowMound(c: CanvasRenderingContext2D, x: number, y: number, mat: WillowMat, tones: TundraTones) {
  c.fillStyle = tones.leafDark;
  c.globalAlpha = 0.55;
  c.beginPath();
  c.moveTo(x - mat.halfWidth, y);
  for (let i = 0; i <= WILLOW_MOUND_STEPS; i++) {
    const along = (i * 2) / WILLOW_MOUND_STEPS - 1;
    c.lineTo(x + along * mat.halfWidth * 0.95, mat.topAt(along) + 0.4);
  }
  c.lineTo(x + mat.halfWidth, y);
  c.closePath();
  c.fill();
  c.globalAlpha = 1;
}

/** Rameaux couchés qui dépassent du tapis, chacun avec une petite pousse dressée. */
function drawWillowBranches(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  x: number,
  y: number,
  mat: WillowMat,
  tones: TundraTones,
) {
  for (let i = 0; i < WILLOW_BRANCHES; i++) {
    const side = i < WILLOW_BRANCHES_TO_THE_LEFT ? -1 : 1,
      reach = randomBetween(random, 0.75, 1.15) * mat.halfWidth,
      rise = randomBetween(random, 0.3, 1.4),
      endX = x + side * reach,
      endY = y - rise;
    drawTaperedCurve(
      c,
      [x + side * 0.4, y - 0.1, x + side * reach * 0.5, y - rise * 0.1 - 0.4, endX, endY],
      0.22,
      tones.wood,
    );
    const shootX = endX - side * reach * 0.3;
    drawStem(c, tones.wood, 0.12, [
      shootX,
      endY + 0.2,
      endX - side * reach * 0.2,
      endY - 0.6,
      endX - side * reach * 0.1,
      endY - 1,
    ]);
  }
}

/** La couleur d'une feuille : rousse parfois, sombre à droite et en bas, claire en haut à gauche. */
function chooseLeafColor(random: VariantRandom, along: number, heightShare: number, tones: TundraTones) {
  if (random() < RUSTY_LEAF_SHARE) return tones.leaves[1 % tones.leaves.length];
  if (along > 0.4 || heightShare < 0.25) return tones.leafDark;
  if (along < -0.1 && heightShare > 0.55) return tones.light;
  return tones.leaves[random() < 0.5 ? 0 : tones.leaves.length - 1];
}

/** Les feuilles du tapis, de l'arrière (en haut) vers l'avant (en bas), chacune cernée d'un trait léger. */
function drawWillowLeaves(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  x: number,
  y: number,
  mat: WillowMat,
  tones: TundraTones,
) {
  const leaves = [];
  for (let i = 0; i < WILLOW_LEAVES; i++) {
    const along = randomBetween(random, -0.95, 0.95),
      top = mat.topAt(along),
      leafY = top + randomBetween(random, 0.1, 1) * (y - top) * 0.85;
    leaves.push({ along, x: x + along * mat.halfWidth, y: leafY, angle: randomBetween(random, -0.8, 0.8) });
  }
  leaves.sort((first, second) => first.y - second.y);
  for (const leaf of leaves) {
    c.fillStyle = chooseLeafColor(random, leaf.along, (y - leaf.y) / mat.height, tones);
    c.beginPath();
    c.ellipse(leaf.x, leaf.y, 0.44, 0.24, leaf.angle, 0, TAU);
    c.fill();
    c.strokeStyle = tones.ink;
    c.lineWidth = 0.07;
    c.globalAlpha = 0.45;
    c.beginPath();
    c.ellipse(leaf.x, leaf.y, 0.44, 0.24, leaf.angle, 0.2, 2.4);
    c.stroke();
    c.globalAlpha = 1;
  }
}

/** Saule nain couché : un tapis bas de petites feuilles sur des rameaux couchés, roux par endroits. */
export function drawDwarfWillow(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  x: number,
  y: number,
  tones: TundraTones,
) {
  const halfWidth = randomBetween(random, 3.4, 4),
    height = randomBetween(random, 2.2, 2.8);
  // le dessus du tapis tremble un peu à chaque mesure : il n'est jamais lisse
  const topAt = (along: number) => y - height * (1 - along * along) * randomBetween(random, 0.9, 1.05);
  const mat: WillowMat = { halfWidth, height, topAt };
  drawGroundShadow(c, x, y, halfWidth + 0.4, tones);
  paintWillowMound(c, x, y, mat, tones);
  drawWillowBranches(c, random, x, y, mat, tones);
  drawWillowLeaves(c, random, x, y, mat, tones);
  // contour à la plume, effilé, sur le côté droit du tapis
  const outline = [
    x + halfWidth * 0.1,
    topAt(0.1) - 0.1,
    x + halfWidth * 0.85,
    topAt(0.6) - 0.3,
    x + halfWidth * 0.98,
    y - 0.1,
  ];
  drawTaperedCurve(c, outline, 0.12, tones.ink);
}
