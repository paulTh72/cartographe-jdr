/**
 * fire
 * Le feu des forges et des brasseries : braises, foyer de pierre, grosse cheminée, haut fourneau et fumée.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { cssColor, rgbOf } from '../../ships/ship-tones.js';
import { pointAround, roughRound, strokeLine } from '../hand-shapes.js';
import { IRON } from '../trade-house-looks.js';
import type { TradeHouseScene } from '../trade-house-scene.js';

/** Nombre de braises dans un feu, et rayon de sa lueur en part du sien. */
const EMBERS = 11;
const GLOW_REACH = 2.5;
/** Petites pierres d'un foyer ou d'une cheminée : hauteur d'un rang, et longueur d'une pierre. */
const STONE_ROW = 1.2;
const STONE_LENGTH: Point = [1.2, 2.4];
/** Épaisseur des murs d'une grosse cheminée. */
const CHIMNEY_WALL = 0.85;
/** Haut fourneau : ses étages, du bas vers le haut (rayon en part du premier, éclaircissement), et la largeur d'un rang. */
const FURNACE_TIERS: [number, number][] = [
  [1, -0.08],
  [0.8, 0.08],
  [0.62, 0.22],
];
const FURNACE_RING = 0.2;
/** Volutes de la fumée, de la cheminée vers le bout : place le long du vent, écart, rayon. */
const SMOKE_PUFFS: [number, number, number][] = [
  [0.7, 0, 0.85],
  [2.2, -0.45, 1.25],
  [4, 0.35, 1.65],
  [6.1, -0.35, 1.9],
  [8.2, 0.5, 1.5],
];
/** Le vent pousse la fumée vers le haut à droite de la carte : son angle depuis la direction de la lumière. */
const WIND_FROM_LIGHT = Math.PI / 2 + 0.25;
const SMOKE_ALPHA = 0.72;

/** Un feu de braises et sa lueur. */
function drawEmbers(pen: SacredPen, x: number, y: number, radius: number) {
  const { flames } = pen.accents,
    { isGrey } = pen.look;
  if (!isGrey) {
    const glow = pen.context.createRadialGradient(x, y, radius * 0.3, x, y, radius * GLOW_REACH),
      flame = rgbOf(flames[0]);
    glow.addColorStop(0, cssColor(flame, 0.5));
    glow.addColorStop(1, cssColor(flame, 0));
    pen.context.fillStyle = glow;
    pen.context.fillRect(
      x - radius * GLOW_REACH,
      y - radius * GLOW_REACH,
      2 * radius * GLOW_REACH,
      2 * radius * GLOW_REACH,
    );
  }
  pen.fill(roughRound(pen, x, y, radius, radius, 18, 0.08), pen.ink(0.86));
  for (let i = 0; i < EMBERS; i++) {
    const [emberX, emberY] = pointAround(x, y, pen.random(0, TAU), radius * 0.72 * Math.sqrt(pen.random())),
      size = radius * pen.random(0.16, 0.3);
    pen.fill(roughRound(pen, emberX, emberY, size, size * 0.8, 6, 0.2), flames[Math.floor(pen.random(0, 2))]);
  }
  pen.fill(roughRound(pen, x, y, radius * 0.34, radius * 0.3, 8, 0.15), flames[2]);
}

/** Un petit massif de pierres irrégulières. */
function drawSmallStones(pen: SacredPen, x: number, y: number, width: number, height: number) {
  const { stone } = pen.look,
    [left, right, bottom] = [x - width / 2, x + width / 2, y + height / 2];
  pen.inside(boxPoints(x, y, width, height), () => {
    for (let top = y - height / 2; top < bottom; top += STONE_ROW)
      for (let start = left - pen.random(0, 1.2); start < right; ) {
        const end = start + pen.random(...STONE_LENGTH),
          middle = top + STONE_ROW / 2;
        pen.fill(
          boxPoints((start + end) / 2, middle, end - start, STONE_ROW),
          shiftTone(stone, pen.random(-0.12, 0.2)),
        );
        pen.detail([start, top + STONE_ROW], [end, top + STONE_ROW], 1, 0.55);
        pen.detail([end, top], [end, top + STONE_ROW], 1, 0.5);
        start = end;
      }
  });
}

/** Ajoute un foyer de forge à ciel ouvert. */
export function addHearth(scene: TradeHouseScene, x: number, y: number, width: number, height: number) {
  const { pen } = scene,
    base = boxPoints(x, y, width, height),
    size = Math.min(width, height);
  const draw = () => {
    drawSmallStones(pen, x, y, width, height);
    pen.outline(base, pen.look.outlineWidth * 0.7);
    pen.disc(x, y, size * 0.38, pen.shade(0.5), 14);
    drawEmbers(pen, x, y, size * 0.33);
  };
  scene.add({ outlines: [base], rise: 1.2, draw });
}

