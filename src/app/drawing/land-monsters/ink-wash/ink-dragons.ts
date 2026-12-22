/**
 * ink-dragons
 * Les bêtes à écailles au lavis : dragon, dragon héraldique, dragon chinois et hydre. Un seul grand coup de pinceau fait
 * la queue, le dos et le cou ; aucune écaille n'est dessinée.
 */
import type { BrushStroke, InkPainting, InkStep } from './ink-painting.js';

/** Pattes : cuisse chargée qui s'effile jusqu'au pied, et trois griffes d'une touche. */
function legs(feet: { path: string; widths: number[]; shade: BrushStroke['shade'] }[]): InkStep[] {
  return feet.flatMap(({ path, widths, shade }): InkStep[] => {
    const [x, y] = path.split(' ').pop().split(',').map(Number);
    return [
      { path, widths, shade },
      { path: `${x - 2.4},${y} ${x + 1},${y + 0.8} ${x + 4.6},${y + 1.4}`, widths: [2.4, 3.4, 1.4], shade },
      {
        dabs: [
          [x + 1.6, y + 1.2, 0.5, 3, 1],
          [x + 3.4, y + 1.2, 0.4, 3, 1],
          [x + 5, y + 1, 0.3, 2.8, 0.9],
        ],
        shade: 'black',
      },
    ];
  });
}

/** Gueule ouverte de dragon, posée par sa nuque en (x, y) : crâne, mâchoire, bouche d'un trait et crocs. */
function dragonHead(x: number, y: number, scale: number, opening = 1): InkStep[] {
  const at = (path: string) =>
      path
        .split(' ')
        .map((point) => {
          const [pointX, pointY] = point.split(',').map(Number);
          return `${x + pointX * scale},${y + pointY * scale}`;
        })
        .join(' '),
    wide = (...widths: number[]) => widths.map((width) => width * scale),
    jawDrop = 4 * opening;
  return [
    {
      path: at(`-1,3 6,${4 + jawDrop * 0.6} 13,${3.4 + jawDrop} 18,${1.6 + jawDrop}`),
      widths: wide(3, 3.6, 2.8, 0.8),
      shade: 'dark',
    },
    { path: at('-3,0 4,-3.4 12,-1.6 17,-1.6 22,0'), widths: wide(7, 9.6, 6.4, 5.4, 2.6), shade: 'dark' },
    { path: at('-2,-3 5,-7 11,-4.6 17,-3.6 21.4,-2'), widths: wide(1, 2.6, 1.6, 1.8, 0.6), shade: 'black' },
    { path: at('22,1.6 15,1.8 8,3 3,4.4'), widths: wide(0.9, 1, 0.8, 0.1), shade: 'black' },
    {
      dabs: [20, 17, 14, 11].map((tooth, i) => [
        x + tooth * scale,
        y + 1.4 * scale,
        1.75,
        (i % 2 ? 1.8 : 2.8) * scale,
        1 * scale,
      ]),
      shade: 'paper',
    },
    { dabs: [[x + 20 * scale, y - 1.6 * scale, 2.6, 1.6 * scale, 0.8 * scale]], shade: 'black' },
    { eye: [x + 7 * scale, y - 3 * scale, 1.15 * scale] },
  ];
}

/** Rayons noirs d'une aile, du poignet au bout de chaque doigt. */
function wingRays(wrist: string, tips: string[], width: number, shade: BrushStroke['shade']): InkStep[] {
  const [wristX, wristY] = wrist.split(',').map(Number);
  return tips.map((tip): InkStep => {
    const [x, y] = tip.split(',').map(Number);
    return {
      path: `${wrist} ${(wristX + x) / 2 + 1},${(wristY + y) / 2 - 2.4} ${tip}`,
      widths: [width, width * 0.7, 0.1],
      shade,
    };
  });
}

