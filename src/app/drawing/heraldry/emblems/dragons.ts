/**
 * dragons
 * Emblèmes de reptiles : dragon de profil et serpent qui se mord la queue.
 */
import { TAU } from '../../../core/constants.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { BONE, GOLD, INK, LEAF, RED, toned } from '../tools/heraldry-colors.js';
import { circlePoints, moved, type Point, smoothPath, straightPath } from '../tools/heraldry-shapes.js';

/** Crête de piquants le long du cou. */
function drawBackSpikes(brush: HeraldryBrush) {
  for (let i = 0; i < 7; i++) {
    const x = 16 - i * 0.4 - i * i * 0.22,
      y = -15 + i * 6.4;
    brush.shape(
      smoothPath(
        `${x - 6},${y - 3} ${x + 3.4},${y - 3.4} | ${x + 3.4},${y - 3.4} ${x - 1},${y + 3.6} | ${x - 1},${y + 3.6} ${x - 6},${y + 3}`,
      ),
      GOLD,
      { outline: 0.9, isMatte: true },
    );
  }
}

/** Crocs du haut et du bas. */
function drawFangs(brush: HeraldryBrush) {
  for (const x of [-23, -18.6, -14, -9.6])
    brush.shape(
      [
        [x - 1.2, -3.6],
        [x + 1.5, -3.9],
        [x + 0.1, 0.3],
      ],
      BONE,
      { outline: 0.65, isMatte: true },
    );
  for (const x of [-19.6, -15.4])
    brush.shape(
      [
        [x - 1.1, 2],
        [x + 1.2, 1.7],
        [x, -1.4],
      ],
      BONE,
      { outline: 0.6, isMatte: true },
    );
}

/** Gueule ouverte, dents, œil et naseau. */
function drawDragonHead(brush: HeraldryBrush, coat: string) {
  brush.shape(smoothPath('-6,2 -14,5.6 -22,4 | -22,4 -20,.4 -12,-1 -5,-4 | -5,-4 4,-2 -6,2'), toned(coat, -0.1), {
    outline: 1.2,
  });
  brush.shape(smoothPath('-6,-2 -14,.4 -21,-.6 | -21,-.6 -13,-4 -5,-5'), RED, { outline: 0.7, isMatte: true });
  brush.shape(
    smoothPath(
      '14,-11 8,-18 0,-20 -8,-16 -15,-13.4 -21,-13.6 -26,-10 | -26,-10 -27,-5 -24,-2.4 | -24,-2.4 -16,-4.4 -8,-3.6 -3,1.6 5,3 | 5,3 13,-1 14,-11',
    ),
    coat,
    { outline: 1.5, hatches: 4 },
  );
  drawFangs(brush);
  brush.shape(smoothPath('-6,-11.6 -1.6,-14.6 3,-11.6 | 3,-11.6 -1.4,-9 -6,-11.6'), GOLD, {
    outline: 1,
    isMatte: true,
  });
  brush.line(straightPath('-1.6,-13.8 -1.4,-9.6'), 1.3);
  brush.line(smoothPath('-9,-13 -2,-17 5,-13.4'), 1.5);
  brush.bead(-23, -8.6, 1.1, INK, 0.2);
  brush.line(smoothPath('-25,-10.6 -22.6,-11.4 -20.6,-9.4'), 0.9);
}

/** Dessine une tête de dragon. */
export function drawDragon(brush: HeraldryBrush) {
  const coat = LEAF;
  drawBackSpikes(brush);
  brush.shape(smoothPath('-14,30 -6,20 -2,12 -3,4 | -3,4 4,-10 12,-14 16,-6 16,6 13,18 10,30 | 10,30 -14,30'), coat, {
    outline: 1.5,
    hatches: 9,
  });
  brush.shape(smoothPath('-14,30 -6,20 -2,12 -3,4 | -3,4 2,6 3,14 -1,23 -4,30 | -4,30 -14,30'), '#e0c98a', {
    outline: 1,
  });
  for (let i = 0; i < 6; i++)
    brush.line(
      smoothPath(
        `${-3.4 - i * 1.5 + (i < 2 ? 1 : 0)},${8.6 + i * 3.8} ${-1 + -i * 0.7},${10.6 + i * 3.8} ${2.6 - i * 1.1},${9.4 + i * 3.8}`,
      ),
      0.75,
      0.75,
    );
  for (const written of ['9,-15 17,-20 26,-21 30,-28', '6,-17 11,-24 18,-27 20,-33'])
    brush.ribbon(smoothPath(written), [4.6, 0.7], BONE, { outline: 1.1 });
  brush.shape(
    smoothPath('12,-10 20,-12 25,-8 | 25,-8 20,-6.6 23,-2 | 23,-2 17,-3 17,1 | 17,1 12,-2'),
    toned(coat, 0.2),
    { outline: 1 },
  );
  drawDragonHead(brush, coat);
  for (const [x, y] of straightPath('5,-3 8,-8 9,2 12,8 7,8 10,14 6,17 8,23 3,24 13,-1'))
    brush.line(smoothPath(`${x - 1.8},${y - 0.8} ${x},${y + 1.4} ${x + 1.8},${y - 0.8}`), 0.75, 0.75);
  brush.ribbon(smoothPath('-21,1 -27,2.4 -30,-1'), [1.8, 0.8], RED, { outline: 0.8, isMatte: true });
}