/** Ajoute une grosse cheminée carrée, le feu visible au fond. */
export function addBigChimney(scene: TradeHouseScene, x: number, y: number, size: number) {
  const { pen } = scene,
    { outlineWidth } = pen.look,
    stack = boxPoints(x, y, size, size),
    flue = boxPoints(x, y, size - 2 * CHIMNEY_WALL, size - 2 * CHIMNEY_WALL);
  const draw = () => {
    drawSmallStones(pen, x, y, size, size);
    pen.shadeAcross(stack, x, y, size, size);
    pen.outline(stack, outlineWidth * 0.85);
    pen.fill(flue, pen.ink(0.92));
    pen.outline(flue, outlineWidth * 0.45);
    drawEmbers(pen, x, y, size * 0.24);
  };
  scene.add({ outlines: [stack], rise: 3.2, draw });
}

/** Ajoute un haut fourneau : une tour de pierre qui se resserre, cerclée de fer, le feu dans sa gueule. */
export function addBlastFurnace(scene: TradeHouseScene, x: number, y: number, radius: number) {
  const { pen } = scene;
  const draw = () => {
    FURNACE_TIERS.forEach(([share, lightness], tier) => {
      const wall = roundPoints(x, y, radius * share, 24);
      if (tier) pen.castShadow(wall, 0.8);
      pen.fill(wall, shiftTone(pen.look.stone, lightness));
      drawFurnaceStones(pen, x, y, radius, share, lightness);
      pen.shadeAcross(wall, x, y, 2 * radius * share, 2 * radius * share, 0.8);
      pen.outline(wall, pen.look.outlineWidth * (tier ? 0.5 : 1));
    });
    const hoop = roundPoints(x, y, radius * 0.83, 24);
    strokeLine(pen, [...hoop, hoop[0]], 0.5, shiftTone(IRON, -0.1));
    drawEmbers(pen, x, y, radius * 0.42);
  };
  scene.add({ outlines: [roundPoints(x, y, radius, 24)], rise: 5, draw });
}

/** Les pierres d'un étage du haut fourneau, en couronne. */
function drawFurnaceStones(pen: SacredPen, x: number, y: number, radius: number, share: number, lightness: number) {
  const outer = radius * share,
    inner = radius * (share - FURNACE_RING),
    count = Math.round(outer * 4.2);
  for (let i = 0; i < count; i++) {
    const from = ((i + share * 3) / count) * TAU,
      to = from + TAU / count,
      stone = [
        pointAround(x, y, from, outer),
        pointAround(x, y, to, outer),
        pointAround(x, y, to, inner),
        pointAround(x, y, from, inner),
      ];
    pen.fill(stone, shiftTone(pen.look.stone, lightness + pen.random(-0.12, 0.14)));
    pen.detail(stone[0], stone[3], 1, 0.65);
  }
}

/** Ajoute une fumée ourlée qui part de (x, y), poussée par le même vent sur toute la carte. */
export function addSmoke(scene: TradeHouseScene, x: number, y: number, scale: number) {
  const { pen, look } = scene;
  scene.addDetail(() => {
    const wind = Math.atan2(pen.light[1], pen.light[0]) + WIND_FROM_LIGHT;
    pen.placed(x, y, wind, () => {
      const puffs = SMOKE_PUFFS.map((puff) => puff.map((length) => length * scale)),
        lobes = puffs.map(([puffX, puffY, radius]) => roughRound(pen, puffX, puffY, radius, radius * 0.9, 14, 0.05));
      pen.context.save();
      pen.context.globalAlpha = SMOKE_ALPHA;
      // tous les contours d'abord : les volutes se fondent en une seule fumée
      for (const lobe of lobes) pen.outline(lobe, 0.34);
      for (const lobe of lobes) pen.fill(lobe, look.smoke);
      pen.context.restore();
      puffs.forEach(([puffX, puffY, radius]) => drawSmokeCurl(pen, puffX, puffY, radius));
    });
  });
}

/** Le creux ombré d'une volute, et la boucle de plume qui l'enroule. */
function drawSmokeCurl(pen: SacredPen, x: number, y: number, radius: number) {
  const start = pen.random(-2.6, -1.6),
    curl = Array.from({ length: 5 }, (_, i) => pointAround(x, y, start + i * 0.55, radius * (0.72 - i * 0.09)));
  pen.fill(
    roughRound(pen, x + radius * 0.15, y + radius * 0.3, radius * 0.68, radius * 0.5, 12, 0.08),
    pen.shade(0.13),
  );
  strokeLine(pen, curl, 0.2, pen.ink(0.6));
}
