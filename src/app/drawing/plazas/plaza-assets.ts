/**
 * plaza-assets
 * Les éléments de place, à poser un par un sur un plan de ville : fontaines, monuments, jardin, tilleuls, et le marché
 * stand par stand.
 *
 * Un dessin demande beaucoup de traits : il est fait une seule fois par élément et par style, dans une image gardée en
 * mémoire, puis recopié sur la carte. Une fontaine ou un stand peut avoir un dessin propre à un style
 * (voir `styled-plaza-pieces.ts`).
 */
import { activeMapStyle } from '../../core/render-style.js';
import { countrysideTonesForCurrentStyle } from '../countryside/countryside-tones.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { drawFlowerGarden } from './flower-garden.js';
import { drawGrandFountain, drawLobedFountain } from './fountains.js';
import { drawKiosk } from './kiosk.js';
import { drawBenchLinden, drawBloomingLinden, drawOldLinden } from './lindens.js';
import { drawBarrelsAndSacks, drawHayCart, drawParasol } from './market-extras.js';
import { drawMarketHall } from './market-hall.js';
import { drawMarketStall, StallModel } from './market-stall.js';
import { drawObelisk } from './obelisk.js';
import { PlazaPen } from './plaza-pen.js';
import { drawScaffold } from './scaffold.js';
import { drawClothRolls, drawFishes, drawFruitTrays, drawLoaves, drawPots, drawWeapons } from './stall-goods.js';
import { drawStandingStones } from './standing-stones.js';
import { drawStyledPlazaPiece, type StyledPlazaPiece } from './styled-plaza-pieces.js';
import { drawSundial } from './sundial.js';
import { drawCoveredWell, drawReflectingPool } from './water-basins.js';
import type { MarketGoods } from '../street-furniture/pieces/market-goods.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Finesses possibles des images gardées, en pixels par unité de plan : au-delà, le zoom est un peu flou. */
const IMAGE_RESOLUTIONS = [2, 4, 8, 14];
/** Place laissée autour d'un élément dans son image, pour son ombre portée. */
const SHADOW_MARGIN = 7;
/** Toile écrue des auvents rayés. */
const CREAM = '#f1e6d0';

/** Image d'un élément déjà dessiné. */
interface PlazaImage {
  canvas: HTMLCanvasElement;
  resolution: number;
}

/** Un élément de place : son nom, la moitié de sa largeur et de sa hauteur, la graine de ses détails, son dessin. */
interface PlazaModel {
  name: string;
  halfWidth: number;
  halfHeight: number;
  seed: number;
  draw: (pen: PlazaPen) => void;
  /** La pièce que certains styles dessinent à leur façon. */
  styledPiece?: StyledPlazaPiece;
}

/** Une image par élément et par style, remplacée quand il en faut une plus fine. */
const plazaImages = new Map<string, PlazaImage>();

/** L'image d'un élément dans le style courant, au moins aussi fine que demandé (dans la limite du possible). */
function plazaImage(model: PlazaModel, neededResolution: number) {
  const { name, halfWidth, halfHeight } = model,
    key = name + '/' + activeMapStyle.current.id,
    finest = IMAGE_RESOLUTIONS[IMAGE_RESOLUTIONS.length - 1],
    resolution = IMAGE_RESOLUTIONS.find((candidate) => candidate >= neededResolution) || finest,
    known = plazaImages.get(key);
  if (known && known.resolution >= resolution) return known.canvas;
  const canvas = createMemoryCanvas();
  canvas.width = (halfWidth + SHADOW_MARGIN) * 2 * resolution;
  canvas.height = (halfHeight + SHADOW_MARGIN) * 2 * resolution;
  const context = canvas.getContext('2d');
  context.scale(resolution, resolution);
  context.translate(halfWidth + SHADOW_MARGIN, halfHeight + SHADOW_MARGIN);
  paintPlazaModel(context, model);
  plazaImages.set(key, { canvas, resolution });
  return canvas;
}

/** Dessine un élément au centre du repère, à la façon du style courant s'il en a une. */
function paintPlazaModel(context: CanvasRenderingContext2D, { seed, draw, styledPiece }: PlazaModel) {
  const styleId = activeMapStyle.current.id;
  if (styledPiece && drawStyledPlazaPiece(context, styleId, styledPiece, fixedSequence(seed))) return;
  draw(new PlazaPen(context, countrysideTonesForCurrentStyle(), fixedSequence(seed)));
}

/** Un élément à poser, qui recopie l'image de son modèle. */
function plazaAsset(model: PlazaModel) {
  const halfWidth = model.halfWidth + SHADOW_MARGIN,
    halfHeight = model.halfHeight + SHADOW_MARGIN;
  return {
    n: model.name,
    r: Math.max(model.halfWidth, model.halfHeight),
    d(c: CanvasRenderingContext2D) {
      const { a, b } = c.getTransform(),
        image = plazaImage(model, Math.hypot(a, b));
      c.save();
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(image, -halfWidth, -halfHeight, halfWidth * 2, halfHeight * 2);
      c.restore();
    },
  };
}

