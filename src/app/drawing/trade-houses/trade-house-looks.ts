/**
 * trade-house-looks
 * Couleurs et matières des bâtiments de métier, grues, marchandises, tentes et cimetières dans chaque style de carte.
 * L'encre, les ombres, le bois et la pierre sont ceux des maisons (city-houses/house-looks) ; l'or, l'eau et le feu,
 * ceux des temples (sacred-buildings/sacred-pen).
 */
import type { RoofTexture } from '../city-houses/house-looks.js';
import type { RoofPart } from '../city-houses/house-parts.js';
import { GRAVEYARD_LOOKS, type GraveyardLook } from '../graveyards/graveyard-looks.js';
import type { Covering } from '../sacred-buildings/sacred-parts.js';
import { GOODS_LOOKS, type GoodsLook } from './goods-looks.js';

/** Bouts des toits d'un style : croupes, pignons à redents, poutres croisées ou pignons droits. */
export type GableLook = Partial<Pick<RoofPart, 'start' | 'end' | 'gableStyle'>>;

export interface TradeHouseLook {
  copper: string;
  beer: string;
  /** Rayures de l'auvent, et la toile entre elles. */
  cloth: string;
  canvas: string;
  earth: string;
  straw: string;
  grape: string;
  /** Fumée des cheminées. */
  smoke: string;
  gables: GableLook;
  /** Devant la taverne : des planches plutôt que des dalles. */
  hasPlankFloor: boolean;
  /** Une voile tendue remplace l'auvent rayé. */
  hasSail: boolean;
  /** Toits : la taverne en a trois, la forge aussi, le maréchal-ferrant et les lucarnes ont le leur. */
  tavernRoofs: [Covering, Covering, Covering];
  forgeRoofs: [Covering, Covering, Covering];
  farrierRoof: Covering;
  dormerRoof: Covering;
  /** Toits des granges : le grand toit, le fenil, le toit de bois et celui de la grange dîmière ; la bergerie a le sien. */
  barnRoofs: [Covering, Covering, Covering, Covering];
  sheepfoldRoof: Covering;
  /** Toits des moulins : la tour, la cabane sur pivot, la galerie et la maison du meunier, le moulin à voiles. */
  millRoofs: [Covering, Covering, Covering, Covering];
  /** Toits des entrepôts : le grand magasin et la tour des douanes, les trois nefs, la cour, la halle, puis les douanes. */
  warehouseRoofs: [Covering, Covering, Covering, Covering, Covering];
  /** Toits des grues : la cabane des deux roues, et la tour. */
  craneRoofs: [Covering, Covering];
  /** Toile des ailes et des sacs, et bandes de couleur des ailes. */
  sailCloth: string;
  sailTrim: string;
  /** Marchandises et tentes. */
  goods: GoodsLook;
  /** Cimetières. */
  graveyard: GraveyardLook;
}

/** Le fer des enclumes, des cercles de tonneau et des lames, dans tous les styles. */
export const IRON = '#5d6064';

const covering = (texture: RoofTexture, color: string): Covering => ({ texture, color });

const WATERCOLOR: TradeHouseLook = {
  copper: '#c98a5a',
  beer: '#e2b45c',
  cloth: '#b8574a',
  canvas: '#f3e8cc',
  earth: '#cdb890',
  straw: '#dcc07a',
  grape: '#6e3a5c',
  smoke: '#eeeae6',
  gables: { start: 'halfHip', end: 'halfHip' },
  hasPlankFloor: false,
  hasSail: false,
  tavernRoofs: [covering('tiles', '#c4694b'), covering('slates', '#8093a3'), covering('tiles', '#cf8560')],
  forgeRoofs: [covering('slates', '#7f8f9d'), covering('stoneSlabs', '#a7a9a4'), covering('tiles', '#b9604a')],
  farrierRoof: covering('tiles', '#b9604a'),
  dormerRoof: covering('tiles', '#c4694b'),
  barnRoofs: [
    covering('tiles', '#b9604a'),
    covering('thatch', '#d8ba78'),
    covering('shingles', '#a98e72'),
    covering('stoneSlabs', '#a7a9a4'),
  ],
  sheepfoldRoof: covering('thatch', '#d8ba78'),
  millRoofs: [
    covering('tiles', '#c4694b'),
    covering('shingles', '#a98e72'),
    covering('slates', '#8093a3'),
    covering('thatch', '#d8ba78'),
  ],
  warehouseRoofs: [
    covering('slates', '#8093a3'),
    covering('tiles', '#c4694b'),
    covering('shingles', '#a98e72'),
    covering('tiles', '#cf8560'),
    covering('stoneSlabs', '#a7a9a4'),
  ],
  craneRoofs: [covering('tiles', '#c4694b'), covering('slates', '#8093a3')],
  sailCloth: '#f0e4ca',
  sailTrim: '#b8574a',
  goods: GOODS_LOOKS.aquarelle,
  graveyard: GRAVEYARD_LOOKS.aquarelle,
};

