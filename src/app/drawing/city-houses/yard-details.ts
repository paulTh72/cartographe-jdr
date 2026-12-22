/**
 * yard-details
 * Ce qui entoure une maison : cour pavée, potager, terrasse, voile tendue, tonneaux, caisses, buissons et marches.
 */
import { TAU } from '../../core/constants.js';
import type { RoundPart, SmallPart, YardPart } from './house-parts.js';
import { boxPoints, type HousePen, type Point, roundPoints, shiftTone } from './house-pen.js';

/** Un pavé de cour : largeur et profondeur. */
const PAVING_STONE = { width: 2.3, height: 1.7 };
/** Écart entre deux rangs de légumes. */
const GARDEN_ROW = 1.5;
/** Écart entre deux poteaux du bord d'une terrasse. */
const DECK_POST_STEP = 3.4;
/** Toile des voiles tendues. */
const CANVAS_COLOR = '#efe2ba';
const BUSH_POINTS = 22;

/** Cour dallée, en rangs décalés. */
export function drawPaving(pen: HousePen, { x, y, width, height }: YardPart) {
  const { stone, outlineWidth } = pen.look,
    left = x - width / 2,
    top = y - height / 2,
    ground = boxPoints(x, y, width, height);
  pen.fill(ground, shiftTone(stone, 0.12));
  for (let v = top, row = 0; v < top + height - 0.3; v += PAVING_STONE.height, row++)
    for (let u = left - (row % 2); u < left + width - 0.2; u += PAVING_STONE.width) {
      const start = Math.max(u, left) + 0.1,
        end = Math.min(u + PAVING_STONE.width, left + width) - 0.1,
        bottom = Math.min(v + PAVING_STONE.height, top + height) - 0.1;
      if (end - start < 0.2) continue;
      const slab = boxPoints((start + end) / 2, (v + 0.1 + bottom) / 2, end - start, bottom - v - 0.1);
      pen.fill(slab, shiftTone(stone, pen.random(-0.12, 0.22)));
      pen.detail(slab[2], slab[3], 1, 0.6);
      pen.detail(slab[1], slab[2], 1, 0.5);
    }
  pen.outline(ground, outlineWidth * 0.6);
}

/** Potager : des rangs de légumes. */
export function drawGarden(pen: HousePen, { x, y, width, height }: YardPart) {
  const { leaf, outlineWidth } = pen.look,
    left = x - width / 2 + 0.4,
    right = x + width / 2 - 0.4,
    ground = boxPoints(x, y, width, height);
  pen.fill(ground, shiftTone(leaf, 0.3));
  for (let row = y - height / 2 + 0.9; row < y + height / 2 - 0.2; row += GARDEN_ROW) {
    pen.stroke([left, row], [right, row], 0.5, shiftTone(leaf, -0.18), 0.01);
    for (let u = left + 0.3; u < right; u += pen.random(0.7, 1.2))
      pen.stroke([u - 0.25, row + 0.2], [u + 0.2, row - 0.35], 0.24, pen.ink(0.6), 0.3);
  }
  pen.outline(ground, outlineWidth * 0.45);
}

/** Terrasse de planches, avec les poteaux de sa rambarde. */
export function drawDeck(pen: HousePen, { x, y, width, height, hasLongPlanks }: YardPart) {
  const { wood, outlineWidth } = pen.look,
    floor = boxPoints(x, y, width, height),
    reach = (hasLongPlanks ? height : width) / 2;
  pen.fill(floor, shiftTone(wood, 0.25));
  pen.inside(floor, () => {
    for (let offset = -reach; offset < reach; offset += pen.random(0.9, 1.3)) {
      const plank = hasLongPlanks ? boxPoints(x, y + offset, width, 1) : boxPoints(x + offset, y, 1, height);
      if (pen.chance(0.4)) pen.fill(plank, shiftTone(wood, pen.random(0.05, 0.4)));
      pen.detail(plank[0], hasLongPlanks ? plank[1] : plank[3], 1.1, 0.75, 0.008);
    }
  });
  pen.outline(floor, outlineWidth * 0.7);
  const postCount = Math.max(1, Math.round(width / DECK_POST_STEP));
  for (let i = 0; i <= postCount; i++)
    for (const side of [-1, 1]) {
      const postX = x - width / 2 + (width * i) / postCount,
        postY = y + (side * height) / 2;
      pen.disc(postX, postY, 0.52, pen.ink());
      pen.disc(postX - 0.08, postY - 0.08, 0.28, shiftTone(wood, 0.3), 8);
    }
}

