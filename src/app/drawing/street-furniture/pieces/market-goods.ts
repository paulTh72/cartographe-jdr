/**
 * market-goods
 * Les marchandises des étals, rangées dans un rectangle autour de (0, 0) : fruits, poissons, étoffes, pains, pots,
 * fromages et armes.
 */
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { IRON } from '../../trade-houses/trade-house-looks.js';
import type { FurnitureScene } from '../furniture-scene.js';
import { drawRimmedDisc, smoothClosed } from '../shape-tools.js';

export type MarketGoods = 'fruits' | 'fish' | 'fabrics' | 'breads' | 'pots' | 'cheeses' | 'weapons';

/** Dessine des marchandises sur `width` × `height`. */
type DrawGoods = (scene: FurnitureScene, width: number, height: number) => void;

/** Largeur que prend chaque marchandise. */
const CRATE_WIDTH = 2.6;
const FISH_WIDTH = 1.35;
const FABRIC_WIDTH = 1.5;
const POT_WIDTH = 1.7;
const CHEESE_WIDTH = 1.9;
const WEAPON_WIDTH = 1.8;
/** Fruits et pains par unité de surface. */
const FRUITS_PER_AREA = 1.5;
const BREADS_PER_AREA = 0.48;
/** Au-delà de cette profondeur, un rang de pots ou de fromages se partage en deux. */
const ROW_DEPTH = 2.9;
const CLOTH_GLINT = 'rgba(255,250,232,.45)';

/** Appelle `place` pour chaque marchandise d'un rang, avec sa place en x et la largeur dont elle dispose. */
function alongRow(width: number, itemWidth: number, place: (x: number, rank: number, room: number) => void) {
  const count = Math.max(2, Math.round(width / itemWidth)),
    room = width / count;
  for (let rank = 0; rank < count; rank++) place(-width / 2 + room * (rank + 0.5), rank, room);
}

/** Partage en deux rangs, autant de fois qu'il faut pour remplir un étal profond. */
const inRows = (drawRow: DrawGoods): DrawGoods => {
  const drawRows: DrawGoods = (scene, width, height) => {
    if (height <= ROW_DEPTH) return drawRow(scene, width, height);
    for (const side of [-1, 1])
      scene.pen.placed(side * 0.1, (side * height) / 4, 0, () => drawRows(scene, width - 0.4, height / 2));
  };
  return drawRows;
};

/** Un fruit rond, cerné, avec son reflet. */
export function drawFruit(pen: SacredPen, x: number, y: number, radius: number, color: string) {
  const [lightX, lightY] = pen.light;
  drawRimmedDisc(pen, x, y, radius, 0.1, shiftTone(color, pen.random(-0.1, 0.18)));
  pen.disc(x + lightX * radius * 0.36, y + lightY * radius * 0.36, radius * 0.33, shiftTone(color, 0.6), 6);
}

const drawFruits: DrawGoods = ({ pen, look }, width, height) =>
  alongRow(width, CRATE_WIDTH, (x, rank, room) => {
    const crate = boxPoints(x, 0, room - 0.35, height - 0.4),
      color = look.fruits[rank % look.fruits.length];
    pen.fill(crate, shiftTone(pen.look.wood, -0.15));
    for (let i = 0; i < room * height * FRUITS_PER_AREA; i++) {
      const fruitX = x + pen.random(-0.5, 0.5) * (room - 1.1),
        fruitY = pen.random(-0.5, 0.5) * (height - 1.1);
      drawFruit(pen, fruitX, fruitY, 0.36, color);
    }
    pen.outline(crate, 0.26);
  });

const drawFish: DrawGoods = ({ pen, look }, width, height) => {
  const half = height * 0.42,
    body = smoothClosed(
      [
        [-half, 0],
        [-half * 0.3, -0.45],
        [half * 0.5, -0.32],
        [half, -0.5],
        [half * 0.8, 0],
        [half, 0.5],
        [half * 0.5, 0.32],
        [-half * 0.3, 0.45],
      ],
      3,
    );
  alongRow(width, FISH_WIDTH, (x) =>
    pen.placed(x, pen.random(-0.15, 0.15), Math.PI / 2 + pen.random(-0.15, 0.15), () => {
      pen.fill(body, shiftTone(look.fish, pen.random(-0.12, 0.3)));
      pen.outline(body, 0.2);
      pen.stroke([-half * 0.35, -0.35], [-half * 0.35, 0.35], 0.13, pen.ink(0.8));
      pen.stroke([-half * 0.2, 0], [half * 0.6, 0], 0.12, pen.ink(0.6));
      pen.disc(-half * 0.65, -0.1, 0.1, pen.ink(), 5);
    }),
  );
};