/** Tête du serpent, qui mord sa queue. */
function drawSerpentHead(brush: HeraldryBrush, spine: Point[], color: string) {
  const [x, y] = spine[0],
    angle = -1.95 - TAU / 4,
    onHead = (points: Point[]) => moved(points, x, y, 1, angle);
  brush.ribbon(onHead(smoothPath('-2,-4 -8,-9 -14,-8')), [3.2, 0.6], GOLD, { outline: 0.9, isMatte: true });
  brush.shape(
    onHead(smoothPath('-5,-5 2,-7 9,-6 17,-2 | 17,-2 9,.6 | 9,.6 15,4.6 | 15,4.6 6,7 -5,5')),
    toned(color, 0.08),
    { outline: 1.4, hatches: 3 },
  );
  brush.bead(...onHead([[6, -3.2]])[0], 1.6, RED, 0.7);
  brush.line(onHead(smoothPath('1,-5.4 6,-6.4 11,-4.4')), 1);
  brush.bead(...onHead([[14, -2.4]])[0], 0.5, INK, 0);
  brush.shape(onHead(straightPath('13.6,-0.9 12.4,1.6 11.4,-0.2')), BONE, { outline: 0.6, isMatte: true });
}

/** Rune en étoile, au centre de la boucle. */
function drawFrostRune(brush: HeraldryBrush) {
  for (let i = 0; i < 3; i++) {
    const turned = (points: Point[]) => moved(points, 0, 0, 1, (i * TAU) / 6);
    brush.ribbon(turned(straightPath('0,-12 0,12')), [2.2, 2.2], GOLD, { outline: 0.8, isMatte: true });
    for (const end of [1, -1])
      for (const fork of [1, -1])
        brush.ribbon(
          turned([
            [0, 7 * end],
            [4 * fork, 11 * end],
          ]),
          [1.7, 1.1],
          GOLD,
          { outline: 0.7, isMatte: true },
        );
  }
  brush.shape(circlePoints(0, 0, 3, 18), GOLD, { outline: 0.9 });
}

/** Écailles en chevrons sur le dos. */
function drawSerpentScales(brush: HeraldryBrush, spine: Point[], widthAt: (share: number) => number, steps: number) {
  for (let i = 4; i < 78; i += 3) {
    const [x, y] = spine[i],
      halfWidth = widthAt(i / steps) / 2 / 24,
      [toX, toY] = spine[i + 2];
    brush.line(
      [
        [x * (1 - halfWidth * 0.85), y * (1 - halfWidth * 0.85)],
        [toX, toY],
        [x * (1 + halfWidth * 0.35), y * (1 + halfWidth * 0.35)],
      ],
      0.75,
      0.75,
    );
  }
}

/** Dessine un serpent qui se mord la queue autour d'une rune. */
export function drawSerpent(brush: HeraldryBrush, color: string) {
  const steps = 90,
    spine = Array.from({ length: steps + 1 }, (_, i): Point => {
      const angle = -1.95 + (i / steps) * 5.75,
        radius = 22 + 1.2 * Math.sin(angle * 3);
      return [Math.cos(angle) * radius, Math.sin(angle) * radius * 1.12];
    }),
    widthAt = (share: number) => (share < 0.62 ? 9.6 : 9.6 * (1 - (share - 0.62) / 0.4) + 0.4);
  for (let i = 3; i < 58; i += 4) {
    const [x, y] = spine[i],
      [toX, toY] = spine[i + 3],
      reach = 1.2;
    brush.shape(
      [
        [x * reach, y * reach],
        [((x + toX) / 2) * 1.36, ((y + toY) / 2) * 1.36],
        [toX * reach, toY * reach],
      ],
      GOLD,
      { outline: 0.8, isMatte: true },
    );
  }
  brush.ribbon(spine, widthAt, color, { outline: 1.4, hatches: 9 });
  drawSerpentScales(brush, spine, widthAt, steps);
  brush.line(
    spine.slice(3, 62).map(([x, y]) => [x * 0.9, y * 0.9]),
    0.6,
    0.55,
  );
  drawSerpentHead(brush, spine, color);
  drawFrostRune(brush);
}
