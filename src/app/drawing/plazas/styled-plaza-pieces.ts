/**
 * styled-plaza-pieces
 * Les fontaines et les stands des grandes places dans les styles qui ont leurs propres dessins (voir
 * `street-furniture/style-sets/`), agrandis à la taille des éléments de place.
 */
import type { Point } from '../city-houses/house-pen.js';
import { createFurnitureScene, type FurnitureScene } from '../street-furniture/furniture-scene.js';
import type { MarketGoods } from '../street-furniture/pieces/market-goods.js';
import {
  addStyledStall,
  STYLE_FURNITURE,
  type StyleFurniture,
} from '../street-furniture/style-sets/style-furniture.js';

/** Une pièce de place qu'un style peut dessiner à sa façon. */
export type StyledPlazaPiece = 'grandFountain' | 'smallFountain' | MarketGoods;

/** Agrandissement de la petite fontaine et d'un étal, pour remplir la place des dessins communs. */
const SMALL_FOUNTAIN_SCALE = 1.4;
const STALL_SCALE = 1.55;
/** Lumière de la carte, en haut à gauche : les éléments de place ne tournent presque pas. */
const PLAZA_LIGHT: Point = [-0.6, -0.8];

/** Agrandissement et construction de la pièce dans ce style ; rien si le style garde le dessin commun. */
function styledPieceOf(furniture: StyleFurniture | undefined, piece: StyledPlazaPiece) {
  if (!furniture) return null;
  if (piece === 'grandFountain') return { scale: 1, build: furniture.buildGrandFountain };
  if (piece === 'smallFountain') return { scale: SMALL_FOUNTAIN_SCALE, build: furniture.buildSmallFountain };
  if (!furniture.addStallRoof) return null;
  return { scale: STALL_SCALE, build: (scene: FurnitureScene) => addStyledStall(scene, furniture, piece) };
}

/** Dessine la pièce au centre du repère à la façon du style ; faux si ce style garde le dessin commun. */
export function drawStyledPlazaPiece(
  context: CanvasRenderingContext2D,
  styleId: string,
  piece: StyledPlazaPiece,
  random: () => number,
): boolean {
  const styledPiece = styledPieceOf(STYLE_FURNITURE[styleId], piece);
  if (!styledPiece) return false;
  const { scale, build } = styledPiece;
  context.save();
  context.scale(scale, scale);
  const scene = createFurnitureScene(context, styleId, random, PLAZA_LIGHT, scale);
  build(scene);
  scene.draw();
  context.restore();
  return true;
}
