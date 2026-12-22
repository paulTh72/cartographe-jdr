/**
 * bridge-lifting
 * Le mécanisme d'un pont-levis à flèches : un portique, deux flèches au-dessus du tablier, leurs chaînes et leur
 * contrepoids.
 */
import { boxPoints, type Point, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointBetween, strokeBar } from '../../trade-houses/hand-shapes.js';
import { ironTone } from '../../trade-houses/pieces/crates.js';
import { IRON } from '../../trade-houses/trade-house-looks.js';
import type { TradeHouseScene } from '../../trade-houses/trade-house-scene.js';

/** Le portique et les flèches sont en l'air : leur ombre est longue, et détachée d'eux. */
const FRAME_RISE = 4.4;
const FRAME_SHADOW_START = 2.4;
const BEAM_WIDTH = 1.15;
const FRAME_WIDTH = 1.7;
/** Épaisseur du contrepoids, le long du pont. */
const COUNTERWEIGHT_DEPTH = 2.4;
/** Un maillon de chaîne : écart avec le suivant, et rayon. */
const LINK_STEP = 0.72;
const LINK_RADIUS = 0.33;
/** Les ferrures du tablier mobile. */
const STRAP_WIDTH = 0.7;
const STRAP_NAILS = 5;

/** Places du mécanisme le long du pont ; `halfSpread` : distance des flèches à l'axe du pont. */
export interface LiftingFrame {
  /** Portique, au bord de la culée. */
  postX: number;
  /** Bout des flèches, au-dessus du tablier mobile. */
  tipX: number;
  /** Contrepoids, au-dessus de la culée. */
  weightX: number;
  halfSpread: number;
  /** Là où les chaînes s'accrochent au tablier. */
  hookX: number;
  hookY: number;
}

/** Ajoute les ferrures clouées en travers du tablier mobile. */
export function addIronStraps(scene: TradeHouseScene, xs: number[], halfWidth: number) {
  const { pen } = scene;
  scene.addDetail(() => {
    for (const x of xs) {
      const strap = boxPoints(x, 0, STRAP_WIDTH, halfWidth * 2);
      pen.fill(strap, ironTone(pen));
      pen.outline(strap, pen.look.outlineWidth * 0.4);
      for (let i = 0; i < STRAP_NAILS; i++) {
        const y = halfWidth * ((2 * (i + 0.5)) / STRAP_NAILS - 1);
        pen.disc(x, y, 0.2, pen.ink(), 7);
        pen.disc(x - 0.05, y - 0.05, 0.09, shiftTone(IRON, 0.6), 5);
      }
    }
  });
}

/** Ajoute tout le mécanisme d'un côté : chaînes, flèches, contrepoids, puis portique. */
export function addLiftingFrame(scene: TradeHouseScene, frame: LiftingFrame) {
  const { postX, tipX, weightX, halfSpread, hookX, hookY } = frame,
    { pen } = scene,
    beams = [-1, 1].map((side) => ({ tip: [tipX, side * halfSpread] as Point, hook: [hookX, side * hookY] as Point }));
  scene.addDetail(() => beams.forEach(({ tip, hook }) => drawChain(pen, tip, hook)));
  scene.add({
    outlines: [
      ...beams.map(({ tip }) => boxPoints((tipX + weightX) / 2, tip[1], Math.abs(tipX - weightX), BEAM_WIDTH)),
      boxPoints(weightX, 0, COUNTERWEIGHT_DEPTH, halfSpread * 2 + 2),
      boxPoints(postX, 0, FRAME_WIDTH, hookY * 2 + 2),
    ],
    rise: FRAME_RISE,
    shadowStart: FRAME_SHADOW_START,
    draw: () => {
      for (const { tip } of beams) drawLiftingBeam(pen, tip, weightX);
      drawCounterweight(pen, weightX, halfSpread * 2 + 2);
      drawPortal(pen, postX, hookY);
    },
  });
}

/** Une flèche : la poutre, son veinage, et le fer qui coiffe son bout. */
function drawLiftingBeam(pen: SacredPen, tip: Point, weightX: number) {
  const [tipX, y] = tip,
    direction = Math.sign(weightX - tipX),
    cap = boxPoints(tipX + direction * 0.5, y, 1.1, BEAM_WIDTH + 0.35);
  strokeBar(pen, tip, [weightX, y], BEAM_WIDTH, shiftTone(pen.look.wood, 0.24), 0.62);
  pen.detail([tipX + direction * 2, y + 0.12], [weightX - direction * 2, y], 0.8, 0.5, 0.006);
  pen.detail([tipX + direction * 3, y - 0.22], [tipX + direction * 6, y - 0.18], 0.6, 0.45, 0.02);
  pen.fill(cap, ironTone(pen));
  pen.outline(cap, pen.look.outlineWidth * 0.45);
}

/** Le contrepoids : un coffre de bois cerclé de fer. */
function drawCounterweight(pen: SacredPen, x: number, width: number) {
  const chest = boxPoints(x, 0, COUNTERWEIGHT_DEPTH, width);
  pen.fill(chest, shiftTone(pen.look.wood, 0.05));
  for (const offset of [-0.4, 0.4]) pen.detail([x + offset, -width / 2], [x + offset, width / 2], 1.1, 0.75, 0.004);
  for (const share of [-0.3, 0.3]) {
    const band = boxPoints(x, width * share, COUNTERWEIGHT_DEPTH, 0.75);
    pen.fill(band, ironTone(pen));
    pen.outline(band, pen.look.outlineWidth * 0.35);
  }
  pen.shadeAcross(chest, x, 0, COUNTERWEIGHT_DEPTH, width);
  pen.outline(chest, pen.look.outlineWidth * 0.8);
}

/** Le portique vu du dessus : sa traverse, et le chapeau carré de ses deux montants. */
function drawPortal(pen: SacredPen, x: number, halfWidth: number) {
  const { wood, outlineWidth } = pen.look;
  strokeBar(pen, [x, -halfWidth], [x, halfWidth], FRAME_WIDTH, shiftTone(wood, 0.16), 0.7);
  for (const offset of [-0.35, 0.25])
    pen.detail([x + offset, -halfWidth + 1.5], [x + offset, halfWidth - 1.5], 0.8, 0.5);
  for (const side of [-1, 1]) {
    const cap = boxPoints(x, side * halfWidth, 2.5, 2.3);
    pen.fill(cap, shiftTone(wood, 0.34));
    pen.detail(cap[0], cap[2], 0.8, 0.6);
    pen.detail(cap[1], cap[3], 0.8, 0.6);
    pen.shadeAcross(cap, x, side * halfWidth, 2.5, 2.3);
    pen.outline(cap, outlineWidth * 0.75);
  }
}

/** Une chaîne tendue, maillon par maillon : un de face, un de profil. */
function drawChain(pen: SacredPen, from: Point, to: Point) {
  const count = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / LINK_STEP));
  for (let i = 0; i <= count; i++) {
    const [x, y] = pointBetween(from, to, i / count);
    pen.disc(x, y, LINK_RADIUS + 0.14, pen.ink(), 9);
    pen.disc(x, y, i % 2 ? LINK_RADIUS * 0.8 : LINK_RADIUS * 0.45, shiftTone(IRON, i % 2 ? 0.45 : -0.2), 8);
  }
}
