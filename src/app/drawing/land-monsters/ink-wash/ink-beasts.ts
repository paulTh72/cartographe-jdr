/**
 * ink-beasts
 * Les autres monstres terrestres au lavis : griffon, loup géant, ver des sables, araignée géante, troll et minotaure.
 */
import type { InkPainting, InkStep } from './ink-painting.js';

/** Éventail de plumes : une touche par plume, de l'épaule (première) à la pointe de l'aile. */
function featherFan(arm: [number, number][], angles: [first: number, last: number], length: number, isBehind: boolean) {
  const count = 11;
  return Array.from({ length: count }, (_, i): InkStep => {
    const rank = i / (count - 1),
      place = rank * (arm.length - 1),
      from = arm[Math.floor(place)],
      to = arm[Math.min(arm.length - 1, Math.floor(place) + 1)],
      along = place - Math.floor(place),
      x = from[0] + (to[0] - from[0]) * along,
      y = from[1] + (to[1] - from[1]) * along,
      angle = angles[0] + (angles[1] - angles[0]) * rank,
      reach = length * (0.5 + 0.5 * Math.sin(1.7 * rank)),
      // La plume se courbe un peu vers le bas.
      bend = isBehind ? 1.4 : -1.4;
    return {
      path: `${x},${y} ${x + Math.cos(angle) * reach * 0.55 - Math.sin(angle) * bend},${y + Math.sin(angle) * reach * 0.55 + Math.cos(angle) * bend} ${x + Math.cos(angle) * reach},${y + Math.sin(angle) * reach}`,
      widths: [2, 4.4, 0.4],
      shade: isBehind ? (i % 2 ? 'pale' : 'middle') : i % 3 ? 'middle' : 'dark',
    };
  });
}

/** Griffon au lavis. */
export const INK_GRIFFIN: InkPainting = {
  ground: [-28, 28],
  steps: [
    ...featherFan(
      [
        [9, 0],
        [16, -12],
        [25, -26],
      ],
      [2.4, -0.5],
      26,
      true,
    ),
    { path: '-11,8 -5,15 -10,21 -6,29', widths: [10, 7.4, 4, 3], shade: 'middle' },
    { path: '12,4 20,8 26,7 28,12', widths: [8, 6, 3.6, 2.4], shade: 'middle' },
    {
      dabs: [
        [27, 13, 0.3, 4.4, 1.3],
        [27, 14, 1, 4.2, 1.3],
        [27, 13, 2.2, 3.6, 1.2],
      ],
      shade: 'black',
    },
    { path: '-17,4 -27,3 -33,10 -38,8 -39,-1', widths: [3.4, 2.8, 2.4, 2, 1.6], shade: 'middle' },
    { path: '-39,-1 -41,-6 -37,-13', widths: [1.6, 4.6, 0.1], shade: 'black' },
    {
      path: '-19,8 -10,4 1,4 10,1 17,-6 21,-16',
      widths: [12, 13, 14, 16, 13, 8],
      shade: 'middle',
      hasSpine: true,
    },
    { path: '-16,7 -13,14 -19,21 -17,29', widths: [13, 10, 4.6, 3.2], shade: 'dark' },
    { path: '-18,29 -15,30 -12,30.4', widths: [2.4, 3, 1.2], shade: 'dark' },
    { path: '10,5 10,13 8,19 9,27', widths: [9, 6.4, 3.4, 2], shade: 'dark' },
    {
      dabs: [
        [9, 28, 0.15, 5.6, 1.5],
        [9, 28, 0.6, 4.4, 1.4],
        [9, 28, 2.7, 4, 1.3],
      ],
      shade: 'black',
    },
    ...['10,-3 13,1 12,4', '14,-7 17,-3 16,0', '18,-12 21,-8 20,-5', '6,1 8,5 7,8'].map(
      (path): InkStep => ({ path, widths: [1.3, 0.9, 0.1], shade: 'dark' }),
    ),
    ...['20,-26 12,-27 7,-23', '21,-28 13,-32 8,-30', '23,-30 18,-36 13,-36', '20,-22 14,-20 10,-15'].map(
      (path): InkStep => ({ path, widths: [3, 2.2, 0.1], shade: 'dark' }),
    ),
    { path: '18,-19 23,-26 30,-23', widths: [9, 12, 9], shade: 'middle' },
    { path: '19,-28 25,-31 32,-28', widths: [1, 2.2, 0.8], shade: 'black' },
    { path: '31,-25 36,-25.4 40,-21.6 39.6,-16', widths: [5, 5.4, 3, 0.1], shade: 'dark' },
    { path: '31,-19 34,-18.4 36.6,-18.6', widths: [2, 1.6, 0.3], shade: 'dark' },
    { path: '37.4,-20.8 34,-20.8 30,-21.4', widths: [0.9, 0.9, 0.1], shade: 'black' },
    { eye: [27, -24, 1.4] },
    ...featherFan(
      [
        [1, 1],
        [2, -14],
        [-4, -32],
      ],
      [2.6, 3.65],
      33,
      false,
    ),
    { path: '1,4 6,-8 1,-21 -5,-33', widths: [4, 6, 4, 1.4], shade: 'black' },
  ],
};