/** Dragon au lavis. */
export const INK_DRAGON: InkPainting = {
  ground: [-38, 34],
  steps: [
    { outline: '5,-10! 13,-28 20,-41! 47,-33! 41,-26 43,-17! 33,-16 27,-8!', shade: 'pale' },
    ...wingRays('20,-41', ['47,-33', '43,-17', '27,-8'], 1.3, 'middle'),
    ...legs([
      { path: '-9,4 -3,13 -9,20 -5,28', widths: [11, 8, 4.4, 3], shade: 'middle' },
      { path: '13,0 20,10 17,19 21,28', widths: [10, 7, 4.4, 3], shade: 'middle' },
    ]),
    {
      path: '-45,3 -53,10 -50,21 -39,20 -27,9 -14,2 0,0 12,-3 21,-10 25,-19 24,-29 29,-37',
      widths: [0.6, 2.6, 4.6, 7, 11, 17, 19, 18, 14, 10, 8, 7],
      shade: 'middle',
      hasSpine: true,
      spikes: 17,
    },
    {
      dabs: [
        [-45.6, 4, -1.9, 7, 4],
        [-45, 4, -0.9, 5, 2.6],
      ],
      shade: 'black',
    },
    ...legs([
      { path: '-17,3 -14,12 -23,19 -20,28', widths: [14, 11, 5, 3.4], shade: 'dark' },
      { path: '10,2 8,11 13,18 11,28', widths: [11, 8, 5, 3.4], shade: 'dark' },
    ]),
    { path: '30,-40 22,-46 14,-47 7,-53', widths: [2.6, 2.4, 1.6, 0.1], shade: 'dark' },
    ...dragonHead(29, -36, 1),
    { path: '33,-42 26,-49 18,-51 10,-57', widths: [3, 2.8, 1.8, 0.1], shade: 'black' },
    { outline: '2,-8! 5,-26 -6,-44! -46,-42! -41,-32 -49,-22! -39,-18 -37,-7! -24,-11 -13,-3!', shade: 'middle' },
    ...wingRays('-6,-44', ['-46,-42', '-49,-22', '-37,-7', '-13,-3'], 1.9, 'black'),
    { path: '-1,-3 5,-14 3,-30 -6,-45', widths: [5, 6.4, 4, 1.6], shade: 'dark' },
    { splatter: [52, -28, 9, 5] },
  ],
};

/** Dragon héraldique au lavis. */
export const INK_HERALDIC_DRAGON: InkPainting = {
  ground: [-34, 28],
  steps: [
    { outline: '6,-14! 5,-34 4,-50! -4,-42 -8,-40! -6,-32 -10,-27! -5,-20 -7,-12!', shade: 'pale' },
    ...legs([{ path: '-15,5 -7,13 -11,20 -6,28', widths: [11, 8.4, 4.4, 3], shade: 'middle' }]),
    { path: '9,-8 18,4 28,2 35,-6 38,-13', widths: [10, 7, 4.6, 3.4, 2], shade: 'middle' },
    {
      dabs: [
        [37, -13, -1.9, 5, 1.2],
        [38, -13, -1.4, 5.4, 1.2],
        [38.6, -12, -0.8, 5, 1.2],
        [38, -10, -0.2, 4, 1],
      ],
      shade: 'black',
    },
    {
      path: '-47.6,-39 -46,-25 -38,-16 -40,-5 -44,3 -36,8 -24,5 -13,3 -2,1 8,-5 15,-16 16,-28 20,-38',
      widths: [0.8, 1.8, 2.8, 3.4, 4, 5.6, 9, 15, 17, 18, 16, 11, 8],
      shade: 'middle',
      hasSpine: true,
      spikes: 16,
    },
    { outline: '-47.4,-50! -54,-36! -48,-38 -41,-34! -44,-41', shade: 'black' },
    ...legs([
      { path: '-18,5 -16,13 -26,20 -24,28', widths: [14, 11, 5, 3.4], shade: 'dark' },
      { path: '4,3 7,12 3,20 6,28', widths: [11, 8, 5, 3.4], shade: 'dark' },
    ]),
    ...dragonHead(20, -38, 0.86, 0.8),
    { path: '19,-41 16,-47 15,-55', widths: [4, 4.6, 0.1], shade: 'black' },
    { path: '39,-34 44,-33 48,-36', widths: [1.1, 0.9, 0.1], shade: 'black' },
    {
      outline: '2,-4! -1,-28 -9,-54! -14,-46 -19,-45! -18,-36 -23,-33! -20,-25 -24,-20! -17,-14 -19,-6! -8,-5',
      shade: 'middle',
    },
    { path: '-9,-52 -14,-47 -20,-45', widths: [1, 1, 0.1], shade: 'black' },
    { path: '-4,-38 -13,-35 -23,-33', widths: [1.4, 1.2, 0.1], shade: 'black' },
    { path: '-2,-24 -13,-22 -24,-20', widths: [1.4, 1.2, 0.1], shade: 'black' },
    { path: '0,-11 -10,-9 -19,-6', widths: [1.4, 1.2, 0.1], shade: 'black' },
    { path: '2,0 2,-16 -2,-36 -9,-55', widths: [4, 5.4, 3.6, 0.3], shade: 'dark' },
    { splatter: [42, -26, 8, 5] },
  ],
};