/** Un élément à peu près aussi large que haut. */
const roundAsset = (
  name: string,
  radius: number,
  seed: number,
  draw: (pen: PlazaPen) => void,
  styledPiece?: StyledPlazaPiece,
) => plazaAsset({ name, halfWidth: radius, halfHeight: radius, seed, draw, styledPiece });

/** Un stand du marché ; `styledGoods` nomme ses marchandises dans les styles qui ont leur propre étal. */
const stallAsset = (name: string, seed: number, styledGoods: MarketGoods, stall: StallModel) =>
  plazaAsset({
    name,
    halfWidth: 11,
    halfHeight: 10,
    seed,
    draw: (pen) => drawMarketStall(pen, stall),
    styledPiece: styledGoods,
  });

/** Fontaines, monuments, jardin et tilleuls ; leurs clés sont enregistrées dans les cartes et ne changent plus. */
const SQUARE_ASSETS = {
  grandefontaine: roundAsset('Grande fontaine', 19, 1, drawGrandFountain, 'grandFountain'),
  fontainelobes: roundAsset('Fontaine de place', 17, 2, drawLobedFountain, 'smallFountain'),
  miroirdeau: plazaAsset({ name: "Miroir d'eau", halfWidth: 27, halfHeight: 10, seed: 8, draw: drawReflectingPool }),
  puitscouvert: roundAsset('Puits couvert', 14, 13, drawCoveredWell),
  obelisque: roundAsset('Obélisque', 18, 3, drawObelisk),
  cadransolaire: roundAsset('Cadran solaire', 19, 4, drawSundial),
  kiosque: roundAsset('Kiosque', 19, 7, drawKiosk),
  jardinfleuri: roundAsset('Jardin de fleurs', 20, 10, drawFlowerGarden),
  tilleulbanc: roundAsset('Tilleul et banc rond', 18, 31, drawBenchLinden),
  vieuxtilleul: roundAsset('Vieux tilleul', 18.5, 32, drawOldLinden),
  tilleulfleuri: roundAsset('Tilleul en fleur', 21, 33, drawBloomingLinden),
  estrade: plazaAsset({ name: 'Estrade et potence', halfWidth: 24, halfHeight: 11, seed: 12, draw: drawScaffold }),
  pierreslevees: roundAsset('Pierres levées', 19, 14, drawStandingStones),
};

/** Le marché, stand par stand ; leurs clés sont enregistrées dans les cartes et ne changent plus. */
const MARKET_ASSETS = {
  standfruits: stallAsset('Stand de fruits', 41, 'fruits', {
    awning: 'scalloped',
    cloth: [CREAM, '#b5543f'],
    drawGoods: drawFruitTrays,
  }),
  standpoisson: stallAsset('Stand de poisson', 42, 'fish', {
    awning: 'pointed',
    cloth: [CREAM, '#4f7a8c'],
    drawGoods: drawFishes,
  }),
  standetoffes: stallAsset("Stand d'étoffes", 43, 'fabrics', {
    awning: 'scalloped',
    cloth: [CREAM, '#8a6a9a'],
    drawGoods: drawClothRolls,
  }),
  standpain: stallAsset('Stand de pain', 44, 'breads', {
    awning: 'pointed',
    cloth: [CREAM, '#d0963f'],
    drawGoods: drawLoaves,
  }),
  standpoterie: stallAsset('Stand de poteries', 45, 'pots', {
    awning: 'patched',
    cloth: ['#e6cfa4', '#b58a5c'],
    drawGoods: drawPots,
  }),
  standarmes: stallAsset("Stand d'armes", 46, 'weapons', {
    awning: 'patched',
    cloth: ['#a5aeb0', '#6f7c80'],
    drawGoods: drawWeapons,
  }),
  parasolmarche: roundAsset('Étal sous parasol', 11, 47, drawParasol),
  charrettefoin: plazaAsset({ name: 'Charrette de foin', halfWidth: 15, halfHeight: 8, seed: 48, draw: drawHayCart }),
  tonneauxsacs: roundAsset('Tonneaux et sacs', 9, 49, drawBarrelsAndSacks),
  halle: plazaAsset({ name: 'Halle de marché', halfWidth: 29, halfHeight: 15, seed: 5, draw: drawMarketHall }),
};

/** Tous les éléments de place. */
export const PLAZA_ASSETS = { ...SQUARE_ASSETS, ...MARKET_ASSETS };

/** Clés des éléments de place et des éléments de marché, dans l'ordre du panneau. */
export const SQUARE_KEYS = Object.keys(SQUARE_ASSETS);
export const MARKET_KEYS = Object.keys(MARKET_ASSETS);