const BRIGANDINE: TradeHouseLook = {
  copper: '#c9c9c4',
  beer: '#e8e8e4',
  cloth: '#7d7d7a',
  canvas: '#e6e6e3',
  earth: '#c6c6c1',
  straw: '#d6d6d1',
  grape: '#6a6a68',
  smoke: '#fafaf8',
  gables: { gableStyle: 'stepped' },
  hasPlankFloor: false,
  hasSail: false,
  tavernRoofs: [covering('slates', '#8c8c89'), covering('tiles', '#a2a29f'), covering('slates', '#777775')],
  forgeRoofs: [covering('slates', '#777775'), covering('stoneSlabs', '#b4b4b0'), covering('slates', '#8c8c89')],
  farrierRoof: covering('slates', '#8c8c89'),
  dormerRoof: covering('slates', '#a2a29f'),
  barnRoofs: [
    covering('slates', '#8c8c89'),
    covering('thatch', '#d2d2cd'),
    covering('shingles', '#a2a29f'),
    covering('stoneSlabs', '#b4b4b0'),
  ],
  sheepfoldRoof: covering('slates', '#8c8c89'),
  millRoofs: [
    covering('slates', '#777775'),
    covering('shingles', '#a2a29f'),
    covering('slates', '#8c8c89'),
    covering('thatch', '#c6c6c1'),
  ],
  warehouseRoofs: [
    covering('slates', '#777775'),
    covering('tiles', '#a2a29f'),
    covering('slates', '#8c8c89'),
    covering('shingles', '#a2a29f'),
    covering('stoneSlabs', '#b4b4b0'),
  ],
  craneRoofs: [covering('slates', '#8c8c89'), covering('slates', '#777775')],
  sailCloth: '#e4e4e0',
  sailTrim: '#8a8a86',
  goods: GOODS_LOOKS.brigandine,
  graveyard: GRAVEYARD_LOOKS.brigandine,
};

const BLACK_INK: TradeHouseLook = {
  copper: '#d3ab7a',
  beer: '#e8cf94',
  cloth: '#a98d63',
  canvas: '#f3e8cc',
  earth: '#d8c497',
  straw: '#dcc07a',
  grape: '#6e3a5c',
  smoke: '#faf3e0',
  gables: { gableStyle: 'crossedBeams' },
  hasPlankFloor: true,
  hasSail: false,
  tavernRoofs: [covering('thatch', '#dcc591'), covering('shingles', '#b0936a'), covering('tiles', '#c08e68')],
  forgeRoofs: [covering('shingles', '#b0936a'), covering('stoneSlabs', '#bdb6a8'), covering('tiles', '#b5825c')],
  farrierRoof: covering('thatch', '#dcc591'),
  dormerRoof: covering('thatch', '#dcc591'),
  barnRoofs: [
    covering('thatch', '#dcc591'),
    covering('shingles', '#b0936a'),
    covering('shingles', '#c0a67c'),
    covering('stoneSlabs', '#bdb6a8'),
  ],
  sheepfoldRoof: covering('thatch', '#dcc591'),
  millRoofs: [
    covering('shingles', '#b0936a'),
    covering('shingles', '#c0a67c'),
    covering('tiles', '#c08e68'),
    covering('thatch', '#dcc591'),
  ],
  warehouseRoofs: [
    covering('shingles', '#b0936a'),
    covering('tiles', '#c08e68'),
    covering('thatch', '#dcc591'),
    covering('shingles', '#c0a67c'),
    covering('stoneSlabs', '#bdb6a8'),
  ],
  craneRoofs: [covering('shingles', '#b0936a'), covering('tiles', '#c08e68')],
  sailCloth: '#f3e8ca',
  sailTrim: '#b59a72',
  goods: GOODS_LOOKS.dnd_encre,
  graveyard: GRAVEYARD_LOOKS.dnd_encre,
};