/** Dragon chinois au lavis. */
export const INK_CHINESE_DRAGON: InkPainting = {
  ground: [-46, 42],
  steps: [
    ...legs([{ path: '-1,12 6,17 1,23 5,28', widths: [8, 6.4, 3.8, 3], shade: 'middle' }]),
    { path: '24,2 36,6 43,-4 44,-13', widths: [7, 5.4, 3.6, 2.4], shade: 'middle' },
    {
      dabs: [
        [43, -13, -2, 5, 1.2],
        [44, -14, -1.5, 5.4, 1.2],
        [45, -13, -0.9, 5, 1.2],
        [45, -11, -0.2, 4, 1],
      ],
      shade: 'black',
    },
    {
      path: '-53,-26 -56,-10 -51,8 -41,12 -33,2 -26,-11 -15,-17 -4,-13 4,0 10,14 20,21 29,14 27,-1 20,-13 19,-25 23,-33',
      widths: [1, 5, 8, 10, 12, 13, 13.6, 13.6, 13.6, 13.6, 13.6, 14, 13, 11.4, 10, 9],
      shade: 'middle',
      hasSpine: true,
      spikes: 22,
    },
    ...[-0.7, -0.35, 0, 0.35].map(
      (lean): InkStep => ({
        path: `-53,-24 ${-53 + lean * 5},-34 ${-53 + lean * 17},-46`,
        widths: [1.8, 1.6, 0.1],
        shade: lean ? 'dark' : 'black',
      }),
    ),
    ...legs([
      { path: '-30,0 -23,9 -29,17 -26,28', widths: [12, 9, 5, 3.6], shade: 'dark' },
      { path: '22,14 16,20 25,24 28,29', widths: [10, 7.4, 5, 3.6], shade: 'dark' },
    ]),
    ...[
      '14,-32 2,-34 -9,-29',
      '14,-35 3,-41 -8,-39',
      '16,-38 7,-47 -4,-47',
      '13,-28 3,-26 -6,-18',
      '12,-23 5,-19 -1,-9',
    ].map((path, i): InkStep => ({ path, widths: [4, 2.8, 0.1], shade: i % 2 ? 'black' : 'dark' })),
    ...['25,-22 24,-15 26,-9', '28,-22 28,-14 31,-8', '31,-23 32,-17 35,-12'].map(
      (path): InkStep => ({ path, widths: [1.8, 1.4, 0.1], shade: 'dark' }),
    ),
    ...dragonHead(19, -33, 1.08),
    { path: '22,-39 17,-47 9,-53', widths: [2.6, 2, 0.1], shade: 'black' },
    { path: '18,-46 19,-51 16,-56', widths: [1.6, 1.2, 0.1], shade: 'black' },
    { path: '26,-40 24,-48 27,-55', widths: [2.4, 1.6, 0.1], shade: 'dark' },
    { path: '42,-33 49,-31 50,-22 46,-16 51,-9', widths: [1.3, 1.1, 0.9, 0.7, 0.1], shade: 'black' },
    { path: '42,-36 48,-43 54,-42 56,-49 51,-53', widths: [1.3, 1.1, 0.9, 0.7, 0.1], shade: 'black' },
  ],
};

/** Une tête de l'hydre et son cou, d'un seul coup de pinceau. */
function hydraNeck(path: string, widths: number[], isBehind: boolean, opening: number): InkStep[] {
  const [x, y] = path.split(' ').pop().split(',').map(Number);
  return [
    { path, widths, shade: isBehind ? 'pale' : 'middle', hasSpine: true, spikes: 7 },
    ...dragonHead(x, y, isBehind ? 0.68 : 0.76, opening),
  ];
}

/** Hydre à cinq têtes au lavis. */
export const INK_HYDRA: InkPainting = {
  ground: [-42, 36],
  steps: [
    ...legs([
      { path: '-11,8 -4,16 -7,28', widths: [12, 8, 4.4], shade: 'middle' },
      { path: '14,8 24,15 22,28', widths: [11, 8, 4.4], shade: 'middle' },
    ]),
    ...hydraNeck('0,0 -15,-10 -27,-19 -29,-33 -22,-41', [9, 7.4, 6, 5.4, 5.4], true, 0.2),
    ...hydraNeck('9,-2 8,-16 14,-28 10,-39 15,-46', [9, 7.6, 6.4, 5.6, 5.4], true, 1),
    {
      path: '-57,4 -55,14 -46,22 -34,19 -21,9 -8,5 6,4 18,4',
      widths: [0.4, 2.8, 5, 8, 16, 22, 23, 15],
      shade: 'middle',
      hasSpine: true,
      spikes: 10,
    },
    ...hydraNeck('0,1 -6,-9 -10,-18 -7,-26 0,-30', [13, 8.6, 6.8, 6, 5.6], false, 0.8),
    ...hydraNeck('13,1 21,-8 22,-17 26,-26 31,-32', [13, 9, 7, 6.2, 5.8], false, 1.1),
    ...hydraNeck('16,5 28,3 37,-4 36,-13 41,-19', [11, 8, 6.4, 5.8, 5.4], false, 0.2),
    ...legs([
      { path: '-19,8 -17,17 -25,22 -22,28', widths: [15, 12, 6, 4.4], shade: 'dark' },
      { path: '11,8 10,17 14,22 12,28', widths: [12, 9, 6, 4.4], shade: 'dark' },
    ]),
  ],
};
