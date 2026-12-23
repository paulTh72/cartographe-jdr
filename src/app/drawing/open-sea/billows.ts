/**
 * billows
 * Les volutes : panache de fumée ou de vapeur en touffes bosselées, et banc de brume festonné dont le pied se perd.
 */
import { smoothCurve, spiralPoints } from '../sea-waves/wave-brush.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { type Point } from '../ships/ship-surfaces.js';

/** Une touffe d'un panache : centre et rayon. */
type Puff = [x: number, y: number, radius: number];

/** Bosses autour d'une touffe, leur relief en part du rayon, et points du contour. */
const PUFF_BUMPS = 7;
const PUFF_RELIEF = 0.17;
const PUFF_STEPS = 56;
/** Contour d'une touffe : du flanc gauche au flanc droit en passant par le haut, en parts de tour. */
const PUFF_LINE_START = 0.42;
const PUFF_LINE_LENGTH = 0.68;
/** Une bosse sur ce nombre s'enroule en volute, sur un banc de brume. */
const CURL_EVERY = 2;

/** Lit des touffes écrites « x,y,rayon », de l'arrière vers l'avant. */
function readPuffs(written: string): Puff[] {
  return written.split(' ').map((puff) => puff.split(',').map(Number) as Puff);
}

/** Panache de touffes bosselées ; chacune couvre celles qui sont écrites avant elle. */
export function drawPuffs(pen: SettlementPen, written: string, hexColor: string, shade = 0.8) {
  const puffs = readPuffs(written),
    blobs = puffs.map((puff) => puffOutline(pen, puff));
  // Le trait extérieur d'abord, sous toutes les touffes : il ne reste que le tour du panache.
  for (const blob of blobs) pen.line([...blob, blob[0]], 2, 1, 1);
  blobs.forEach((blob, i) => drawPuff(pen, puffs[i], blob, pen.color(hexColor), shade));
}

/** Contour bosselé d'une touffe, comme un chou-fleur. */
function puffOutline(pen: SettlementPen, [x, y, radius]: Puff): Point[] {
  const phase = pen.random(0, Math.PI),
    squash = pen.random(0.86, 0.98);
  return Array.from({ length: PUFF_STEPS }, (_, i): Point => {
    const angle = (i / PUFF_STEPS) * Math.PI * 2,
      bump = Math.abs(Math.sin((angle * PUFF_BUMPS) / 2 + phase + 0.35 * Math.sin(angle * 2))),
      reach = radius * (1 - PUFF_RELIEF + PUFF_RELIEF * 1.5 * bump);
    return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * squash];
  });
}

/** Une touffe : couleur, ombre fondue en bas à droite, trait du dessus et boucles dans le creux. */
function drawPuff(pen: SettlementPen, [x, y, radius]: Puff, blob: Point[], color: string, shade: number) {
  const { context } = pen,
    volume = context.createLinearGradient(x - radius * 0.7, y - radius * 0.9, x + radius * 0.6, y + radius);
  volume.addColorStop(0.25, pen.shadeColor(0));
  volume.addColorStop(1, pen.shadeColor(shade));
  pen.fill(blob, color);
  pen.fill(blob, volume);
  const start = Math.round(PUFF_LINE_START * PUFF_STEPS),
    crest = Array.from({ length: Math.round(PUFF_LINE_LENGTH * PUFF_STEPS) }, (_, i) => blob[(start + i) % PUFF_STEPS]);
  pen.line(crest, 0.85, 0.85, 1);
  for (const [dx, dy, size, turn] of [
    [0.18, 0.12, 0.5, 0.2],
    [-0.34, 0.3, 0.32, 1.9],
    [0.3, -0.4, 0.26, 3.4],
  ])
    if (radius * size > 1.1)
      pen.line(arcAround([x + dx * radius, y + dy * radius], radius * size, turn, turn + 2.1), 0.55, 0.6, 1);
}

/** Points d'un arc de cercle. */
function arcAround([x, y]: Point, radius: number, from: number, to: number): Point[] {
  return Array.from({ length: 11 }, (_, i): Point => {
    const angle = from + ((to - from) * i) / 10;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  });
}