const PAINTED: TradeHouseLook = {
  copper: '#d9793c',
  beer: '#f0b63e',
  cloth: '#3f8f95',
  canvas: '#f3e8cc',
  earth: '#b98f5e',
  straw: '#dcc07a',
  grape: '#6e3a5c',
  smoke: '#eeeae6',
  gables: { start: 'halfHip', end: 'halfHip' },
  hasPlankFloor: false,
  hasSail: false,
  tavernRoofs: [
    covering('paintedTiles', '#c44b42'),
    covering('paintedTiles', '#dd9a3c'),
    covering('paintedTiles', '#4d6fa6'),
  ],
  forgeRoofs: [
    covering('paintedTiles', '#5a6488'),
    covering('stoneSlabs', '#8e96ac'),
    covering('paintedTiles', '#3f8f95'),
  ],
  farrierRoof: covering('paintedTiles', '#3f8f95'),
  dormerRoof: covering('paintedTiles', '#d2603c'),
  barnRoofs: [
    covering('paintedTiles', '#c44b42'),
    covering('thatch', '#e2b850'),
    covering('paintedTiles', '#3f8f95'),
    covering('stoneSlabs', '#8e96ac'),
  ],
  sheepfoldRoof: covering('thatch', '#e2b850'),
  millRoofs: [
    covering('paintedTiles', '#4d6fa6'),
    covering('paintedTiles', '#c44b42'),
    covering('paintedTiles', '#3f8f95'),
    covering('thatch', '#e2b850'),
  ],
  warehouseRoofs: [
    covering('paintedTiles', '#4d6fa6'),
    covering('paintedTiles', '#dd9a3c'),
    covering('paintedTiles', '#3f8f95'),
    covering('paintedTiles', '#c44b42'),
    covering('stoneSlabs', '#8e96ac'),
  ],
  craneRoofs: [covering('paintedTiles', '#c44b42'), covering('paintedTiles', '#4d6fa6')],
  sailCloth: '#f6e6c0',
  sailTrim: '#c44b42',
  goods: GOODS_LOOKS.dnd_atlas,
  graveyard: GRAVEYARD_LOOKS.dnd_atlas,
};

const PIRATE: TradeHouseLook = {
  copper: '#c08a55',
  beer: '#dcb86c',
  cloth: '#a5713f',
  canvas: '#f3e8cc',
  earth: '#d3b981',
  straw: '#dcc07a',
  grape: '#6e3a5c',
  smoke: '#faf3e0',
  gables: {},
  hasPlankFloor: true,
  hasSail: true,
  tavernRoofs: [covering('planks', '#b3834f'), covering('palms', '#c9ab63'), covering('tiles', '#b56c42')],
  forgeRoofs: [covering('tiles', '#a65f38'), covering('stoneSlabs', '#b9ab8c'), covering('planks', '#a27042')],
  farrierRoof: covering('palms', '#c9ab63'),
  dormerRoof: covering('planks', '#b3834f'),
  barnRoofs: [
    covering('planks', '#b3834f'),
    covering('palms', '#c9ab63'),
    covering('planks', '#a27042'),
    covering('tiles', '#b56c42'),
  ],
  sheepfoldRoof: covering('palms', '#c9ab63'),
  millRoofs: [
    covering('planks', '#a27042'),
    covering('planks', '#b3834f'),
    covering('tiles', '#b56c42'),
    covering('palms', '#c9ab63'),
  ],
  warehouseRoofs: [
    covering('planks', '#a27042'),
    covering('planks', '#b3834f'),
    covering('tiles', '#b56c42'),
    covering('palms', '#c9ab63'),
    covering('stoneSlabs', '#b9ab8c'),
  ],
  craneRoofs: [covering('planks', '#b3834f'), covering('tiles', '#b56c42')],
  sailCloth: '#ecdcae',
  sailTrim: '#a5713f',
  goods: GOODS_LOOKS.pirate,
  graveyard: GRAVEYARD_LOOKS.pirate,
};

/** Réglages de chaque style, par identifiant de style. */
export const TRADE_HOUSE_LOOKS: Record<string, TradeHouseLook> = {
  aquarelle: WATERCOLOR,
  brigandine: BRIGANDINE,
  dnd_encre: BLACK_INK,
  dnd_atlas: PAINTED,
  pirate: PIRATE,
};