/** Loup géant au lavis. */
export const INK_GIANT_WOLF: InkPainting = {
  ground: [-34, 34],
  steps: [
    { path: '-13,1 -7,11 -11,18 -6,28', widths: [11, 8, 4, 2.6], shade: 'middle', bristles: 8 },
    { path: '14,-1 21,10 24,18 28,26', widths: [10, 6.4, 4, 2.6], shade: 'middle', bristles: 8 },
    { path: '-21,-5 -31,-8 -40,-2 -45,7 -47,16', widths: [5, 9, 10, 7, 0.1], shade: 'dark', bristles: 34 },
    {
      path: '-24,1 -14,-3 -2,-3 8,-6 17,-13 25,-20',
      widths: [12, 15, 15, 21, 19, 13],
      shade: 'middle',
      hasSpine: true,
      bristles: 74,
    },
    { path: '-20,0 -18,9 -25,17.5 -22,28', widths: [13, 11, 4.4, 3], shade: 'dark', bristles: 10 },
    { path: '10,-1 11.5,9 10,18 10.5,28', widths: [12, 8, 4.4, 3], shade: 'dark', bristles: 10 },
    ...[-22, -6, 10.5, 28].map(
      (x): InkStep => ({
        path: `${x - 1},${x === 28 ? 26 : 28.6} ${x + 2},${x === 28 ? 27 : 29.4} ${x + 6},${x === 28 ? 28 : 30.4}`,
        widths: [2.6, 3.2, 0.8],
        shade: 'black',
      }),
    ),
    { path: '24,-29 21,-38 20,-41', widths: [4, 2.4, 0.1], shade: 'dark' },
    { path: '24,-11 32,-8.6 43,-10.6', widths: [5, 4, 0.8], shade: 'dark', bristles: 10 },
    { path: '18,-21 25,-24 33,-23.6 41,-21.6 48,-20.6', widths: [13, 15, 10.6, 6.4, 3.4], shade: 'dark', bristles: 14 },
    { path: '47.6,-18 41,-17 35,-15 30,-11.6', widths: [1.1, 1.2, 1, 0.1], shade: 'black' },
    {
      dabs: [
        [45.6, -17.6, 1.7, 3.4, 1.3],
        [42, -17, 1.8, 2.2, 1.1],
        [39, -16.4, 1.8, 2.6, 1.1],
        [36, -15.2, 1.9, 2, 1],
      ],
      shade: 'paper',
    },
    { dabs: [[46, -23, 0.4, 3.4, 2.8]], shade: 'black' },
    { path: '25,-29 21,-35 17,-41', widths: [6, 4.4, 0.1], shade: 'black' },
    { eye: [34, -25.4, 1.25] },
    { splatter: [44, -5, 8, 5] },
  ],
};