/** Voile tendue devant la porte, avec ses plis. */
export function drawAwning(pen: HousePen, { x, y, width, height }: YardPart) {
  const top = y - height / 2,
    bottom = y + height / 2,
    sail: Point[] = [
      [x - width / 2, top],
      [x + width / 2, top + 0.4],
      [x + width / 2 - 0.7, bottom],
      [x, bottom - 0.8],
      [x - width / 2 + 0.5, bottom + 0.3],
    ];
  pen.castShadow(sail, 1.8);
  pen.fill(sail, shiftTone(CANVAS_COLOR, 0.1));
  pen.inside(sail, () => {
    for (let fold = -2; fold <= 2; fold++) {
      const topX = x + (fold * width) / 5,
        bottomX = x + (fold * width) / 5.6;
      pen.stroke([topX, top], [bottomX, bottom], 0.22, pen.ink(0.6), 0.05);
      pen.stroke([topX + 0.5, top], [bottomX + 0.5, bottom], 0.8, pen.shade(0.13), 0.05);
    }
  });
  pen.outline(sail, pen.look.outlineWidth * 0.75);
}

/** Buisson : boule de feuilles dentelée. */
export function drawBush(pen: HousePen, { x, y, radius }: RoundPart) {
  const { leaf, outlineWidth } = pen.look,
    crown = roundPoints(0, 0, radius, BUSH_POINTS).map(([dx, dy], i): Point => {
      const reach = (i % 2 ? 0.86 : 1.08) * pen.random(0.92, 1.08);
      return [x + dx * reach, y + dy * reach];
    });
  pen.castShadow(crown, 0.9, 0.8);
  pen.fill(crown, leaf);
  pen.disc(x + pen.light[0] * radius * 0.35, y + pen.light[1] * radius * 0.35, radius * 0.55, shiftTone(leaf, 0.16));
  for (let i = 0; i < 9; i++) {
    const angle = pen.random(0, TAU),
      reach = radius * pen.random(0.15, 0.75),
      from: Point = [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach],
      to: Point = [x + Math.cos(angle + 0.5) * reach * 1.15, y + Math.sin(angle + 0.5) * reach * 1.15];
    pen.stroke(from, to, 0.2, pen.ink(0.6), 0.4);
  }
  pen.outline(crown, outlineWidth * 0.5);
}

/** Tonneau debout. */
export function drawBarrel(pen: HousePen, { x, y, radius }: RoundPart) {
  const { wood, outlineWidth } = pen.look,
    rim = roundPoints(x, y, radius, 14);
  pen.castShadow(rim, 0.9);
  pen.fill(rim, shiftTone(wood, 0.05));
  pen.disc(x - 0.15, y - 0.15, radius * 0.68, shiftTone(wood, 0.3));
  for (const offset of [-0.4, 0, 0.4])
    pen.stroke([x - radius * 0.6, y + offset * radius], [x + radius * 0.6, y + offset * radius], 0.14, pen.ink(0.7));
  pen.outline(rim, outlineWidth * 0.55);
}

/** Caisse, avec ses planches en croix. */
export function drawCrate(pen: HousePen, { x, y, width, height, angle }: SmallPart) {
  pen.placed(x, y, angle, () => {
    const lid = boxPoints(0, 0, width, height);
    pen.castShadow(lid, 0.9);
    pen.fill(lid, shiftTone(pen.look.wood, 0.22));
    pen.stroke(lid[0], lid[2], 0.24, pen.ink(0.8));
    pen.stroke(lid[3], lid[1], 0.24, pen.ink(0.8));
    pen.outline(lid, pen.look.outlineWidth * 0.6);
    pen.outline(boxPoints(0, 0, width * 0.7, height * 0.7), 0.16);
  });
}

/** Trois marches de pierre devant la porte. */
export function drawSteps(pen: HousePen, { x, y, width }: SmallPart) {
  for (let i = 2; i >= 0; i--) {
    const step = boxPoints(x, y + i * 0.75, width + i * 0.5, 1);
    pen.fill(step, shiftTone(pen.look.stone, 0.25 - i * 0.12));
    pen.outline(step, pen.look.outlineWidth * 0.5);
  }
}
