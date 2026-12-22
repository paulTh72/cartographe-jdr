/**
 * goods-looks
 * Couleurs des marchandises et des tentes dans chaque style de carte. Le bois, le fer, l'encre et les ombres sont ceux
 * des autres dessins du dossier.
 */
export interface GoodsLook {
  /** Pommes : la couleur la plus fréquente, puis l'autre. */
  apples: [string, string];
  fish: string;
  bottle: string;
  /** Bâche sur les marchandises. */
  tarp: string;
  /** Toile claire des tentes, et leurs deux couleurs. */
  tentCloth: string;
  tentTrim: string;
  secondTrim: string;
  /** Peaux cousues. */
  hide: string;
  /** Des pièces cousues sur la toile, comme sur les voiles du style. */
  hasPatches?: boolean;
}

/** Réglages de chaque style, par identifiant de style. */
export const GOODS_LOOKS = {
  aquarelle: {
    apples: ['#b8574a', '#a9a655'],
    fish: '#9fb4bd',
    bottle: '#6f8f6a',
    tarp: '#c9b98f',
    tentCloth: '#efe3c6',
    tentTrim: '#b8574a',
    secondTrim: '#6c8ba3',
    hide: '#bd9468',
  },
  brigandine: {
    apples: ['#8a8a86', '#c2c2bd'],
    fish: '#c4c8c9',
    bottle: '#6d7071',
    tarp: '#c0c0bb',
    tentCloth: '#e8e8e4',
    tentTrim: '#7d7d7a',
    secondTrim: '#9b9b97',
    hide: '#b2b2ad',
  },
  dnd_encre: {
    apples: ['#b9875c', '#c9b27a'],
    fish: '#cfc6a8',
    bottle: '#9a9a72',
    tarp: '#cdb98c',
    tentCloth: '#f1e5c4',
    tentTrim: '#a98d63',
    secondTrim: '#8f7b58',
    hide: '#c4a273',
  },
  dnd_atlas: {
    apples: ['#c44b42', '#8fa843'],
    fish: '#7fb2bf',
    bottle: '#3f8f6a',
    tarp: '#5f8f86',
    tentCloth: '#f6e6c0',
    tentTrim: '#c44b42',
    secondTrim: '#4d6fa6',
    hide: '#c0793f',
  },
  pirate: {
    apples: ['#b56c42', '#b9a050'],
    fish: '#c3b78c',
    bottle: '#8d8a52',
    tarp: '#c8ab6e',
    tentCloth: '#ecdcae',
    tentTrim: '#a5713f',
    secondTrim: '#8a5a34',
    hide: '#b98d58',
    hasPatches: true,
  },
} satisfies Record<string, GoodsLook>;