/** Ver des sables au lavis. */
export const INK_SAND_WORM: InkPainting = {
  ground: [-50, 34],
  steps: [
    {
      path: '-25,40 -26,18 -33,9 -42,13 -47,23 -48,40',
      isBuried: true,
      widths: [12, 14, 14, 13, 11, 10],
      shade: 'middle',
      hasSpine: true,
      backSide: 1,
      spikes: 0,
    },
    ...['-20,20 -26,17 -33,20', '-25,8 -30,10 -31,17', '-38,5 -38,12 -35,17', '-49,14 -44,17 -39,17'].map(
      (path): InkStep => ({ path, widths: [0.4, 1.3, 0.1], shade: 'dark' }),
    ),
    {
      path: '7,42 -4,20 -9,2 -5,-15 6,-27 20,-29',
      isBuried: true,
      widths: [28, 26, 24, 23, 23, 25],
      shade: 'middle',
      hasSpine: true,
    },
    ...[
      '-14,25 -2,28 13,23',
      '-19,14 -6,18 8,11',
      '-22,2 -9,6 4,0',
      '-20,-10 -8,-5 5,-7',
      '-14,-21 -4,-13 6,-14',
      '-3,-32 3,-21 9,-17',
    ].map((path): InkStep => ({ path, widths: [0.6, 1.8, 0.1], shade: 'dark' })),
    ...Array.from({ length: 11 }, (_, i): InkStep => {
      const angle = (i / 11) * Math.PI * 2 + 0.2;
      return { dabs: [[23 + Math.cos(angle) * 10, -28 + Math.sin(angle) * 14.6, angle + 0.3, 7, 2.6]], shade: 'black' };
    }),
    { outline: '23,-44 32,-39 34.4,-28 32,-17 23,-12 14,-17 11.6,-28 14,-39', shade: 'dark' },
    { outline: '23,-40 30,-36 31.4,-28 29.4,-20 23,-16 17,-20 15,-28 17,-36', shade: 'black' },
    ...[
      { count: 17, radiusX: 7.8, radiusY: 11.4, length: 4.6 },
      { count: 11, radiusX: 4.4, radiusY: 6.6, length: 2.8 },
    ].map(
      ({ count, radiusX, radiusY, length }): InkStep => ({
        dabs: Array.from({ length: count }, (_, i): [number, number, number, number, number] => {
          const angle = (i / count) * Math.PI * 2;
          return [
            23 + Math.cos(angle) * radiusX,
            -28 + Math.sin(angle) * radiusY,
            angle + Math.PI,
            length,
            length * 0.42,
          ];
        }),
        shade: 'paper',
      }),
    ),
    { path: '-16,31 -4,26 10,27 24,32', widths: [1, 5, 5, 0.4], shade: 'middle' },
    { path: '-55,31 -46,28 -34,30 -20,32', widths: [0.6, 4, 4, 0.4], shade: 'middle' },
    { splatter: [18, 20, 24, 13] },
  ],
};

/** Une patte d'araignée en trois segments, d'un trait cassé aux articulations. */
function spiderLeg(path: string, width: number, isBehind: boolean): InkStep {
  return {
    path,
    widths: [width, width, width * 0.8, width * 0.22],
    shade: isBehind ? 'middle' : 'dark',
    bristles: isBehind ? 10 : 22,
  };
}

/** Araignée géante au lavis. */
export const INK_GIANT_SPIDER: InkPainting = {
  ground: [-48, 48],
  steps: [
    spiderLeg('4,4 -6,-22 -18,-12 -24,23', 3, true),
    spiderLeg('8,3 4,-26 -4,-16 -7,25', 3, true),
    spiderLeg('12,2 20,-27 28,-14 27,24', 3, true),
    spiderLeg('15,3 30,-20 41,-8 44,22', 3, true),
    {
      path: '-42,2 -34,-1 -20,-1 -6,0 2,1',
      widths: [10, 30, 38, 30, 10],
      shade: 'middle',
      hasSpine: true,
      bristles: 80,
    },
    ...['-31,-15 -34,-8 -34,-2', '-24,-18 -26,-9 -25,-1', '-16,-18 -16,-9 -14,-2', '-9,-14 -7,-7 -5,-2'].map(
      (path): InkStep => ({ path, widths: [2.6, 2, 0.1], shade: 'paper' }),
    ),
    { path: '-2,1 8,-1 18,-1 27,1', widths: [10, 20, 20, 9], shade: 'dark', bristles: 26 },
    { path: '26,2 34,-2 37,6 36,14', widths: [3, 3, 2.4, 0.4], shade: 'dark' },
    { path: '21,4 25,8 25,13 22,20', widths: [5, 5, 3.4, 0.1], shade: 'black' },
    { path: '26,4 30,8 30,13 27,19', widths: [5, 5, 3.4, 0.1], shade: 'black' },
    ...(
      [
        [23.4, -5, 1.7],
        [26.6, -2, 1.2],
        [19.4, -7, 1.1],
        [22, -0.6, 0.9],
        [16.4, -7.4, 0.8],
      ] as [number, number, number][]
    ).map(([x, y, radius]): InkStep => ({ eye: [x, y, radius * 0.75] })),
    spiderLeg('3,7 -14,-29 -36,-20 -49,29', 4.4, false),
    spiderLeg('7,9 -6,-17 -18,-4 -19,32', 4.4, false),
    spiderLeg('13,9 8,-13 2,-1 1,32', 4.4, false),
    spiderLeg('21,10 38,-21 49,-12 53,29', 4.4, false),
  ],
};