/** Rouleaux d'étoffe, un de couleur puis un de toile claire. */
const drawFabrics: DrawGoods = ({ pen, look }, width, height) =>
  alongRow(width, FABRIC_WIDTH, (x, rank, room) => {
    const y = pen.random(-0.12, 0.12),
      roll = boxPoints(x, y, room - 0.2, height - 0.4),
      end = y + height / 2 - 0.55;
    pen.fill(roll, rank % 2 ? look.canvas : shiftTone(look.cloths[(rank >> 1) % look.cloths.length], 0.08));
    pen.stroke([x - 0.2, -height * 0.35], [x - 0.2, height * 0.35], 0.22, CLOTH_GLINT, 0);
    pen.stroke([x + 0.3, -height * 0.38], [x + 0.3, height * 0.38], 0.15, pen.ink(0.55));
    pen.stroke([x - room / 2 + 0.1, end], [x + room / 2 - 0.1, end], 0.13, pen.ink(0.7));
    pen.outline(roll, 0.24);
  });

const LOAF = smoothClosed(
  [
    [-0.85, 0],
    [-0.4, -0.42],
    [0.45, -0.42],
    [0.85, 0],
    [0.4, 0.42],
    [-0.45, 0.42],
  ],
  3,
);

const drawBreads: DrawGoods = ({ pen, look }, width, height) => {
  for (let i = 0; i < width * height * BREADS_PER_AREA; i++)
    pen.placed(pen.random(-0.42, 0.42) * width, pen.random(-0.3, 0.3) * height, pen.random(-0.6, 0.6), () => {
      pen.fill(LOAF, shiftTone(look.bread, pen.random(-0.08, 0.25)));
      pen.outline(LOAF, 0.22);
      for (const slashX of [-0.35, 0, 0.35])
        pen.stroke([slashX - 0.1, -0.22], [slashX + 0.1, 0.22], 0.13, pen.ink(0.75));
    });
};

const drawPots: DrawGoods = ({ pen, look }, width) =>
  alongRow(width, POT_WIDTH, (x, rank) => {
    const y = rank % 2 ? 0.06 : -0.06,
      radius = pen.random(0.6, 0.82),
      color = look.pots[rank % look.pots.length],
      [lightX, lightY] = pen.light,
      belly = roundPoints(x, y, radius, 14);
    pen.castShadow(belly, 0.4);
    pen.fill(belly, shiftTone(color, 0.12));
    pen.disc(x + lightX * radius * 0.6, y + lightY * radius * 0.6, radius * 0.25, shiftTone(color, 0.5), 8);
    pen.outline(roundPoints(x, y, radius * 0.62, 14), 0.14);
    pen.disc(x, y, radius * 0.42, pen.ink(0.82), 10);
    pen.outline(belly, 0.27);
  });

/** Meules de fromage ; une sur deux est entamée. */
const drawCheeses: DrawGoods = ({ pen, look }, width) =>
  alongRow(width, CHEESE_WIDTH, (x, rank) => {
    const y = pen.random(-0.2, 0.2),
      radius = 0.82,
      wheel = roundPoints(x, y, radius, 14);
    pen.castShadow(wheel, 0.35);
    pen.fill(wheel, shiftTone(look.cheese, pen.random(0, 0.25)));
    if (rank % 2) {
      const cut: Point[] = [
        [x, y],
        [x + radius, y - 0.15],
        [x + radius * 0.75, y + radius * 0.7],
      ];
      pen.fill(cut, shiftTone(pen.look.wood, 0.1));
      pen.stroke(cut[0], cut[1], 0.16, pen.ink());
      pen.stroke(cut[0], cut[2], 0.16, pen.ink());
    }
    for (let i = 0; i < 3; i++) pen.disc(x + pen.random(-0.5, 0.1), y + pen.random(-0.4, 0.4), 0.1, pen.ink(0.55), 5);
    pen.outline(wheel, 0.26);
  });

/** Des épées, et un bouclier rond de temps en temps. */
const drawWeapons: DrawGoods = ({ pen, look }, width, height) =>
  alongRow(width, WEAPON_WIDTH, (x, rank) => {
    if (rank % 3 === 1) {
      const shield = roundPoints(x, 0, 0.95, 14);
      pen.fill(shield, shiftTone(look.cloths[0], 0.1));
      pen.outline(shield, 0.3);
      drawRimmedDisc(pen, x, 0, 0.32, 0.12, shiftTone(IRON, 0.5));
      return;
    }
    pen.stroke([x, -height * 0.42], [x, height * 0.42], 0.55, pen.ink());
    pen.stroke([x, -height * 0.2], [x, height * 0.38], 0.27, shiftTone(IRON, 0.65), 0);
    pen.stroke([x - 0.6, -height * 0.2], [x + 0.6, -height * 0.2], 0.32, pen.ink());
  });

/** Le dessin de chaque marchandise. */
export const DRAW_GOODS: Record<MarketGoods, DrawGoods> = {
  fruits: drawFruits,
  fish: drawFish,
  fabrics: drawFabrics,
  breads: drawBreads,
  pots: inRows(drawPots),
  cheeses: inRows(drawCheeses),
  weapons: drawWeapons,
};
