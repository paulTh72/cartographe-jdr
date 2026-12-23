/**
 * fishing-gear
 * Le matériel d'un port de pêche : filets à flotteurs qui sèchent sur des perches, et poissons pendus au séchoir.
 */
import { type Point, pointsAround, type Surface } from '../../ships/ship-surfaces.js';
import { SETTLEMENT_COLORS } from '../../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../../settlements/tools/settlement-pen.js';
import { surfaceBetween } from '../../settlements/tools/textures.js';
import { FISH_COLOR } from './goods.js';

const FLOAT_COLOR = '#d98a4a';
const NET_HEIGHT = 12;
/** Ce que le filet pend entre deux perches. */
const NET_SAG = 2.6;
/** Mailles : pas entre deux fils, penchant d'un fil et points le long d'un fil. */
const MESH_STEPS = 8;
const MESH_LEAN = 0.62;
const THREAD_POINTS = 6;
const FLOATS_PER_NET = 4;
const FISH_COUNT = 6;

/** Deux filets tendus entre trois perches, depuis (x, y), sur `width`. */
export function drawDryingNets(pen: SettlementPen, x: number, y: number, width: number) {
  for (const share of [0, 0.5, 1]) {
    const footY = y - share * 2;
    pen.post(
      [x + width * share, footY],
      [x + width * share + 0.4, footY - NET_HEIGHT - 1.5],
      1.9,
      1,
      SETTLEMENT_COLORS.wood,
    );
  }
  for (const start of [0, 0.5]) {
    const left = x + width * start,
      right = left + width / 2,
      leftY = y - start * 2,
      rightY = leftY - 1,
      flat = surfaceBetween(
        [left, leftY - NET_HEIGHT],
        [right, rightY - NET_HEIGHT],
        [right - 0.6, rightY - NET_SAG],
        [left + 0.6, leftY - NET_SAG],
      );
    drawNet(pen, (u, v) => {
      const [netX, netY] = flat(u, v);
      return [netX, netY + Math.sin(u * Math.PI) * (NET_SAG - v * 0.6)];
    });
  }
}

/** Un filet : voile d'ombre, mailles croisées, ralingues et flotteurs. */
function drawNet(pen: SettlementPen, at: Surface) {
  const edge = (v: number) => Array.from({ length: MESH_STEPS + 1 }, (_, i) => at(i / MESH_STEPS, v));
  pen.fill([...edge(0), ...edge(1).reverse()], pen.shadeColor(0.55));
  for (let i = -5; i <= MESH_STEPS; i++)
    for (const isRising of [true, false]) {
      const thread: Point[] = [];
      for (let step = 0; step <= THREAD_POINTS; step++) {
        const v = step / THREAD_POINTS,
          u = i / MESH_STEPS + MESH_LEAN * (isRising ? v : 1 - v);
        if (u >= 0 && u <= 1) thread.push(at(u, v));
      }
      if (thread.length > 1) pen.line(thread, 0.34, 0.8, 1);
    }
  pen.line(edge(0), 0.95, 1, 1);
  pen.line(edge(1), 0.6, 1, 1);
  for (let i = 0; i < FLOATS_PER_NET; i++) {
    const [floatX, floatY] = at((i + 0.5) / FLOATS_PER_NET, 0);
    pen.dot([floatX, floatY], 1.05);
    pen.dot([floatX - 0.1, floatY - 0.1], 0.7, pen.color(FLOAT_COLOR));
  }
}

/** Poissons pendus à une barre entre deux chevalets. */
export function drawFishRack(pen: SettlementPen, x: number, y: number) {
  for (const dx of [0, 13]) {
    pen.segment([x + dx - 2, y], [x + dx + 1, y - 9], 1);
    pen.segment([x + dx + 3, y - 0.6], [x + dx, y - 9], 1);
  }
  pen.segment([x - 1.5, y - 8.4], [x + 15.5, y - 8.8], 1.1);
  for (let i = 0; i < FISH_COUNT; i++) {
    const fish = pointsAround([x + 1.6 + i * 2.1, y], '0,-8.2 0.9,-6.6 0.35,-4 1.1,-2.9 -0.7,-2.9 -0.05,-4 -0.7,-6.6');
    pen.shape(fish, FISH_COLOR, { outline: 0.7, steps: 3 });
  }
}