/** Doigts griffus au bout d'une main. */
function clawedHand(x: number, y: number, angles: number[]): InkStep {
  return { dabs: angles.map((angle) => [x, y, angle, 8.4, 2.2]), shade: 'dark' };
}

/** Troll à la massue au lavis. */
export const INK_TROLL: InkPainting = {
  ground: [-34, 28],
  steps: [
    { path: '14,-8 27,-1 38,-7 43,-12', widths: [11, 8.4, 6, 5], shade: 'middle' },
    clawedHand(43, -12, [-1.2, -0.75, -0.3, 0.2, 0.75]),
    { path: '-19,8 -30,14 -42,21 -48,24', widths: [2.8, 5, 11, 11], shade: 'middle' },
    {
      dabs: [
        [-48, 19.6, -2, 6, 2.2],
        [-41, 16.4, -1.7, 6, 2.2],
        [-53, 24, 2.9, 6, 2.2],
        [-47, 29, 2, 5, 2.2],
        [-39, 25, 1.7, 5, 2],
      ],
      shade: 'black',
    },
    { path: '11,8 17,16 13,22 15,28', widths: [13, 12, 8, 6], shade: 'middle' },
    { path: '-9,8 -10,17 -7,28', widths: [14, 12, 7], shade: 'middle' },
    { path: '-8,29 -2,29.4 5,30.4', widths: [4, 5, 1.6], shade: 'dark' },
    { path: '13,29 19,29.4 26,30.4', widths: [4, 5, 1.6], shade: 'dark' },
    { path: '-4,-20 -2,-12 0,-3 0,2', widths: [27, 37, 39, 30], shade: 'middle' },
    { path: '9,-1 4,3 -6,3', widths: [0.4, 1.3, 0.1], shade: 'dark' },
    { path: '3,-11 8,-8 14,-10', widths: [0.4, 1.3, 0.1], shade: 'dark' },
    { dabs: [[11, -2, 1.4, 2, 1]], shade: 'black' },
    ...[-14, -7, 0, 7, 13].map(
      (x, i): InkStep => ({
        path: `${x},10 ${x + 1},15 ${x - 1},${21 - (i % 2) * 3}`,
        widths: [6, 5, 0.1],
        shade: 'dark',
      }),
    ),
    { path: '-19,6 -6,11 8,11.6 18,7', widths: [2, 3.4, 3.4, 2], shade: 'black' },
    { path: '-24,-24 -10,-33 6,-33', widths: [3, 8, 6], shade: 'dark' },
    { path: '-15,-24 -26,-14 -26,-2 -22,9', widths: [17, 15, 11, 7], shade: 'dark' },
    clawedHand(-22, 9, [1.2, 1.7, 2.2]),
    { outline: '15,-20 26,-19 35,-17 34,-11 24,-9 15,-11', shade: 'black' },
    { path: '14,-15 18,-9.6 26,-7.6 34,-10.4', widths: [8, 8, 6.4, 3.4], shade: 'dark' },
    { path: '9,-24 18,-27 27,-25 35,-20', widths: [14, 18, 13, 6.4], shade: 'dark' },
    { path: '30,-27 36,-24 39,-17', widths: [2, 6, 3.6], shade: 'dark' },
    { path: '14,-31 22,-32.4 30,-28.6', widths: [1, 3, 1], shade: 'black' },
    {
      dabs: [
        [33, -13.4, -1.45, 6.6, 2.4],
        [24.4, -12.6, -1.75, 5.6, 2.2],
      ],
      shade: 'paper',
    },
    { eye: [25, -26.6, 1.2] },
    ...['21,-36 12,-39 3,-33', '18,-36 8,-36 0,-28', '15,-35 6,-32 2,-24', '24,-36 16,-41 7,-39'].map(
      (path): InkStep => ({ path, widths: [2.2, 1.6, 0.1], shade: 'black' }),
    ),
    { path: '11,-19 3,-24 -6,-34', widths: [5, 6, 0.1], shade: 'black' },
  ],
};

