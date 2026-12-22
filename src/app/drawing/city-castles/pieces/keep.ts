/**
 * keep
 * Le donjon carré, avec ses tourelles d'angle, et le châtelet d'entrée qui barre l'enceinte.
 */
import { boxPoints, type Point } from '../../city-houses/house-pen.js';
import { roof } from '../../city-houses/house-parts.js';
import { drawRoof } from '../../city-houses/roof-drawing.js';
import { insetPolygon } from '../castle-geometry.js';
import type { CastleRoof } from '../castle-looks.js';
import { type CastleScene, shiftHex } from '../castle-scene.js';
import { crownPolygon, drawMerlon, type MerlonShape, SQUARE_MERLON } from './battlements.js';
import { drawFlag } from './flag.js';
import { addSpire, addTower, drawHatch } from './towers.js';

export interface KeepOptions {
  /** Toit au milieu des créneaux ; sans lui, une terrasse. */
  roof?: CastleRoof;
  height: number;
  merlonShape: MerlonShape;
  hasFlag: boolean;
  /** Rayon des tourelles d'angle ; 0 : aucune. */
  turretRadius: number;
  /** Toit des tourelles ; sans lui, des terrasses crénelées. */
  turretRoof?: CastleRoof;
}

const DEFAULT_KEEP: KeepOptions = { height: 8, merlonShape: 'square', hasFlag: false, turretRadius: 0 };
/** Ombre du donjon sur ce qui l'entoure. */
const KEEP_SHADOW = 2.6;
/** Largeur de la couronne, et du passage entre les créneaux et le toit, des deux côtés. */
const CROWN_WIDTH = 1.7;
const ROOF_MARGIN = 5;
/** Le châtelet dépasse du passage, des deux côtés ensemble. */
const GATEHOUSE_MARGIN = 3;
const GATEHOUSE_HEIGHT = 3.6;

/** Ajoute un donjon carré centré en (x, y). */
export function addKeep(
  scene: CastleScene,
  x: number,
  y: number,
  width: number,
  height: number,
  options: Partial<KeepOptions> = {},
) {
  const keep = { ...DEFAULT_KEEP, ...options },
    outline = boxPoints(x, y, width, height);
  scene.standing(outline, keep.height, () => {
    drawKeepWalls(scene, outline, keep.merlonShape);
    if (keep.roof) {
      const isWide = width >= height,
        [length, depth] = isWide ? [width, height] : [height, width];
      scene.pen.castShadow(boxPoints(x, y, width - ROOF_MARGIN, height - ROOF_MARGIN), 1);
      drawRoof(
        scene.pens[keep.roof],
        roof(x, y, length - ROOF_MARGIN, depth - ROOF_MARGIN, {
          angle: isWide ? 0 : Math.PI / 2,
          start: 'hip',
          end: 'hip',
        }),
      );
    } else drawHatch(scene, x + width * 0.15, y + height * 0.12, 2.4);
    if (keep.hasFlag) drawFlag(scene, x, y);
  });
  if (!keep.turretRadius) return;
  for (const [cornerX, cornerY] of outline) addTurret(scene, cornerX, cornerY, keep);
}

function addTurret(scene: CastleScene, x: number, y: number, keep: KeepOptions) {
  const { height, merlonShape, turretRadius, turretRoof } = keep;
  if (turretRoof) addSpire(scene, x, y, turretRadius, { roof: turretRoof, tone: 1, height });
  else addTower(scene, x, y, turretRadius, { merlonLength: 1.4, height, merlonShape });
}

/** Murs du donjon vus du dessus : côté haut éclairé, côtés droit et bas à l'ombre, puis les créneaux. */
function drawKeepWalls(scene: CastleScene, outline: Point[], shape: MerlonShape) {
  const { pen, look } = scene,
    inner = insetPolygon(outline, CROWN_WIDTH);
  pen.castShadow(outline, KEEP_SHADOW);
  scene.layStones(outline, shiftHex(look.wall, -0.12), { rowHeight: 1.5, stoneLength: 2.3, jointAlpha: 0.5 });
  const facings: Point[] = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  facings.forEach((facing, i) => {
    const next = (i + 1) % 4,
      shadow = pen.shadowOf(...facing),
      tone = shadow > 0.5 ? pen.shade((shadow - 0.5) * 0.4) : `rgba(255,250,235,${(0.5 - shadow) * 0.4})`;
    pen.fill([outline[i], outline[next], inner[next], inner[i]], tone);
  });
  scene.thinOutline(inner, 0.6);
  pen.outline(outline);
  crownPolygon(scene, outline, { ...SQUARE_MERLON, shape });
}

/** Ajoute le châtelet au-dessus d'un passage large de `width`, de `top` (côté cour) à `bottom` (côté ville). */
export function addGatehouse(scene: CastleScene, x: number, top: number, bottom: number, width: number) {
  const middle = (top + bottom) / 2,
    outline = boxPoints(x, middle, width + GATEHOUSE_MARGIN, bottom - top);
  scene.standing(outline, GATEHOUSE_HEIGHT, () => {
    scene.layStones(outline, shiftHex(scene.look.wall, -0.02), { rowHeight: 1.5, stoneLength: 2, jointAlpha: 0.55 });
    scene.thinOutline(outline, 0.8);
    const merlonReach = width / 2 + 0.3,
      merlon = { ...SQUARE_MERLON, length: 1.6, depth: 1.4 };
    for (const share of [-1.05, -0.36, 0.36, 1.05]) drawMerlon(scene, x + share * merlonReach, bottom - 0.8, 0, merlon);
    drawHatch(scene, x, middle - 0.7, 1.9);
  });
}
