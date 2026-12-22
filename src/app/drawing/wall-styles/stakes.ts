/**
 * stakes
 * Les pieux des murailles de bois : rondins dressés, taillés en pointe et vus du dessus, piques plantées vers la
 * campagne, et planchers de planches clouées.
 */
import { TAU } from '../../core/constants.js';
import { shadeColor } from '../plazas/plaza-colors.js';
import { polarPoint, polygonShape } from '../plazas/plaza-geometry.js';
import type { PlazaPen } from '../plazas/plaza-pen.js';
import type { QuayStrip } from '../quays/quay-strip.js';
import { quayMaterial } from '../quays/quay-tones.js';
import { drawPlank } from '../quays/wood-pieces.js';
import type { Point } from '../sea-waves/wave-brush.js';

/** Faces de la pointe d'un pieu, et part de son rayon qu'elles couvrent. */
const TIP_FACES = 5;
const TIP_SHARE = 0.84;
/** Direction de la lumière, d'en haut à gauche. */
const LIGHT_ANGLE = -Math.PI * 0.75;
/** Écart entre deux pieux, en rayons : ils se touchent presque. */
const STAKE_SPACING = 1.86;
/** Grosseur d'un pieu, en part du rayon demandé : au moins, et en plus au hasard. */
const STAKE_SIZE_RANGE = [0.9, 0.24];
/** Piques : écart, longueur au-delà du mur, et distance du pied au bord du mur. */
const SPIKE_SPACING = 5.2;
const SPIKE_LENGTH = 5.6;
const SPIKE_FOOT_INSET = 1;
/** Une planche plus étroite n'est pas dessinée, au bout du plancher. */
const NARROWEST_PLANK = 0.6;
const NAIL_INSET = 0.8;

/** Un pieu vu du dessus : son tour, et les faces de sa pointe, plus claires du côté de la lumière. */
export function drawStake(pen: PlazaPen, x: number, y: number, radius: number, color: string) {
  const material = quayMaterial(shadeColor(color, pen.jitter(0.14))),
    turn = pen.random() * 0.8,
    step = TAU / TIP_FACES,
    tip = radius * TIP_SHARE;
  pen.drum(x, y, radius, material, 0.42);
  for (let face = 0; face < TIP_FACES; face++) {
    const angle = turn + face * step,
      lit = Math.cos(angle + step / 2 - LIGHT_ANGLE),
      start = polarPoint(angle, tip, x, y);
    pen.fillPolygon([[x, y], start, polarPoint(angle + step, tip, x, y)], shadeColor(material[1], 0.16 + lit * 0.16));
    pen.line([x, y], start, 0.17, pen.tones.hatch);
  }
  pen.fillDisc(x, y, 0.22, pen.tones.ink);
}

/** Une rangée de pieux serrés, à distance `across` du bord côté ville. */
export function drawStakeRow(strip: QuayStrip, across: number, radius: number, colors: string[]) {
  const { pen, length } = strip,
    count = Math.max(1, Math.round(length / (radius * STAKE_SPACING)));
  for (let i = 0; i < count; i++) {
    const size = STAKE_SIZE_RANGE[0] + pen.random() * STAKE_SIZE_RANGE[1],
      [x, y] = strip.pointAt(((i + 0.5) / count) * length, across + pen.jitter(0.5));
    drawStake(pen, x, y, radius * size, strip.pickTone(colors));
  }
}

/** Piques plantées au pied du mur, pointées vers la campagne ; pas devant une porte. */
export function drawSpikes(
  strip: QuayStrip,
  size: number,
  color: string,
  isGateway: (x: number, y: number) => boolean,
) {
  const { pen, length, width } = strip,
    count = Math.max(1, Math.round(length / (SPIKE_SPACING * size))),
    foot = width - SPIKE_FOOT_INSET * size;
  for (let i = 0; i < count; i++) {
    const along = ((i + 0.5) / count) * length,
      lean = pen.jitter(1.2) * size,
      place = (forward: number, out: number): Point => strip.pointAt(along + forward * size, foot + out * size);
    if (isGateway(...strip.pointAt(along, width / 2))) continue;
    const tipStart = SPIKE_LENGTH * 0.6,
      spike = [
        place(-0.7, 0),
        place(0.7, 0),
        place(0.55 + lean, tipStart),
        place(lean, SPIKE_LENGTH),
        place(-0.55 + lean, tipStart),
      ];
    pen.castShadow(polygonShape(spike), 1);
    strip.piece(spike, strip.tone(color), { outline: 0.42 });
    pen.line(spike[4], spike[2], 0.24);
    pen.line(place(-0.15, 0.4), place(lean * 0.6, 3), 0.2, pen.tones.hatch);
  }
}

/** Plancher de planches en travers, clouées à leurs deux bouts, entre deux distances au bord côté ville. */
export function layPlankFloor(strip: QuayStrip, start: number, end: number, colors: string[], plankWidth: number) {
  const { pen } = strip;
  for (let along = 0; along < strip.length; ) {
    const next = Math.min(strip.length, along + plankWidth * (0.85 + pen.random() * 0.3));
    if (next - along > NARROWEST_PLANK) {
      const from = start + pen.jitter(0.3),
        to = end + pen.jitter(0.3);
      drawPlank(strip, [along + 0.04, from, next - 0.04, to], strip.pickTone(colors));
      for (const across of [start + NAIL_INSET, end - NAIL_INSET])
        pen.fillDisc(...strip.pointAt((along + next) / 2, across), 0.2, pen.tones.ink);
    }
    along = next;
  }
}