/** Minotaure à la hache au lavis. */
export const INK_MINOTAUR: InkPainting = {
  ground: [-26, 24],
  steps: [
    { path: '-13,7 -23,10 -31,4 -36,9', widths: [3, 2.4, 2, 1.6], shade: 'dark' },
    { path: '-36,8 -39,13 -37,21', widths: [1.6, 4.6, 0.1], shade: 'black' },
    { path: '9,-20 19,-9 29,-5 39,-7', widths: [11, 9, 8, 6], shade: 'middle' },
    { path: '37,-9 41,-9 44,-6', widths: [6, 8, 6], shade: 'dark' },
    { path: '6,8 17,14 13,22 16,28', widths: [13, 12, 5, 4], shade: 'dark', bristles: 26 },
    { path: '-7,8 -13,16 -9,22 -11,28', widths: [13, 12, 5, 4], shade: 'dark', bristles: 26 },
    { outline: '-15,30.6! -13,26.4 -8,26.4 -4,30.6!', shade: 'black' },
    { outline: '12,30.6! 14,26.4 19,26.4 23,30.6!', shade: 'black' },
    { path: '-6,-20 -4,-13 -1,-4 0,4', widths: [27, 26, 19, 18], shade: 'middle' },
    ...['-1,-14 4,-11 10,-14', '-3,-6 0,-5 4,-6', '-2,-1 1,0 5,-1', '1,-14 1,-6 1,3'].map(
      (path): InkStep => ({ path, widths: [0.4, 1, 0.1], shade: 'dark' }),
    ),
    ...[-8, -3, 2, 7].map(
      (x, i): InkStep => ({
        path: `${x},8 ${x},13 ${x - 0.6},${19 - (i % 2) * 3}`,
        widths: [5.4, 5, 0.1],
        shade: 'middle',
      }),
    ),
    { path: '-11,5 0,8 11,5', widths: [3, 4, 3], shade: 'black' },
    { path: '-11,-21 -23,-21 -27,-30 -25,-39', widths: [15, 12, 9, 6], shade: 'dark' },
    { path: '-52,-37 -34,-42 -12,-47 2,-51', widths: [2.4, 2.6, 2.6, 2], shade: 'dark' },
    { path: '-28,-41 -24,-42 -20,-43', widths: [7, 8.4, 6.4], shade: 'black' },
    { outline: '-46,-39! -51,-51! -43,-53 -36,-51.6! -40,-41!', shade: 'middle' },
    { outline: '-45,-36! -45,-24! -39,-25 -33,-28! -39,-38!', shade: 'middle' },
    { path: '-51,-51 -43,-53.6 -36,-51.6', widths: [0.4, 1.5, 0.3], shade: 'black' },
    { path: '-45,-24 -39,-24.6 -33,-28', widths: [0.3, 1.5, 0.3], shade: 'black' },
    { path: '-17,-22 -8,-29 3,-30 12,-22 13,-12', widths: [5, 13, 16, 13, 0.4], shade: 'dark', bristles: 60 },
    { path: '19,-40 24,-47 33,-47 41,-42', widths: [4, 3.6, 2.4, 0.1], shade: 'dark' },
    { path: '9,-32 17,-34 25,-27 31,-19', widths: [9, 14, 11, 8], shade: 'dark' },
    { path: '28,-22 32,-19.6 33,-18', widths: [8, 9.6, 8.6], shade: 'middle' },
    { path: '25,-17 30,-15.4 36.4,-16.4', widths: [0.1, 1, 0.8], shade: 'black' },
    { dabs: [[33, -20.6, 1, 2.4, 1.6]], shade: 'black' },
    { path: '33.6,-17 37.4,-14.6 35,-10.6 32,-13', widths: [0.7, 0.9, 0.9, 0.5], shade: 'black' },
    { path: '10,-34 1,-36 -5,-33', widths: [4, 5, 0.1], shade: 'black' },
    { path: '14,-39 7,-45 11,-54 23,-55 33,-49', widths: [6, 5.4, 4.2, 2.8, 0.1], shade: 'black' },
    ...['13,-41 16,-37 17,-32', '16,-41 19,-37 20,-32', '19,-40 22,-36 22,-31'].map(
      (path): InkStep => ({ path, widths: [1.6, 1.2, 0.1], shade: 'black' }),
    ),
    { eye: [23, -30, 1.2] },
    { splatter: [-44, -40, 10, 9] },
  ],
};