/** Un banc de brume : milieu de son pied, demi-largeur, hauteur et opacité. */
export interface MistBank {
  x: number;
  y: number;
  halfWidth: number;
  height: number;
  lobes: number;
  alpha?: number;
}

/** Banc de brume : dessus festonné, volutes à la plume, et pied qui se perd dans la mer. */
export function drawMistBank(pen: SettlementPen, bank: MistBank, hexColor: string) {
  const { x, y, halfWidth, height, alpha = 0.95 } = bank,
    lobes = mistLobes(pen, bank),
    top = y - height * 1.5;
  pen.drawFaded(
    () => {
      pen.fill(
        [...lobes.flat(), [x + halfWidth, y + height * 0.4], [x - halfWidth, y + height * 0.4]],
        pen.color(hexColor),
      );
      lobes.forEach((lobe, i) => {
        pen.clipTo(lobe, () => pen.fill(lobe, pen.light(0.4)));
        pen.line(lobe, 1.05, 0.95, 1);
        if (i % CURL_EVERY === 0) drawMistCurl(pen, lobe);
      });
      for (let i = 0; i < halfWidth / 7; i++) drawMistStreak(pen, bank);
    },
    {
      from: [0, top],
      to: [0, y + height * 0.4],
      stops: [
        [0, alpha],
        [0.5, alpha],
        [0.72, alpha * 0.5],
        [0.88, alpha * 0.14],
        [1, 0],
      ],
    },
  );
}

/** Les festons du dessus, de largeurs inégales, plus hauts vers le milieu. */
function mistLobes(pen: SettlementPen, { x, y, halfWidth, height, lobes }: MistBank): Point[][] {
  const ends = Array.from(
      { length: lobes + 1 },
      (_, i) => -1 + (2 * (i + (i > 0 && i < lobes ? pen.random(-0.3, 0.3) : 0))) / lobes,
    ),
    levelAt = (share: number) => y - height * Math.max(0, 1 - share ** 2) ** 0.55;
  return ends.slice(1).map((end, i) => {
    const start = ends[i],
      bulge = (end - start) * halfWidth * pen.random(0.34, 0.5);
    return Array.from({ length: 13 }, (_, step): Point => {
      const share = start + ((end - start) * step) / 12;
      return [x + share * halfWidth, levelAt(share) - bulge * Math.sin((Math.PI * step) / 12) ** 0.7];
    });
  });
}

/** Volute qui prolonge un feston et s'enroule sous lui. */
function drawMistCurl(pen: SettlementPen, lobe: Point[]) {
  const [startX, startY] = lobe[0],
    [endX, endY] = lobe[lobe.length - 1],
    radius = Math.min(4.2, (endX - startX) * 0.3),
    curl = spiralPoints(endX - radius, endY + radius * 0.1, radius, 0, 1.45, 1, 0.84, 26);
  pen.taperedLine(curl, 0.9 * pen.inkWidth, pen.ink(0.8), 0.3, 1);
  if (radius > 2.6)
    pen.line(
      [
        [startX + radius * 0.5, startY + radius],
        [startX + radius, startY - radius * 0.2],
        [startX + radius * 2, startY - radius * 0.5],
      ],
      0.55,
      0.55,
      5,
    );
}

/** Filet de brume couché, dans l'épaisseur du banc. */
function drawMistStreak(pen: SettlementPen, { x, y, halfWidth, height }: MistBank) {
  const middle = x + pen.random(-0.7, 0.7) * halfWidth,
    level = y - height * pen.random(0.05, 0.5),
    length = pen.random(4, 9);
  const streak = smoothCurve(
    [
      [middle - length, level + 0.4],
      [middle - length * 0.3, level - 0.7],
      [middle + length * 0.4, level + 0.5],
      [middle + length, level - 0.2],
    ],
    5,
  );
  pen.taperedLine(streak, 1.1, pen.shadeColor(0.8), 0.05, 1);
}
